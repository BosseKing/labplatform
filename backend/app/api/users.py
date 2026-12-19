from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import ROLES, Team, User
from ..utils import (
    STAFF,
    ApiError,
    choice,
    current_user,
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

bp = Blueprint("users", __name__, url_prefix="/api/users")

EDITABLE = ("first_name", "last_name", "title", "position", "phone", "office", "bio")


@bp.get("")
@login_required
def list_users():
    me = current_user()
    query = User.query
    # L'annuaire complet (comptes inactifs compris) est réservé au personnel administratif
    if me.role not in STAFF:
        query = query.filter_by(is_active=True)
    if (role := request.args.get("role")) in ROLES:
        query = query.filter_by(role=role)
    if team_id := request.args.get("team_id", type=int):
        query = query.filter_by(team_id=team_id)
    if (active := request.args.get("active")) in ("true", "false") and me.role in STAFF:
        query = query.filter_by(is_active=active == "true")
    if q := search_arg():
        query = query.filter(
            db.or_(User.first_name.ilike(q), User.last_name.ilike(q), User.email.ilike(q), User.position.ilike(q))
        )
    return paginate(query.order_by(User.last_name, User.first_name))


@bp.get("/<int:user_id>")
@login_required
def get_user(user_id):
    return jsonify(get_or_404(User, user_id, "Membre introuvable.").to_dict())


def _apply(user, data):
    for field in EDITABLE:
        if field in data:
            setattr(user, field, (data[field] or "").strip())
    if "email" in data:
        email = (data["email"] or "").strip().lower()
        if "@" not in email:
            raise ApiError("Adresse e-mail invalide.", 422, {"email": "Adresse invalide."})
        clash = User.query.filter(User.email == email, User.id != (user.id or 0)).first()
        if clash:
            raise ApiError("Cette adresse est déjà utilisée.", 409, {"email": "Déjà utilisée."})
        user.email = email
    if "role" in data:
        user.role = choice(data["role"], ROLES, "role")
    if "team_id" in data:
        user.team = get_or_404(Team, int(data["team_id"]), "Équipe introuvable.") if data["team_id"] else None
    if "research_interests" in data:
        user.research_interests = join_list(data["research_interests"])
    if "joined_at" in data:
        user.joined_at = parse_date(data["joined_at"], "joined_at")
    if "is_active" in data:
        user.is_active = bool(data["is_active"])


@bp.post("")
@roles_required("admin", "secretary")
def create_user():
    data = get_json()
    require_fields(data, "first_name", "last_name", "email", "role", "password")
    if len(data["password"]) < 8:
        raise ApiError("Mot de passe trop court.", 422, {"password": "8 caractères minimum."})
    me = current_user()
    if me.role != "admin" and data["role"] == "admin":
        raise ApiError("Seul un administrateur peut créer un autre administrateur.", 403)
    user = User(first_name="", last_name="", email="", password_hash="")
    _apply(user, data)
    user.set_password(data["password"])
    db.session.add(user)
    db.session.commit()
    return jsonify(user.to_dict()), 201


@bp.patch("/<int:user_id>")
@roles_required("admin", "secretary")
def update_user(user_id):
    me = current_user()
    user = get_or_404(User, user_id, "Membre introuvable.")
    data = get_json()
    if me.role != "admin" and (user.role == "admin" or data.get("role") == "admin"):
        raise ApiError("Seul un administrateur peut modifier un compte administrateur.", 403)
    if user.id == me.id and data.get("is_active") is False:
        raise ApiError("Vous ne pouvez pas désactiver votre propre compte.", 422)
    _apply(user, data)
    if data.get("password"):
        if len(data["password"]) < 8:
            raise ApiError("Mot de passe trop court.", 422, {"password": "8 caractères minimum."})
        user.set_password(data["password"])
    db.session.commit()
    return jsonify(user.to_dict())


@bp.delete("/<int:user_id>")
@roles_required("admin")
def delete_user(user_id):
    user = get_or_404(User, user_id, "Membre introuvable.")
    if user.id == current_user().id:
        raise ApiError("Vous ne pouvez pas supprimer votre propre compte.", 422)
    db.session.delete(user)
    db.session.commit()
    return "", 204
