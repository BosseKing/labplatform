from datetime import date, datetime, timezone

from werkzeug.security import check_password_hash, generate_password_hash

from .extensions import db

ROLES = ("admin", "labhead", "researcher", "teacher", "secretary", "student")


def utcnow():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def iso(value):
    if value is None:
        return None
    if isinstance(value, (datetime, date)):
        return value.isoformat()
    return value


project_members = db.Table(
    "project_members",
    db.Column("project_id", db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), primary_key=True),
    db.Column("user_id", db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

publication_authors = db.Table(
    "publication_authors",
    db.Column("publication_id", db.Integer, db.ForeignKey("publications.id", ondelete="CASCADE"), primary_key=True),
    db.Column("user_id", db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)

course_students = db.Table(
    "course_students",
    db.Column("course_id", db.Integer, db.ForeignKey("courses.id", ondelete="CASCADE"), primary_key=True),
    db.Column("user_id", db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
)


class Team(db.Model):
    __tablename__ = "teams"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), unique=True, nullable=False)
    acronym = db.Column(db.String(20))
    description = db.Column(db.Text, default="")
    themes = db.Column(db.String(255), default="")
    lead_id = db.Column(db.Integer, db.ForeignKey("users.id", use_alter=True, ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    lead = db.relationship("User", foreign_keys=[lead_id], post_update=True)
    members = db.relationship("User", back_populates="team", foreign_keys="User.team_id")

    def to_dict(self, detail=False):
        data = {
            "id": self.id,
            "name": self.name,
            "acronym": self.acronym,
            "description": self.description,
            "themes": [t.strip() for t in (self.themes or "").split(",") if t.strip()],
            "lead": self.lead.to_brief() if self.lead else None,
            "member_count": len(self.members),
            "project_count": Project.query.filter_by(team_id=self.id).count(),
        }
        if detail:
            data["members"] = [m.to_brief() for m in self.members]
        return data


class User(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(160), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(80), nullable=False)
    last_name = db.Column(db.String(80), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="student")
    title = db.Column(db.String(80), default="")  # Dr., Pr., Doctorante…
    position = db.Column(db.String(120), default="")  # Maître de conférences, Doctorant…
    phone = db.Column(db.String(40), default="")
    office = db.Column(db.String(40), default="")
    bio = db.Column(db.Text, default="")
    research_interests = db.Column(db.String(255), default="")
    is_active = db.Column(db.Boolean, default=True, nullable=False)
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id", ondelete="SET NULL"))
    joined_at = db.Column(db.Date, default=date.today)
    last_login = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=utcnow)

    team = db.relationship("Team", back_populates="members", foreign_keys=[team_id])

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"

    @property
    def display_name(self):
        return f"{self.title} {self.full_name}".strip()

    def to_brief(self):
        return {
            "id": self.id,
            "name": self.display_name,
            "first_name": self.first_name,
            "last_name": self.last_name,
            "role": self.role,
            "position": self.position,
        }

    def to_dict(self):
        return {
            **self.to_brief(),
            "email": self.email,
            "title": self.title,
            "phone": self.phone,
            "office": self.office,
            "bio": self.bio,
            "research_interests": [t.strip() for t in (self.research_interests or "").split(",") if t.strip()],
            "is_active": self.is_active,
            "team": {"id": self.team.id, "name": self.team.name, "acronym": self.team.acronym} if self.team else None,
            "joined_at": iso(self.joined_at),
            "last_login": iso(self.last_login),
        }


class Project(db.Model):
    __tablename__ = "projects"
    STATUSES = ("planned", "active", "completed", "suspended")

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    acronym = db.Column(db.String(30))
    summary = db.Column(db.Text, default="")
    status = db.Column(db.String(20), default="planned", nullable=False)
    progress = db.Column(db.Integer, default=0, nullable=False)
    funding_source = db.Column(db.String(160), default="")
    budget = db.Column(db.Float, default=0)
    start_date = db.Column(db.Date)
    end_date = db.Column(db.Date)
    keywords = db.Column(db.String(255), default="")
    team_id = db.Column(db.Integer, db.ForeignKey("teams.id", ondelete="SET NULL"))
    lead_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    team = db.relationship("Team")
    lead = db.relationship("User", foreign_keys=[lead_id])
    members = db.relationship("User", secondary=project_members, lazy="subquery")
    expenses = db.relationship("Expense", back_populates="project", cascade="all, delete-orphan")
    milestones = db.relationship(
        "Milestone", back_populates="project", cascade="all, delete-orphan", order_by="Milestone.due_date"
    )

    @property
    def spent(self):
        return round(sum(e.amount for e in self.expenses), 2)

    def to_dict(self, detail=False):
        data = {
            "id": self.id,
            "title": self.title,
            "acronym": self.acronym,
            "summary": self.summary,
            "status": self.status,
            "progress": self.progress,
            "funding_source": self.funding_source,
            "budget": self.budget,
            "spent": self.spent,
            "start_date": iso(self.start_date),
            "end_date": iso(self.end_date),
            "keywords": [k.strip() for k in (self.keywords or "").split(",") if k.strip()],
            "team": {"id": self.team.id, "name": self.team.name, "acronym": self.team.acronym} if self.team else None,
            "lead": self.lead.to_brief() if self.lead else None,
            "member_ids": [m.id for m in self.members],
            "member_count": len(self.members),
        }
        if detail:
            data["members"] = [m.to_brief() for m in self.members]
            data["milestones"] = [m.to_dict() for m in self.milestones]
            data["expenses"] = [e.to_dict() for e in sorted(self.expenses, key=lambda e: e.date, reverse=True)]
            data["publications"] = [
                p.to_dict() for p in Publication.query.filter_by(project_id=self.id).order_by(Publication.year.desc())
            ]
        return data


class Milestone(db.Model):
    __tablename__ = "milestones"
    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    due_date = db.Column(db.Date)
    done = db.Column(db.Boolean, default=False)

    project = db.relationship("Project", back_populates="milestones")

    def to_dict(self):
        return {"id": self.id, "title": self.title, "due_date": iso(self.due_date), "done": self.done}


class Publication(db.Model):
    __tablename__ = "publications"
    TYPES = ("journal", "conference", "chapter", "thesis", "preprint")
    STATUSES = ("draft", "submitted", "under_review", "accepted", "published")

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(300), nullable=False)
    authors_text = db.Column(db.String(500), nullable=False)  # ordre officiel, auteurs externes compris
    venue = db.Column(db.String(200), default="")
    pub_type = db.Column(db.String(20), default="journal")
    status = db.Column(db.String(20), default="draft")
    year = db.Column(db.Integer)
    abstract = db.Column(db.Text, default="")
    keywords = db.Column(db.String(255), default="")
    url = db.Column(db.String(300), default="")
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id", ondelete="SET NULL"))
    created_by_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    project = db.relationship("Project")
    created_by = db.relationship("User", foreign_keys=[created_by_id])
    lab_authors = db.relationship("User", secondary=publication_authors, lazy="subquery")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "authors": self.authors_text,
            "venue": self.venue,
            "type": self.pub_type,
            "status": self.status,
            "year": self.year,
            "abstract": self.abstract,
            "keywords": [k.strip() for k in (self.keywords or "").split(",") if k.strip()],
            "url": self.url,
            "project": {"id": self.project.id, "title": self.project.title, "acronym": self.project.acronym}
            if self.project
            else None,
            "lab_author_ids": [u.id for u in self.lab_authors],
            "lab_authors": [u.to_brief() for u in self.lab_authors],
            "created_by_id": self.created_by_id,
        }


