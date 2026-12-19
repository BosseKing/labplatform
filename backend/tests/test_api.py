import io
from datetime import date, datetime, timedelta

from app.models import Project, Publication, Room, User

from .conftest import EMAILS


def iso_at(days, hour):
    return (datetime.combine(date.today() + timedelta(days=days), datetime.min.time()) + timedelta(hours=hour)).isoformat()


# ─── Authentification ───────────────────────────────────────────────────


def test_login_ok_and_me(client, login):
    headers = login("researcher")
    res = client.get("/api/auth/me", headers=headers)
    assert res.status_code == 200
    assert res.get_json()["email"] == EMAILS["researcher"]


def test_login_wrong_password(client):
    res = client.post("/api/auth/login", json={"email": EMAILS["admin"], "password": "nope"})
    assert res.status_code == 401
    assert "incorrect" in res.get_json()["message"]


def test_inactive_account_cannot_login(client):
    res = client.post("/api/auth/login", json={"email": "thomas.girard@orion-lab.example", "password": "demo1234"})
    assert res.status_code == 403


def test_requires_token(client):
    assert client.get("/api/projects").status_code == 401


def test_refresh_and_logout(client):
    res = client.post("/api/auth/login", json={"email": EMAILS["student"], "password": "demo1234"}).get_json()
    refreshed = client.post("/api/auth/refresh", headers={"Authorization": f"Bearer {res['refresh_token']}"})
    assert refreshed.status_code == 200
    access = {"Authorization": f"Bearer {res['access_token']}"}
    assert client.post("/api/auth/logout", headers=access).status_code == 200
    assert client.get("/api/auth/me", headers=access).status_code == 401


def test_change_password(client, login):
    headers = login("student")
    res = client.post("/api/auth/password", headers=headers, json={"current_password": "demo1234", "new_password": "nouveau-mdp"})
    assert res.status_code == 200
    ok = client.post("/api/auth/login", json={"email": EMAILS["student"], "password": "nouveau-mdp"})
    assert ok.status_code == 200


def test_public_lab_info(client):
    data = client.get("/api/lab").get_json()
    assert data["name"] == "Laboratoire Orion"
    assert data["stats"]["teams"] == 4


# ─── Membres ────────────────────────────────────────────────────────────


def test_student_cannot_create_user(client, login):
    res = client.post("/api/users", headers=login("student"), json={})
    assert res.status_code == 403


def test_secretary_creates_user_but_not_admin(client, login):
    headers = login("secretary")
    payload = {"first_name": "Test", "last_name": "Membre", "email": "test@orion-lab.example", "role": "student", "password": "motdepasse"}
    assert client.post("/api/users", headers=headers, json=payload).status_code == 201
    payload |= {"email": "admin2@orion-lab.example", "role": "admin"}
    assert client.post("/api/users", headers=headers, json=payload).status_code == 403


def test_duplicate_email_rejected(client, login):
    payload = {"first_name": "A", "last_name": "B", "email": EMAILS["student"], "role": "student", "password": "motdepasse"}
    res = client.post("/api/users", headers=login("admin"), json=payload)
    assert res.status_code == 409


def test_inactive_users_hidden_from_members(client, login):
    data = client.get("/api/users?per_page=100", headers=login("student")).get_json()
    assert all(u["is_active"] for u in data["data"])
    staff = client.get("/api/users?per_page=100", headers=login("secretary")).get_json()
    assert staff["total"] == data["total"] + 1


def test_search_and_pagination(client, login):
    data = client.get("/api/users?q=haddad", headers=login("admin")).get_json()
    assert data["total"] == 1
    page = client.get("/api/users?per_page=5&page=2", headers=login("admin")).get_json()
    assert page["page"] == 2 and len(page["data"]) == 5


# ─── Projets ────────────────────────────────────────────────────────────


def test_researcher_creates_project_and_becomes_lead(client, login):
    res = client.post("/api/projects", headers=login("researcher"), json={"title": "Nouveau projet", "status": "planned"})
    assert res.status_code == 201
    body = res.get_json()
    assert body["lead"]["name"].endswith("Karim Haddad")
    assert body["member_count"] == 1


def test_student_cannot_create_project(client, login):
    assert client.post("/api/projects", headers=login("student"), json={"title": "X"}).status_code == 403


