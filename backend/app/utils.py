from datetime import date, datetime
from functools import wraps

from flask import abort, jsonify, request
from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request

from .extensions import db
from .models import User

# Groupes de rôles réutilisés dans les routes
MANAGEMENT = ("admin", "labhead")
STAFF = ("admin", "labhead", "secretary")
RESEARCH = ("admin", "labhead", "researcher", "teacher")


class ApiError(Exception):
    def __init__(self, message, status=400, errors=None):
        super().__init__(message)
        self.message = message
        self.status = status
        self.errors = errors or {}


def current_user() -> User:
    user = db.session.get(User, int(get_jwt_identity()))
    if user is None or not user.is_active:
        raise ApiError("Session invalide.", 401)
    return user


def roles_required(*roles):
    """Exige un jeton valide et, si des rôles sont donnés, l'un d'eux."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            verify_jwt_in_request()
            user = current_user()
            if roles and user.role not in roles:
                raise ApiError("Vous n'avez pas les droits pour cette action.", 403)
            return fn(*args, **kwargs)

        return wrapper

    return decorator


login_required = roles_required()


def get_json():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        raise ApiError("Corps JSON attendu.")
    return data


def require_fields(data, *fields):
    missing = {f: "Champ obligatoire." for f in fields if data.get(f) in (None, "", [])}
    if missing:
        raise ApiError("Certains champs sont manquants.", 422, missing)


def parse_date(value, field="date"):
    if value in (None, ""):
        return None
    try:
        return date.fromisoformat(str(value)[:10])
    except ValueError:
        raise ApiError("Date invalide.", 422, {field: "Format attendu : AAAA-MM-JJ."})


def parse_datetime(value, field="date"):
    if value in (None, ""):
        return None
    try:
        dt = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
        return dt.replace(tzinfo=None)
    except ValueError:
        raise ApiError("Date et heure invalides.", 422, {field: "Format attendu : AAAA-MM-JJTHH:MM."})


def choice(value, allowed, field):
    if value not in allowed:
        raise ApiError("Valeur non autorisée.", 422, {field: f"Valeurs possibles : {', '.join(allowed)}."})
    return value


def join_list(value):
    if isinstance(value, list):
        return ", ".join(str(v).strip() for v in value if str(v).strip())
    return (value or "").strip()


def get_or_404(model, obj_id, message="Élément introuvable."):
    obj = db.session.get(model, obj_id)
    if obj is None:
        raise ApiError(message, 404)
    return obj


def paginate(query, serializer=lambda o: o.to_dict()):
    try:
        page = max(int(request.args.get("page", 1)), 1)
        per_page = min(max(int(request.args.get("per_page", 20)), 1), 100)
    except ValueError:
        page, per_page = 1, 20
    total = query.order_by(None).count()
    items = query.limit(per_page).offset((page - 1) * per_page).all()
    return jsonify(
        {
            "data": [serializer(i) for i in items],
            "total": total,
            "page": page,
            "per_page": per_page,
            "pages": max((total + per_page - 1) // per_page, 1),
        }
    )


def search_arg():
    q = (request.args.get("q") or "").strip()
    return f"%{q}%" if q else None


def forbid():
    raise ApiError("Vous n'avez pas les droits pour cette action.", 403)


__all__ = [
    "ApiError",
    "MANAGEMENT",
    "RESEARCH",
    "STAFF",
    "abort",
    "choice",
    "current_user",
    "forbid",
    "get_json",
    "get_or_404",
    "join_list",
    "login_required",
    "paginate",
    "parse_date",
    "parse_datetime",
    "require_fields",
    "roles_required",
    "search_arg",
]