class Event(db.Model):
    __tablename__ = "events"
    TYPES = ("seminar", "defense", "conference", "workshop", "meeting", "other")

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    event_type = db.Column(db.String(20), default="seminar")
    description = db.Column(db.Text, default="")
    speaker = db.Column(db.String(160), default="")
    location = db.Column(db.String(160), default="")
    starts_at = db.Column(db.DateTime, nullable=False)
    ends_at = db.Column(db.DateTime, nullable=False)
    is_public = db.Column(db.Boolean, default=True)
    organizer_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    room_id = db.Column(db.Integer, db.ForeignKey("rooms.id", ondelete="SET NULL"))

    organizer = db.relationship("User")
    room = db.relationship("Room")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "type": self.event_type,
            "description": self.description,
            "speaker": self.speaker,
            "location": self.room.name if self.room else self.location,
            "room_id": self.room_id,
            "starts_at": iso(self.starts_at),
            "ends_at": iso(self.ends_at),
            "is_public": self.is_public,
            "organizer": self.organizer.to_brief() if self.organizer else None,
        }


class Room(db.Model):
    __tablename__ = "rooms"
    KINDS = ("meeting", "lab", "classroom", "equipment")

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), unique=True, nullable=False)
    kind = db.Column(db.String(20), default="meeting")
    capacity = db.Column(db.Integer, default=0)
    location = db.Column(db.String(120), default="")
    equipment = db.Column(db.String(255), default="")
    is_available = db.Column(db.Boolean, default=True)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "kind": self.kind,
            "capacity": self.capacity,
            "location": self.location,
            "equipment": [e.strip() for e in (self.equipment or "").split(",") if e.strip()],
            "is_available": self.is_available,
        }


