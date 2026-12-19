from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Milestone, Project, Team, User, project_members
from ..utils import (
    MANAGEMENT,
    RESEARCH,
    ApiError,
    choice,
    current_user,
    forbid,
    get_json,
    get_or_404,
    join_list,
    login_required,
    paginate,
    parse_date,
    require_fields,
    roles_required,
    search_arg,
)

bp = Blueprint("projects", __name__, url_prefix="/api/projects")


def can_edit(user, project):
    return user.role in MANAGEMENT or project.lead_id == user.id


@bp.get("")
@login_required
def list_projects():
    me = current_user()
    query = Project.query
    if (status := request.args.get("status")) in Project.STATUSES:
        query = query.filter_by(status=status)
    if team_id := request.args.get("team_id", type=int):
        query = query.filter_by(team_id=team_id)
    if request.args.get("mine") == "true":
        query = query.filter(
            db.or_(Project.lead_id == me.id, Project.members.any(User.id == me.id))
        )
    if q := search_arg():
        query = query.filter(db.or_(Project.title.ilike(q), Project.acronym.ilike(q), Project.keywords.ilike(q)))
    return paginate(query.order_by(Project.status != "active", Project.start_date.desc()))


@bp.get("/<int:project_id>")
@login_required
def get_project(project_id):
    project = get_or_404(Project, project_id, "Projet introuvable.")
    data = project.to_dict(detail=True)
    data["can_edit"] = can_edit(current_user(), project)
    return jsonify(data)


def _apply(project, data):
    for field in ("title", "acronym", "summary", "funding_source"):
        if field in data:
            setattr(project, field, (data[field] or "").strip())
    if "status" in data:
        project.status = choice(data["status"], Project.STATUSES, "status")
    if "progress" in data:
        try:
            project.progress = max(0, min(100, int(data["progress"])))
        except (TypeError, ValueError):
            raise ApiError("Avancement invalide.", 422, {"progress": "Nombre entre 0 et 100."})
    if "budget" in data:
        try:
            project.budget = max(0.0, float(data["budget"] or 0))
        except (TypeError, ValueError):
            raise ApiError("Budget invalide.", 422, {"budget": "Montant attendu."})
    if "start_date" in data:
        project.start_date = parse_date(data["start_date"], "start_date")
    if "end_date" in data:
        project.end_date = parse_date(data["end_date"], "end_date")
    if project.start_date and project.end_date and project.end_date < project.start_date:
        raise ApiError("La date de fin précède la date de début.", 422, {"end_date": "Avant le début."})
    if "keywords" in data:
        project.keywords = join_list(data["keywords"])
    if "team_id" in data:
        project.team = get_or_404(Team, int(data["team_id"]), "Équipe introuvable.") if data["team_id"] else None
    if "lead_id" in data and data["lead_id"]:
        project.lead = get_or_404(User, int(data["lead_id"]), "Responsable introuvable.")
    if "member_ids" in data:
        ids = {int(i) for i in data["member_ids"] or []}
        members = User.query.filter(User.id.in_(ids)).all() if ids else []
        if len(members) != len(ids):
            raise ApiError("Membre introuvable.", 422, {"member_ids": "Un des membres n'existe pas."})
        project.members = members


@bp.post("")
@roles_required(*RESEARCH)
def create_project():
    me = current_user()
    data = get_json()
    require_fields(data, "title")
    project = Project(title="")
    if me.role not in MANAGEMENT:
        data["lead_id"] = me.id  # un chercheur crée ses propres projets
    _apply(project, data)
    if project.lead is None:
        project.lead = me
    if project.lead not in project.members:
        project.members.append(project.lead)
    db.session.add(project)
    db.session.commit()
    return jsonify(project.to_dict(detail=True)), 201


@bp.patch("/<int:project_id>")
@login_required
def update_project(project_id):
    me = current_user()
    project = get_or_404(Project, project_id, "Projet introuvable.")
    if not can_edit(me, project):
        forbid()
    data = get_json()
    if me.role not in MANAGEMENT:
        data.pop("lead_id", None)
    _apply(project, data)
    db.session.commit()
    return jsonify({**project.to_dict(detail=True), "can_edit": True})


@bp.delete("/<int:project_id>")
@roles_required(*MANAGEMENT)
def delete_project(project_id):
    db.session.delete(get_or_404(Project, project_id, "Projet introuvable."))
    db.session.commit()
    return "", 204


# ─── Jalons ─────────────────────────────────────────────────────────────


@bp.post("/<int:project_id>/milestones")
@login_required
def add_milestone(project_id):
    project = get_or_404(Project, project_id, "Projet introuvable.")
    if not can_edit(current_user(), project):
        forbid()
    data = get_json()
    require_fields(data, "title")
    milestone = Milestone(
        project=project, title=data["title"].strip(), due_date=parse_date(data.get("due_date"), "due_date")
    )
    db.session.add(milestone)
    db.session.commit()
    return jsonify(milestone.to_dict()), 201


@bp.patch("/<int:project_id>/milestones/<int:milestone_id>")
@login_required
def update_milestone(project_id, milestone_id):
    project = get_or_404(Project, project_id, "Projet introuvable.")
    me = current_user()
    milestone = get_or_404(Milestone, milestone_id, "Jalon introuvable.")
    if milestone.project_id != project.id:
        raise ApiError("Jalon introuvable.", 404)
    is_member = any(m.id == me.id for m in project.members)
    if not (can_edit(me, project) or is_member):
        forbid()
    data = get_json()
    if "done" in data:
        milestone.done = bool(data["done"])
    if can_edit(me, project):
        if "title" in data:
            milestone.title = (data["title"] or "").strip() or milestone.title
        if "due_date" in data:
            milestone.due_date = parse_date(data["due_date"], "due_date")
    db.session.commit()
    return jsonify(milestone.to_dict())


@bp.delete("/<int:project_id>/milestones/<int:milestone_id>")
@login_required
def delete_milestone(project_id, milestone_id):
    project = get_or_404(Project, project_id, "Projet introuvable.")
    if not can_edit(current_user(), project):
        forbid()
    milestone = get_or_404(Milestone, milestone_id, "Jalon introuvable.")
    if milestone.project_id != project.id:
        raise ApiError("Jalon introuvable.", 404)
    db.session.delete(milestone)
    db.session.commit()
    return "", 204


__all__ = ["bp", "can_edit", "project_members"]
