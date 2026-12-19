from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Project, Publication, User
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
    require_fields,
    roles_required,
    search_arg,
)

bp = Blueprint("publications", __name__, url_prefix="/api/publications")


def can_edit(user, pub):
    return user.role in MANAGEMENT or pub.created_by_id == user.id or any(a.id == user.id for a in pub.lab_authors)


@bp.get("")
@login_required
def list_publications():
    me = current_user()
    query = Publication.query
    # Les brouillons ne sont visibles que par leurs auteurs et la direction
    if me.role not in MANAGEMENT:
        query = query.filter(
            db.or_(
                Publication.status != "draft",
                Publication.created_by_id == me.id,
                Publication.lab_authors.any(User.id == me.id),
            )
        )
    if (status := request.args.get("status")) in Publication.STATUSES:
        query = query.filter_by(status=status)
    if (pub_type := request.args.get("type")) in Publication.TYPES:
        query = query.filter_by(pub_type=pub_type)
    if year := request.args.get("year", type=int):
        query = query.filter_by(year=year)
    if author_id := request.args.get("author_id", type=int):
        query = query.filter(Publication.lab_authors.any(User.id == author_id))
    if request.args.get("mine") == "true":
        query = query.filter(Publication.lab_authors.any(User.id == me.id))
    if q := search_arg():
        query = query.filter(
            db.or_(Publication.title.ilike(q), Publication.authors_text.ilike(q), Publication.venue.ilike(q))
        )
    return paginate(query.order_by(Publication.year.desc(), Publication.id.desc()))


@bp.get("/<int:pub_id>")
@login_required
def get_publication(pub_id):
    pub = get_or_404(Publication, pub_id, "Publication introuvable.")
    me = current_user()
    if pub.status == "draft" and not can_edit(me, pub):
        raise ApiError("Publication introuvable.", 404)
    return jsonify({**pub.to_dict(), "can_edit": can_edit(me, pub)})


def _apply(pub, data):
    for field, attr in (("title", "title"), ("authors", "authors_text"), ("venue", "venue"), ("abstract", "abstract"), ("url", "url")):
        if field in data:
            setattr(pub, attr, (data[field] or "").strip())
    if "type" in data:
        pub.pub_type = choice(data["type"], Publication.TYPES, "type")
    if "status" in data:
        pub.status = choice(data["status"], Publication.STATUSES, "status")
    if "year" in data:
        try:
            pub.year = int(data["year"]) if data["year"] else None
        except (TypeError, ValueError):
            raise ApiError("Année invalide.", 422, {"year": "Année attendue."})
    if "keywords" in data:
        pub.keywords = join_list(data["keywords"])
    if "project_id" in data:
        pub.project = get_or_404(Project, int(data["project_id"]), "Projet introuvable.") if data["project_id"] else None
    if "lab_author_ids" in data:
        ids = {int(i) for i in data["lab_author_ids"] or []}
        authors = User.query.filter(User.id.in_(ids)).all() if ids else []
        if len(authors) != len(ids):
            raise ApiError("Auteur introuvable.", 422, {"lab_author_ids": "Un des auteurs n'existe pas."})
        pub.lab_authors = authors


@bp.post("")
@roles_required(*RESEARCH, "student")
def create_publication():
    me = current_user()
    data = get_json()
    require_fields(data, "title", "authors")
    pub = Publication(title="", authors_text="", created_by=me)
    _apply(pub, data)
    if me not in pub.lab_authors:
        pub.lab_authors.append(me)
    db.session.add(pub)
    db.session.commit()
    return jsonify({**pub.to_dict(), "can_edit": True}), 201


@bp.patch("/<int:pub_id>")
@login_required
def update_publication(pub_id):
    me = current_user()
    pub = get_or_404(Publication, pub_id, "Publication introuvable.")
    if not can_edit(me, pub):
        forbid()
    _apply(pub, get_json())
    db.session.commit()
    return jsonify({**pub.to_dict(), "can_edit": True})


@bp.delete("/<int:pub_id>")
@login_required
def delete_publication(pub_id):
    me = current_user()
    pub = get_or_404(Publication, pub_id, "Publication introuvable.")
    if not (me.role in MANAGEMENT or pub.created_by_id == me.id):
        forbid()
    db.session.delete(pub)
    db.session.commit()
    return "", 204