class Reservation(db.Model):
    __tablename__ = "reservations"
    STATUSES = ("pending", "approved", "rejected", "cancelled")

    id = db.Column(db.Integer, primary_key=True)
    room_id = db.Column(db.Integer, db.ForeignKey("rooms.id", ondelete="CASCADE"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    purpose = db.Column(db.String(200), nullable=False)
    starts_at = db.Column(db.DateTime, nullable=False)
    ends_at = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), default="pending")
    decided_by_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    room = db.relationship("Room")
    user = db.relationship("User", foreign_keys=[user_id])
    decided_by = db.relationship("User", foreign_keys=[decided_by_id])

    def to_dict(self):
        return {
            "id": self.id,
            "room": {"id": self.room.id, "name": self.room.name},
            "user": self.user.to_brief(),
            "purpose": self.purpose,
            "starts_at": iso(self.starts_at),
            "ends_at": iso(self.ends_at),
            "status": self.status,
            "decided_by": self.decided_by.to_brief() if self.decided_by else None,
            "created_at": iso(self.created_at),
        }


class Course(db.Model):
    __tablename__ = "courses"
    id = db.Column(db.Integer, primary_key=True)
    code = db.Column(db.String(20), unique=True, nullable=False)
    title = db.Column(db.String(200), nullable=False)
    level = db.Column(db.String(40), default="")  # M1, M2, Doctorat
    semester = db.Column(db.String(10), default="S1")
    hours = db.Column(db.Integer, default=0)
    description = db.Column(db.Text, default="")
    schedule = db.Column(db.String(120), default="")  # ex. « Lundi 9h-12h »
    teacher_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    room_id = db.Column(db.Integer, db.ForeignKey("rooms.id", ondelete="SET NULL"))

    teacher = db.relationship("User")
    room = db.relationship("Room")
    students = db.relationship("User", secondary=course_students, lazy="subquery")

    def to_dict(self, detail=False):
        data = {
            "id": self.id,
            "code": self.code,
            "title": self.title,
            "level": self.level,
            "semester": self.semester,
            "hours": self.hours,
            "description": self.description,
            "schedule": self.schedule,
            "teacher": self.teacher.to_brief() if self.teacher else None,
            "room": {"id": self.room.id, "name": self.room.name} if self.room else None,
            "student_ids": [s.id for s in self.students],
            "student_count": len(self.students),
        }
        if detail:
            data["students"] = [s.to_brief() for s in self.students]
        return data


