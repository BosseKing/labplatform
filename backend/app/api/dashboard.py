from collections import Counter
from datetime import date, timedelta

from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import (
    Announcement,
    Course,
    Document,
    Event,
    Expense,
    Funding,
    Milestone,
    Project,
    Publication,
    Reservation,
    Setting,
    Team,
    User,
    utcnow,
)
from ..utils import (
    MANAGEMENT,
    STAFF,
    current_user,
    get_json,
    get_or_404,
    login_required,
    require_fields,
    roles_required,
)

bp = Blueprint("dashboard", __name__, url_prefix="/api")

DEFAULT_SETTINGS = {
    "lab_name": "Laboratoire Orion",
    "lab_full_name": "Laboratoire de recherche en raisonnement et apprentissage automatique",
    "institution": "Faculté des sciences",
    "address": "Bâtiment C, 2e étage",
    "email": "contact@orion-lab.example",
    "phone": "",
    "website": "",
    "academic_year": "2026-2027",
    "currency": "DT",
}


def get_settings():
    values = dict(DEFAULT_SETTINGS)
    values.update({s.key: s.value for s in Setting.query.all()})
    return values


@bp.get("/lab")
def lab_info():
    """Informations publiques affichées sur la page de connexion."""
    s = get_settings()
    return jsonify(
        {
            "name": s["lab_name"],
            "full_name": s["lab_full_name"],
            "institution": s["institution"],
            "academic_year": s["academic_year"],
            "currency": s["currency"],
            "stats": {
                "members": User.query.filter_by(is_active=True).count(),
                "teams": Team.query.count(),
                "projects": Project.query.filter_by(status="active").count(),
                "publications": Publication.query.filter_by(status="published").count(),
            },
        }
    )


@bp.get("/settings")
@login_required
def read_settings():
    return jsonify(get_settings())


@bp.patch("/settings")
@roles_required("admin", "labhead")
def update_settings():
    data = get_json()
    for key, value in data.items():
        if key in DEFAULT_SETTINGS:
            setting = db.session.get(Setting, key) or Setting(key=key)
            setting.value = str(value or "").strip()
            db.session.add(setting)
    db.session.commit()
    return jsonify(get_settings())


# ─── Annonces ───────────────────────────────────────────────────────────


@bp.get("/announcements")
@login_required
def list_announcements():
    query = Announcement.query.order_by(Announcement.pinned.desc(), Announcement.created_at.desc())
    return jsonify({"data": [a.to_dict() for a in query.limit(request.args.get("limit", 20, type=int))]})


@bp.post("/announcements")
@roles_required(*STAFF)
def create_announcement():
    data = get_json()
    require_fields(data, "title")
    ann = Announcement(
        title=data["title"].strip(),
        body=(data.get("body") or "").strip(),
        pinned=bool(data.get("pinned")),
        author=current_user(),
    )
    db.session.add(ann)
    db.session.commit()
    return jsonify(ann.to_dict()), 201


@bp.delete("/announcements/<int:ann_id>")
@roles_required(*STAFF)
def delete_announcement(ann_id):
    db.session.delete(get_or_404(Announcement, ann_id, "Annonce introuvable."))
    db.session.commit()
    return "", 204


# ─── Tableau de bord ────────────────────────────────────────────────────


def _my_projects(user):
    return Project.query.filter(
        db.or_(Project.lead_id == user.id, Project.members.any(User.id == user.id))
    )


