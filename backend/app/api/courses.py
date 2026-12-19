from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Course, Room, User
from ..utils import (
    MANAGEMENT,
    ApiError,
    current_user,
    forbid,
    get_json,
    get_or_404,
    login_required,
    require_fields,
    roles_required,
)

bp = Blueprint("courses", __name__, url_prefix="/api/courses")


def can_edit(user, course):
    return user.role in MANAGEMENT or user.role == "admin" or course.teacher_id == user.id


@bp.get("")
@login_required
def list_courses():
    me = current_user()
    query = Course.query
    if request.args.get("mine") == "true":
        if me.role == "student":
            query = query.filter(Course.students.any(User.id == me.id))
        else:
            query = query.filter_by(teacher_id=me.id)
    if level := request.args.get("level"):
        query = query.filter_by(level=level)
    return jsonify({"data": [c.to_dict() for c in query.order_by(Course.semester, Course.code)]})


@bp.get("/<int:course_id>")
@login_required
def get_course(course_id):
    course = get_or_404(Course, course_id, "Cours introuvable.")
    return jsonify({**course.to_dict(detail=True), "can_edit": can_edit(current_user(), course)})


def _apply(course, data):
    for field in ("code", "title", "level", "semester", "description", "schedule"):
        if field in data:
            setattr(course, field, (data[field] or "").strip())
    if "hours" in data:
        try:
            course.hours = max(0, int(data["hours"] or 0))
        except (TypeError, ValueError):
            raise ApiError("Volume horaire invalide.", 422, {"hours": "Nombre attendu."})
    if "teacher_id" in data and data["teacher_id"]:
        course.teacher = get_or_404(User, int(data["teacher_id"]), "Enseignant introuvable.")
    if "room_id" in data:
        course.room = get_or_404(Room, int(data["room_id"]), "Salle introuvable.") if data["room_id"] else None
    if "student_ids" in data:
        ids = {int(i) for i in data["student_ids"] or []}
        students = User.query.filter(User.id.in_(ids)).all() if ids else []
        if len(students) != len(ids):
            raise ApiError("Étudiant introuvable.", 422, {"student_ids": "Un des étudiants n'existe pas."})
        course.students = students


@bp.post("")
@roles_required("admin", "labhead", "teacher")
def create_course():
    me = current_user()
    data = get_json()
    require_fields(data, "code", "title")
    if Course.query.filter_by(code=data["code"].strip()).first():
        raise ApiError("Ce code de cours existe déjà.", 409, {"code": "Déjà utilisé."})
    if me.role == "teacher":
        data["teacher_id"] = me.id
    course = Course(code="", title="")
    _apply(course, data)
    if course.teacher is None:
        course.teacher = me
    db.session.add(course)
    db.session.commit()
    return jsonify({**course.to_dict(detail=True), "can_edit": True}), 201


@bp.patch("/<int:course_id>")
@login_required
def update_course(course_id):
    me = current_user()
    course = get_or_404(Course, course_id, "Cours introuvable.")
    if not can_edit(me, course):
        forbid()
    data = get_json()
    if me.role == "teacher":
        data.pop("teacher_id", None)
    _apply(course, data)
    db.session.commit()
    return jsonify({**course.to_dict(detail=True), "can_edit": True})


@bp.delete("/<int:course_id>")
@login_required
def delete_course(course_id):
    me = current_user()
    course = get_or_404(Course, course_id, "Cours introuvable.")
    if not can_edit(me, course):
        forbid()
    db.session.delete(course)
    db.session.commit()
    return "", 204
