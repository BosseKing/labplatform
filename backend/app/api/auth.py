from flask import Blueprint, jsonify
from flask_jwt_extended import (
    create_access_token,
    create_refresh_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)

from ..extensions import db
from ..models import TokenBlocklist, User, utcnow
from ..utils import ApiError, current_user, get_json, login_required, require_fields

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _tokens(user):
    identity = str(user.id)
    claims = {"role": user.role}
    return {
        "access_token": create_access_token(identity=identity, additional_claims=claims),
        "refresh_token": create_refresh_token(identity=identity),
    }


@bp.post("/login")
def login():
    data = get_json()
    require_fields(data, "email", "password")
    user = User.query.filter(db.func.lower(User.email) == data["email"].strip().lower()).first()
    if user is None or not user.check_password(data["password"]):
        raise ApiError("Adresse e-mail ou mot de passe incorrect.", 401)
    if not user.is_active:
        raise ApiError("Ce compte est désactivé. Contactez l'administration du laboratoire.", 403)
    user.last_login = utcnow()
    db.session.commit()
    return jsonify({"user": user.to_dict(), **_tokens(user)})


@bp.post("/refresh")
@jwt_required(refresh=True)
def refresh():
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None or not user.is_active:
        raise ApiError("Session expirée.", 401)
    return jsonify({"access_token": create_access_token(identity=str(user.id), additional_claims={"role": user.role})})


@bp.post("/logout")
@jwt_required(verify_type=False)
def logout():
    db.session.add(TokenBlocklist(jti=get_jwt()["jti"]))
    db.session.commit()
    return jsonify({"message": "Déconnecté."})


@bp.get("/me")
@login_required
def me():
    return jsonify(current_user().to_dict())


@bp.patch("/me")
@login_required
def update_me():
    user = current_user()
    data = get_json()
    for field in ("phone", "office", "bio"):
        if field in data:
            setattr(user, field, (data[field] or "").strip())
    if "research_interests" in data:
        value = data["research_interests"]
        user.research_interests = ", ".join(value) if isinstance(value, list) else (value or "")
    db.session.commit()
    return jsonify(user.to_dict())


@bp.post("/password")
@login_required
def change_password():
    user = current_user()
    data = get_json()
    require_fields(data, "current_password", "new_password")
    if not user.check_password(data["current_password"]):
        raise ApiError("Mot de passe actuel incorrect.", 422, {"current_password": "Incorrect."})
    if len(data["new_password"]) < 8:
        raise ApiError("Mot de passe trop court.", 422, {"new_password": "8 caractères minimum."})
    user.set_password(data["new_password"])
    db.session.commit()
    return jsonify({"message": "Mot de passe modifié."})
