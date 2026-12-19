import pytest

from app import create_app
from app.config import TestConfig
from app.extensions import db
from app.seed import DEMO_PASSWORD, seed


@pytest.fixture()
def app(tmp_path):
    class Config(TestConfig):
        UPLOAD_FOLDER = str(tmp_path / "uploads")

    app = create_app(Config)
    with app.app_context():
        seed()
        yield app
        db.session.remove()
        db.drop_all()


@pytest.fixture()
def client(app):
    return app.test_client()


EMAILS = {
    "admin": "samir.ouali@orion-lab.example",
    "labhead": "leila.mansouri@orion-lab.example",
    "secretary": "nadia.belkacem@orion-lab.example",
    "researcher": "karim.haddad@orion-lab.example",
    "researcher2": "aicha.diallo@orion-lab.example",
    "teacher": "hedi.gharbi@orion-lab.example",
    "student": "amina.kabore@orion-lab.example",
    "student2": "sarra.jlassi@orion-lab.example",
}


@pytest.fixture()
def login(client):
    def _login(who):
        res = client.post("/api/auth/login", json={"email": EMAILS[who], "password": DEMO_PASSWORD})
        assert res.status_code == 200, res.get_json()
        token = res.get_json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    return _login