class Document(db.Model):
    __tablename__ = "documents"
    CATEGORIES = ("administratif", "rapport", "contrat", "proces_verbal", "modele", "autre")

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(30), default="autre")
    description = db.Column(db.Text, default="")
    filename = db.Column(db.String(255))  # nom stocké sur disque
    original_name = db.Column(db.String(255))
    size = db.Column(db.Integer, default=0)
    is_restricted = db.Column(db.Boolean, default=False)  # visible seulement par la direction et l'administration
    uploaded_by_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    uploaded_by = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "category": self.category,
            "description": self.description,
            "original_name": self.original_name,
            "size": self.size,
            "has_file": bool(self.filename),
            "is_restricted": self.is_restricted,
            "uploaded_by": self.uploaded_by.to_brief() if self.uploaded_by else None,
            "created_at": iso(self.created_at),
        }


class Resource(db.Model):
    __tablename__ = "resources"
    KINDS = ("dataset", "software", "book", "tutorial", "service", "other")

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    kind = db.Column(db.String(20), default="other")
    description = db.Column(db.Text, default="")
    url = db.Column(db.String(300), default="")
    tags = db.Column(db.String(255), default="")
    added_by_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    added_by = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "kind": self.kind,
            "description": self.description,
            "url": self.url,
            "tags": [t.strip() for t in (self.tags or "").split(",") if t.strip()],
            "added_by": self.added_by.to_brief() if self.added_by else None,
            "created_at": iso(self.created_at),
        }


class Funding(db.Model):
    """Ressources financières du laboratoire (dotation, contrats, conventions)."""

    __tablename__ = "fundings"
    id = db.Column(db.Integer, primary_key=True)
    source = db.Column(db.String(160), nullable=False)
    kind = db.Column(db.String(40), default="dotation")
    amount = db.Column(db.Float, nullable=False)
    year = db.Column(db.Integer, nullable=False)
    received_on = db.Column(db.Date)
    notes = db.Column(db.String(255), default="")

    def to_dict(self):
        return {
            "id": self.id,
            "source": self.source,
            "kind": self.kind,
            "amount": self.amount,
            "year": self.year,
            "received_on": iso(self.received_on),
            "notes": self.notes,
        }


class Expense(db.Model):
    __tablename__ = "expenses"
    CATEGORIES = ("equipement", "mission", "consommables", "logiciels", "publication", "autre")

    id = db.Column(db.Integer, primary_key=True)
    label = db.Column(db.String(200), nullable=False)
    category = db.Column(db.String(30), default="autre")
    amount = db.Column(db.Float, nullable=False)
    date = db.Column(db.Date, nullable=False, default=date.today)
    project_id = db.Column(db.Integer, db.ForeignKey("projects.id", ondelete="CASCADE"))
    created_by_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))

    project = db.relationship("Project", back_populates="expenses")
    created_by = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "label": self.label,
            "category": self.category,
            "amount": self.amount,
            "date": iso(self.date),
            "project": {"id": self.project.id, "title": self.project.title, "acronym": self.project.acronym}
            if self.project
            else None,
        }


class Announcement(db.Model):
    __tablename__ = "announcements"
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    body = db.Column(db.Text, default="")
    pinned = db.Column(db.Boolean, default=False)
    author_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    created_at = db.Column(db.DateTime, default=utcnow)

    author = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "body": self.body,
            "pinned": self.pinned,
            "author": self.author.to_brief() if self.author else None,
            "created_at": iso(self.created_at),
        }


class Setting(db.Model):
    __tablename__ = "settings"
    key = db.Column(db.String(60), primary_key=True)
    value = db.Column(db.Text, default="")


class TokenBlocklist(db.Model):
    __tablename__ = "token_blocklist"
    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(64), unique=True, nullable=False, index=True)
    created_at = db.Column(db.DateTime, default=utcnow)
