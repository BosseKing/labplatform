import os

from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException

from .config import Config
from .extensions import cors, db, jwt
from .models import TokenBlocklist
from .utils import ApiError


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    try:
        os.makedirs(app.instance_path, exist_ok=True)
    except OSError:
        pass  # système de fichiers en lecture seule (hébergement serverless)

    db.init_app(app)
    jwt.init_app(app)
    cors.init_app(app, resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}})

    from .api import auth, budget, courses, dashboard, documents, events, projects, publications, resources, rooms, teams, users

    for module in (auth, users, teams, projects, publications, events, rooms, courses, documents, resources, budget, dashboard):
        app.register_blueprint(module.bp)

    _register_errors(app)
    _register_jwt(app)

    from .seed import register_cli

    register_cli(app)

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    with app.app_context():
        db.create_all()

    return app


def _register_errors(app):
    @app.errorhandler(ApiError)
    def api_error(err):
        payload = {"message": err.message}
        if err.errors:
            payload["errors"] = err.errors
        return jsonify(payload), err.status

    @app.errorhandler(HTTPException)
    def http_error(err):
        messages = {404: "Ressource introuvable.", 405: "Méthode non autorisée.", 413: "Fichier trop volumineux (10 Mo maximum)."}
        return jsonify({"message": messages.get(err.code, err.description)}), err.code


def _register_jwt(app):
    @jwt.token_in_blocklist_loader
    def is_revoked(_header, payload):
        return db.session.query(TokenBlocklist.id).filter_by(jti=payload["jti"]).scalar() is not None

    @jwt.expired_token_loader
    def expired(_header, _payload):
        return jsonify({"message": "Session expirée."}), 401

    @jwt.invalid_token_loader
    @jwt.unauthorized_loader
    def unauthorized(reason):
        return jsonify({"message": "Authentification requise."}), 401

    @jwt.revoked_token_loader
    def revoked(_header, _payload):
        return jsonify({"message": "Session terminée."}), 401
