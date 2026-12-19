from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Event, Room
from ..utils import (
    MANAGEMENT,
    ApiError,
    choice,
    current_user,
    forbid,
    get_json,
    get_or_404,
    login_required,
    parse_datetime,
    require_fields,
    roles_required,
)

bp = Blueprint("events", __name__, url_prefix="/api/events")

ORGANIZERS = ("admin", "labhead", "researcher", "teacher", "secretary")


@bp.get("")
@login_required
def list_events():
    query = Event.query
    if start := parse_datetime(request.args.get("from"), "from"):
        query = query.filter(Event.ends_at >= start)
    if end := parse_datetime(request.args.get("to"), "to"):
        query = query.filter(Event.starts_at <= end)
    if (event_type := request.args.get("type")) in Event.TYPES:
        query = query.filter_by(event_type=event_type)
    limit = request.args.get("limit", type=int)
    query = query.order_by(Event.starts_at)
    if limit:
        query = query.limit(min(limit, 200))
    return jsonify({"data": [e.to_dict() for e in query]})


def _apply(event, data):
    for field in ("title", "description", "speaker", "location"):
        if field in data:
            setattr(event, field, (data[field] or "").strip())
    if "type" in data:
        event.event_type = choice(data["type"], Event.TYPES, "type")
    if "starts_at" in data:
        event.starts_at = parse_datetime(data["starts_at"], "starts_at")
    if "ends_at" in data:
        event.ends_at = parse_datetime(data["ends_at"], "ends_at")
    if "is_public" in data:
        event.is_public = bool(data["is_public"])
    if "room_id" in data:
        event.room = get_or_404(Room, int(data["room_id"]), "Salle introuvable.") if data["room_id"] else None
    if not event.starts_at or not event.ends_at:
        raise ApiError("Dates obligatoires.", 422, {"starts_at": "Champ obligatoire."})
    if event.ends_at <= event.starts_at:
        raise ApiError("La fin doit être après le début.", 422, {"ends_at": "Avant le début."})


@bp.post("")
@roles_required(*ORGANIZERS)
def create_event():
    data = get_json()
    require_fields(data, "title", "starts_at", "ends_at")
    event = Event(organizer=current_user())
    _apply(event, data)
    db.session.add(event)
    db.session.commit()
    return jsonify(event.to_dict()), 201


def _check(event):
    me = current_user()
    if not (me.role in MANAGEMENT or me.role == "secretary" or event.organizer_id == me.id):
        forbid()


@bp.patch("/<int:event_id>")
@login_required
def update_event(event_id):
    event = get_or_404(Event, event_id, "Événement introuvable.")
    _check(event)
    _apply(event, get_json())
    db.session.commit()
    return jsonify(event.to_dict())


@bp.delete("/<int:event_id>")
@login_required
def delete_event(event_id):
    event = get_or_404(Event, event_id, "Événement introuvable.")
    _check(event)
    db.session.delete(event)
    db.session.commit()
    return "", 204
