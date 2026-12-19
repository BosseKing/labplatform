from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Reservation, Room
from ..utils import (
    STAFF,
    ApiError,
    choice,
    current_user,
    forbid,
    get_json,
    get_or_404,
    join_list,
    login_required,
    parse_datetime,
    require_fields,
    roles_required,
)

bp = Blueprint("rooms", __name__, url_prefix="/api")

# Les réservations sont validées par le secrétariat, la direction ou l'administration
APPROVERS = STAFF


@bp.get("/rooms")
@login_required
def list_rooms():
    return jsonify({"data": [r.to_dict() for r in Room.query.order_by(Room.kind, Room.name)]})


def _apply_room(room, data):
    for field in ("name", "location"):
        if field in data:
            setattr(room, field, (data[field] or "").strip())
    if "kind" in data:
        room.kind = choice(data["kind"], Room.KINDS, "kind")
    if "capacity" in data:
        try:
            room.capacity = max(0, int(data["capacity"] or 0))
        except (TypeError, ValueError):
            raise ApiError("Capacité invalide.", 422, {"capacity": "Nombre attendu."})
    if "equipment" in data:
        room.equipment = join_list(data["equipment"])
    if "is_available" in data:
        room.is_available = bool(data["is_available"])


@bp.post("/rooms")
@roles_required("admin", "secretary")
def create_room():
    data = get_json()
    require_fields(data, "name")
    if Room.query.filter_by(name=data["name"].strip()).first():
        raise ApiError("Une salle porte déjà ce nom.", 409, {"name": "Déjà utilisé."})
    room = Room(name="")
    _apply_room(room, data)
    db.session.add(room)
    db.session.commit()
    return jsonify(room.to_dict()), 201


@bp.patch("/rooms/<int:room_id>")
@roles_required("admin", "secretary")
def update_room(room_id):
    room = get_or_404(Room, room_id, "Salle introuvable.")
    _apply_room(room, get_json())
    db.session.commit()
    return jsonify(room.to_dict())


@bp.delete("/rooms/<int:room_id>")
@roles_required("admin")
def delete_room(room_id):
    db.session.delete(get_or_404(Room, room_id, "Salle introuvable."))
    db.session.commit()
    return "", 204


# ─── Réservations ───────────────────────────────────────────────────────


def _conflicts(room_id, start, end, exclude_id=None):
    query = Reservation.query.filter(
        Reservation.room_id == room_id,
        Reservation.status.in_(("pending", "approved")),
        Reservation.starts_at < end,
        Reservation.ends_at > start,
    )
    if exclude_id:
        query = query.filter(Reservation.id != exclude_id)
    return query.first()


@bp.get("/reservations")
@login_required
def list_reservations():
    me = current_user()
    query = Reservation.query
    if request.args.get("scope") == "all":
        # Planning complet : le personnel voit tout, les autres voient les créneaux validés et leurs demandes
        if me.role not in APPROVERS:
            query = query.filter(db.or_(Reservation.status == "approved", Reservation.user_id == me.id))
    else:
        query = query.filter_by(user_id=me.id)
    if room_id := request.args.get("room_id", type=int):
        query = query.filter_by(room_id=room_id)
    if (status := request.args.get("status")) in Reservation.STATUSES:
        query = query.filter_by(status=status)
    if start := parse_datetime(request.args.get("from"), "from"):
        query = query.filter(Reservation.ends_at >= start)
    if end := parse_datetime(request.args.get("to"), "to"):
        query = query.filter(Reservation.starts_at <= end)
    return jsonify({"data": [r.to_dict() for r in query.order_by(Reservation.starts_at)]})


@bp.post("/reservations")
@login_required
def create_reservation():
    me = current_user()
    data = get_json()
    require_fields(data, "room_id", "purpose", "starts_at", "ends_at")
    room = get_or_404(Room, int(data["room_id"]), "Salle introuvable.")
    if not room.is_available:
        raise ApiError("Cette salle est indisponible pour le moment.", 422)
    start = parse_datetime(data["starts_at"], "starts_at")
    end = parse_datetime(data["ends_at"], "ends_at")
    if end <= start:
        raise ApiError("La fin doit être après le début.", 422, {"ends_at": "Avant le début."})
    if clash := _conflicts(room.id, start, end):
        raise ApiError(
            f"Créneau déjà pris ({clash.starts_at:%d/%m %H:%M} – {clash.ends_at:%H:%M}).", 409, {"starts_at": "Conflit."}
        )
    reservation = Reservation(
        room=room,
        user=me,
        purpose=data["purpose"].strip(),
        starts_at=start,
        ends_at=end,
        # Le personnel qui gère les salles n'a pas besoin de faire valider ses propres demandes
        status="approved" if me.role in APPROVERS else "pending",
        decided_by=me if me.role in APPROVERS else None,
    )
    db.session.add(reservation)
    db.session.commit()
    return jsonify(reservation.to_dict()), 201


@bp.patch("/reservations/<int:res_id>")
@login_required
def decide_reservation(res_id):
    me = current_user()
    reservation = get_or_404(Reservation, res_id, "Réservation introuvable.")
    data = get_json()
    status = choice(data.get("status"), Reservation.STATUSES, "status")
    if status == "cancelled":
        if reservation.user_id != me.id and me.role not in APPROVERS:
            forbid()
    elif status in ("approved", "rejected"):
        if me.role not in APPROVERS:
            forbid()
        if status == "approved" and (
            clash := _conflicts(reservation.room_id, reservation.starts_at, reservation.ends_at, reservation.id)
        ) and clash.status == "approved":
            raise ApiError("Un autre créneau validé occupe déjà cette salle.", 409)
        reservation.decided_by = me
    else:
        raise ApiError("Changement de statut non autorisé.", 422)
    reservation.status = status
    db.session.commit()
    return jsonify(reservation.to_dict())
