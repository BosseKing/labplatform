from flask import Blueprint, jsonify

from ..extensions import db
from ..models import Team, User
from ..utils import (
    MANAGEMENT,
    ApiError,
    get_json,
    get_or_404,
    join_list,
    login_required,
    require_fields,
    roles_required,
)

bp = Blueprint("teams", __name__, url_prefix="/api/teams")


@bp.get("")
@login_required
def list_teams():
    return jsonify({"data": [t.to_dict() for t in Team.query.order_by(Team.name)]})


@bp.get("/<int:team_id>")
@login_required
def get_team(team_id):
    return jsonify(get_or_404(Team, team_id, "Équipe introuvable.").to_dict(detail=True))


def _apply(team, data):
    for field in ("name", "acronym", "description"):
        if field in data:
            setattr(team, field, (data[field] or "").strip())
    if "themes" in data:
        team.themes = join_list(data["themes"])
    if "lead_id" in data:
        team.lead = get_or_404(User, int(data["lead_id"]), "Responsable introuvable.") if data["lead_id"] else None


@bp.post("")
@roles_required(*MANAGEMENT)
def create_team():
    data = get_json()
    require_fields(data, "name")
    if Team.query.filter_by(name=data["name"].strip()).first():
        raise ApiError("Une équipe porte déjà ce nom.", 409, {"name": "Déjà utilisé."})
    team = Team(name="")
    _apply(team, data)
    db.session.add(team)
    db.session.commit()
    return jsonify(team.to_dict(detail=True)), 201


@bp.patch("/<int:team_id>")
@roles_required(*MANAGEMENT)
def update_team(team_id):
    team = get_or_404(Team, team_id, "Équipe introuvable.")
    _apply(team, get_json())
    db.session.commit()
    return jsonify(team.to_dict(detail=True))


@bp.delete("/<int:team_id>")
@roles_required(*MANAGEMENT)
def delete_team(team_id):
    team = get_or_404(Team, team_id, "Équipe introuvable.")
    for member in team.members:
        member.team = None
    db.session.delete(team)
    db.session.commit()
    return "", 204
