from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Resource
from ..utils import (
    MANAGEMENT,
    choice,
    current_user,
    forbid,
    get_json,
    get_or_404,
    join_list,
    login_required,
    paginate,
    require_fields,
    search_arg,
)

bp = Blueprint("resources", __name__, url_prefix="/api/resources")


@bp.get("")
@login_required
def list_resources():
    query = Resource.query
    if (kind := request.args.get("kind")) in Resource.KINDS:
        query = query.filter_by(kind=kind)
    if q := search_arg():
        query = query.filter(db.or_(Resource.title.ilike(q), Resource.description.ilike(q), Resource.tags.ilike(q)))
    return paginate(query.order_by(Resource.created_at.desc()))


def _apply(res, data):
    for field in ("title", "description", "url"):
        if field in data:
            setattr(res, field, (data[field] or "").strip())
    if "kind" in data:
        res.kind = choice(data["kind"], Resource.KINDS, "kind")
    if "tags" in data:
        res.tags = join_list(data["tags"])


@bp.post("")
@login_required
def create_resource():
    data = get_json()
    require_fields(data, "title")
    res = Resource(title="", added_by=current_user())
    _apply(res, data)
    db.session.add(res)
    db.session.commit()
    return jsonify(res.to_dict()), 201


@bp.patch("/<int:res_id>")
@login_required
def update_resource(res_id):
    me = current_user()
    res = get_or_404(Resource, res_id, "Ressource introuvable.")
    if not (me.role in MANAGEMENT or res.added_by_id == me.id):
        forbid()
    _apply(res, get_json())
    db.session.commit()
    return jsonify(res.to_dict())


@bp.delete("/<int:res_id>")
@login_required
def delete_resource(res_id):
    me = current_user()
    res = get_or_404(Resource, res_id, "Ressource introuvable.")
    if not (me.role in MANAGEMENT or res.added_by_id == me.id):
        forbid()
    db.session.delete(res)
    db.session.commit()
    return "", 204