@bp.get("/dashboard")
@login_required
def dashboard():
    me = current_user()
    now = utcnow()
    today = date.today()
    year = today.year

    upcoming = Event.query.filter(Event.ends_at >= now).order_by(Event.starts_at).limit(5).all()
    announcements = (
        Announcement.query.order_by(Announcement.pinned.desc(), Announcement.created_at.desc()).limit(3).all()
    )
    stats = []
    extra = {}

    if me.role in ("admin", "labhead"):
        income = sum(f.amount for f in Funding.query.filter_by(year=year))
        spent = sum(e.amount for e in Expense.query.filter(db.extract("year", Expense.date) == year))
        stats = [
            {"key": "members", "label": "Membres actifs", "value": User.query.filter_by(is_active=True).count()},
            {"key": "projects", "label": "Projets en cours", "value": Project.query.filter_by(status="active").count()},
            {
                "key": "publications",
                "label": f"Publications {year}",
                "value": Publication.query.filter_by(year=year, status="published").count(),
            },
            {"key": "budget", "label": "Budget consommé", "value": round(spent / income * 100) if income else 0, "unit": "%"},
        ]
        extra["projects"] = [p.to_dict() for p in Project.query.filter_by(status="active").order_by(Project.end_date).limit(5)]
        extra["teams"] = [t.to_dict() for t in Team.query.order_by(Team.name)]
        if me.role == "admin":
            extra["recent_users"] = [
                u.to_dict() for u in User.query.order_by(User.created_at.desc(), User.id.desc()).limit(5)
            ]
    elif me.role == "secretary":
        week_end = now + timedelta(days=7)
        stats = [
            {"key": "pending", "label": "Réservations à valider", "value": Reservation.query.filter_by(status="pending").count()},
            {
                "key": "reservations",
                "label": "Créneaux cette semaine",
                "value": Reservation.query.filter(
                    Reservation.status == "approved", Reservation.starts_at >= now, Reservation.starts_at <= week_end
                ).count(),
            },
            {"key": "events", "label": "Événements à venir", "value": Event.query.filter(Event.starts_at >= now).count()},
            {"key": "documents", "label": "Documents", "value": Document.query.count()},
        ]
        extra["pending_reservations"] = [
            r.to_dict() for r in Reservation.query.filter_by(status="pending").order_by(Reservation.starts_at).limit(6)
        ]
    elif me.role in ("researcher", "teacher"):
        my_projects = _my_projects(me)
        stats = [
            {"key": "projects", "label": "Mes projets", "value": my_projects.count()},
            {
                "key": "publications",
                "label": "Mes publications",
                "value": Publication.query.filter(Publication.lab_authors.any(User.id == me.id)).count(),
            },
            {
                "key": "review",
                "label": "En cours d'évaluation",
                "value": Publication.query.filter(
                    Publication.lab_authors.any(User.id == me.id),
                    Publication.status.in_(("submitted", "under_review")),
                ).count(),
            },
        ]
        if me.role == "teacher":
            courses = Course.query.filter_by(teacher_id=me.id).all()
            stats.append({"key": "courses", "label": "Mes cours", "value": len(courses)})
            extra["courses"] = [c.to_dict() for c in courses]
        else:
            stats.append(
                {
                    "key": "supervised",
                    "label": "Doctorants encadrés",
                    "value": User.query.filter(
                        User.role == "student", User.team_id == me.team_id, User.is_active.is_(True)
                    ).count()
                    if me.team_id
                    else 0,
                }
            )
        extra["projects"] = [p.to_dict() for p in my_projects.order_by(Project.status != "active").limit(5)]
        extra["publications"] = [
            p.to_dict()
            for p in Publication.query.filter(Publication.lab_authors.any(User.id == me.id))
            .order_by(Publication.year.desc(), Publication.id.desc())
            .limit(4)
        ]
    else:  # student
        my_projects = _my_projects(me)
        project_ids = [p.id for p in my_projects]
        deadlines = (
            Milestone.query.filter(Milestone.project_id.in_(project_ids), Milestone.done.is_(False))
            .order_by(Milestone.due_date)
            .limit(5)
            .all()
            if project_ids
            else []
        )
        courses = Course.query.filter(Course.students.any(User.id == me.id)).all()
        stats = [
            {"key": "projects", "label": "Mes projets", "value": len(project_ids)},
            {"key": "courses", "label": "Mes cours", "value": len(courses)},
            {
                "key": "publications",
                "label": "Mes publications",
                "value": Publication.query.filter(Publication.lab_authors.any(User.id == me.id)).count(),
            },
            {
                "key": "reservations",
                "label": "Réservations en attente",
                "value": Reservation.query.filter_by(user_id=me.id, status="pending").count(),
            },
        ]
        extra["projects"] = [p.to_dict() for p in my_projects]
        extra["courses"] = [c.to_dict() for c in courses]
        extra["deadlines"] = [{**m.to_dict(), "project": m.project.acronym or m.project.title} for m in deadlines]

    return jsonify(
        {
            "user": me.to_dict(),
            "stats": stats,
            "upcoming_events": [e.to_dict() for e in upcoming],
            "announcements": [a.to_dict() for a in announcements],
            **extra,
        }
    )


@bp.get("/reports")
@roles_required(*MANAGEMENT)
def reports():
    """Indicateurs pour le rapport d'activité."""
    published = Publication.query.filter_by(status="published").all()
    by_year = Counter(p.year for p in published if p.year)
    by_type = Counter(p.pub_type for p in published)

    teams = []
    for team in Team.query.order_by(Team.name):
        member_ids = [m.id for m in team.members]
        teams.append(
            {
                "id": team.id,
                "name": team.name,
                "acronym": team.acronym,
                "members": len(member_ids),
                "projects": Project.query.filter_by(team_id=team.id).count(),
                "publications": Publication.query.filter(
                    Publication.status == "published", Publication.lab_authors.any(User.id.in_(member_ids))
                ).count()
                if member_ids
                else 0,
            }
        )

    roles = Counter(u.role for u in User.query.filter_by(is_active=True))
    project_status = Counter(p.status for p in Project.query.all())
    events_by_type = Counter(e.event_type for e in Event.query.all())

    return jsonify(
        {
            "publications_by_year": [{"year": y, "count": c} for y, c in sorted(by_year.items())],
            "publications_by_type": [{"type": t, "count": c} for t, c in by_type.most_common()],
            "teams": teams,
            "members_by_role": [{"role": r, "count": c} for r, c in roles.most_common()],
            "projects_by_status": [{"status": s, "count": c} for s, c in project_status.most_common()],
            "events_by_type": [{"type": t, "count": c} for t, c in events_by_type.most_common()],
            "totals": {
                "members": User.query.filter_by(is_active=True).count(),
                "projects": Project.query.count(),
                "publications": len(published),
                "events": Event.query.count(),
            },
        }
    )
