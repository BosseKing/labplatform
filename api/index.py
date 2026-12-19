"""Point d'entrée de l'API sur Vercel.

La démonstration tourne sur SQLite dans /tmp : la base est créée et remplie
avec le laboratoire fictif au démarrage de chaque instance, puis repart de
zéro quand l'instance est recyclée.
"""
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "backend"))

os.environ.setdefault("DATABASE_URL", "sqlite:////tmp/orion-lab.db")
os.environ.setdefault("UPLOAD_FOLDER", "/tmp/orion-uploads")

from app import create_app  # noqa: E402
from app.extensions import db  # noqa: E402
from app.models import User  # noqa: E402
from app.seed import seed  # noqa: E402

app = create_app()

with app.app_context():
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)
    if not User.query.first():
        seed()
        db.session.commit()