def test_only_lead_or_management_edits_project(client, app, login):
    saturne = Project.query.filter_by(acronym="SATURNE").one()
    assert client.patch(f"/api/projects/{saturne.id}", headers=login("researcher2"), json={"progress": 99}).status_code == 403
    res = client.patch(f"/api/projects/{saturne.id}", headers=login("researcher"), json={"progress": 55})
    assert res.status_code == 200 and res.get_json()["progress"] == 55


def test_project_dates_validated(client, login):
    res = client.post(
        "/api/projects", headers=login("labhead"), json={"title": "X", "start_date": "2026-05-01", "end_date": "2026-01-01"}
    )
    assert res.status_code == 422


def test_member_can_tick_milestone(client, login):
    hakori = Project.query.filter_by(acronym="HAKORI").one()
    milestone = next(m for m in hakori.milestones if not m.done)
    res = client.patch(
        f"/api/projects/{hakori.id}/milestones/{milestone.id}", headers=login("student"), json={"done": True, "title": "Pirate"}
    )
    assert res.status_code == 200
    assert res.get_json()["done"] is True
    assert res.get_json()["title"] != "Pirate"  # un membre ne renomme pas un jalon


def test_my_projects_filter(client, login):
    data = client.get("/api/projects?mine=true", headers=login("student")).get_json()
    assert [p["acronym"] for p in data["data"]] == ["HAKORI"]


# ─── Publications ───────────────────────────────────────────────────────


def test_drafts_hidden_from_others(client, login):
    draft = Publication.query.filter_by(status="draft").first()
    titles = [p["title"] for p in client.get("/api/publications?per_page=100", headers=login("teacher")).get_json()["data"]]
    assert draft.title not in titles
    assert client.get(f"/api/publications/{draft.id}", headers=login("teacher")).status_code == 404
    titles = [p["title"] for p in client.get("/api/publications?per_page=100", headers=login("labhead")).get_json()["data"]]
    assert draft.title in titles


def test_create_publication_adds_creator_as_author(client, login):
    res = client.post("/api/publications", headers=login("student2"), json={"title": "Article", "authors": "S. Jlassi", "type": "conference", "status": "submitted", "year": 2026})
    assert res.status_code == 201
    assert len(res.get_json()["lab_authors"]) == 1


def test_publication_type_validated(client, login):
    res = client.post("/api/publications", headers=login("researcher"), json={"title": "A", "authors": "B", "type": "blog"})
    assert res.status_code == 422


# ─── Salles et réservations ─────────────────────────────────────────────


def test_reservation_flow_with_conflict(client, login):
    room = Room.query.filter_by(name="Salle de réunion C210").one()
    student = login("student")
    payload = {"room_id": room.id, "purpose": "Réunion", "starts_at": iso_at(30, 9), "ends_at": iso_at(30, 11)}
    res = client.post("/api/reservations", headers=student, json=payload)
    assert res.status_code == 201 and res.get_json()["status"] == "pending"
    res_id = res.get_json()["id"]

    overlap = payload | {"starts_at": iso_at(30, 10), "ends_at": iso_at(30, 12)}
    assert client.post("/api/reservations", headers=login("student2"), json=overlap).status_code == 409

    assert client.patch(f"/api/reservations/{res_id}", headers=student, json={"status": "approved"}).status_code == 403
    approved = client.patch(f"/api/reservations/{res_id}", headers=login("secretary"), json={"status": "approved"})
    assert approved.status_code == 200 and approved.get_json()["decided_by"] is not None

    assert client.patch(f"/api/reservations/{res_id}", headers=student, json={"status": "cancelled"}).status_code == 200


def test_staff_reservation_auto_approved(client, login):
    room = Room.query.filter_by(name="Salle de conférences").one()
    payload = {"room_id": room.id, "purpose": "Conseil", "starts_at": iso_at(40, 9), "ends_at": iso_at(40, 10)}
    res = client.post("/api/reservations", headers=login("secretary"), json=payload)
    assert res.get_json()["status"] == "approved"


def test_reservation_end_before_start(client, login):
    room = Room.query.first()
    payload = {"room_id": room.id, "purpose": "X", "starts_at": iso_at(5, 11), "ends_at": iso_at(5, 9)}
    assert client.post("/api/reservations", headers=login("student"), json=payload).status_code == 422


# ─── Documents ──────────────────────────────────────────────────────────


def test_restricted_documents(client, login):
    student_docs = client.get("/api/documents?per_page=100", headers=login("student")).get_json()
    staff_docs = client.get("/api/documents?per_page=100", headers=login("secretary")).get_json()
    assert all(not d["is_restricted"] for d in student_docs["data"])
    assert staff_docs["total"] > student_docs["total"]


def test_upload_and_download(client, login):
    headers = login("secretary")
    data = {"title": "Compte rendu", "category": "rapport", "file": (io.BytesIO(b"contenu"), "cr.txt")}
    res = client.post("/api/documents", headers=headers, data=data, content_type="multipart/form-data")
    assert res.status_code == 201
    doc = res.get_json()
    assert doc["has_file"] and doc["size"] == 7
    dl = client.get(f"/api/documents/{doc['id']}/download", headers=login("student"))
    assert dl.status_code == 200 and dl.data == b"contenu"


def test_upload_rejects_bad_extension(client, login):
    data = {"title": "X", "file": (io.BytesIO(b"x"), "script.exe")}
    res = client.post("/api/documents", headers=login("secretary"), data=data, content_type="multipart/form-data")
    assert res.status_code == 422


def test_student_cannot_upload(client, login):
    res = client.post("/api/documents", headers=login("student"), data={"title": "X"}, content_type="multipart/form-data")
    assert res.status_code == 403


# ─── Budget, tableau de bord, rapports ──────────────────────────────────


def test_budget_reserved_to_management(client, login):
    assert client.get("/api/budget/summary", headers=login("researcher")).status_code == 403
    data = client.get("/api/budget/summary", headers=login("labhead")).get_json()
    assert data["income"] > 0 and data["balance"] == round(data["income"] - data["spent"], 2)
    assert len(data["by_month"]) == 12


def test_project_lead_adds_expense(client, login):
    saturne = Project.query.filter_by(acronym="SATURNE").one()
    payload = {"label": "Mission", "amount": 500, "date": date.today().isoformat(), "category": "mission", "project_id": saturne.id}
    assert client.post("/api/budget/expenses", headers=login("researcher"), json=payload).status_code == 201
    assert client.post("/api/budget/expenses", headers=login("researcher2"), json=payload).status_code == 403


def test_dashboard_by_role(client, login):
    for role in ("admin", "labhead", "secretary", "researcher", "teacher", "student"):
        data = client.get("/api/dashboard", headers=login(role)).get_json()
        assert data["user"]["role"] == role.rstrip("2")
        assert len(data["stats"]) >= 3
    sec = client.get("/api/dashboard", headers=login("secretary")).get_json()
    assert "pending_reservations" in sec


def test_reports(client, login):
    assert client.get("/api/reports", headers=login("teacher")).status_code == 403
    data = client.get("/api/reports", headers=login("labhead")).get_json()
    assert data["totals"]["publications"] == Publication.query.filter_by(status="published").count()
    assert len(data["teams"]) == 4


def test_settings(client, login):
    assert client.patch("/api/settings", headers=login("student"), json={"lab_name": "X"}).status_code == 403
    res = client.patch("/api/settings", headers=login("admin"), json={"lab_name": "Labo test", "unknown": "ignored"})
    assert res.get_json()["lab_name"] == "Labo test"
    assert "unknown" not in res.get_json()


def test_courses_mine(client, login):
    teacher = client.get("/api/courses?mine=true", headers=login("teacher")).get_json()["data"]
    assert [c["code"] for c in teacher] == ["RAA-204"]
    student = client.get("/api/courses?mine=true", headers=login("student")).get_json()["data"]
    assert [c["code"] for c in student] == ["DOC-01"]


def test_teacher_cannot_edit_other_course(client, login):
    other = client.get("/api/courses", headers=login("teacher")).get_json()["data"]
    target = next(c for c in other if c["code"] != "RAA-204")
    assert client.patch(f"/api/courses/{target['id']}", headers=login("teacher"), json={"hours": 1}).status_code == 403


def test_admin_cannot_delete_self(client, login):
    me = User.query.filter_by(email=EMAILS["admin"]).one()
    assert client.delete(f"/api/users/{me.id}", headers=login("admin")).status_code == 422
