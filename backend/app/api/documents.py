import os
import uuid

from flask import Blueprint, current_app, jsonify, request, send_from_directory

from ..extensions import db
from ..models import Document
from ..utils import (
    STAFF,
    ApiError,
    choice,
    current_user,
    forbid,
    get_or_404,
    login_required,
    paginate,
    roles_required,
    search_arg,
)

bp = Blueprint("documents", __name__, url_prefix="/api/documents")

PRIVILEGED = STAFF  # voient les documents à accès restreint


def _visible(query, user):
    if user.role not in PRIVILEGED:
        query = query.filter_by(is_restricted=False)
    return query


@bp.get("")
@login_required
def list_documents():
    me = current_user()
    query = _visible(Document.query, me)
    if (category := request.args.get("category")) in Document.CATEGORIES:
        query = query.filter_by(category=category)
    if q := search_arg():
        query = query.filter(db.or_(Document.title.ilike(q), Document.description.ilike(q)))
    return paginate(query.order_by(Document.created_at.desc()))


def _form_bool(value):
    return str(value).lower() in ("1", "true", "on", "yes")


@bp.post("")
@roles_required(*STAFF, "researcher", "teacher")
def upload_document():
    me = current_user()
    title = (request.form.get("title") or "").strip()
    if not title:
        raise ApiError("Le titre est obligatoire.", 422, {"title": "Champ obligatoire."})
    doc = Document(
        title=title,
        category=choice(request.form.get("category", "autre"), Document.CATEGORIES, "category"),
        description=(request.form.get("description") or "").strip(),
        is_restricted=_form_bool(request.form.get("is_restricted")) and me.role in PRIVILEGED,
        uploaded_by=me,
    )
    file = request.files.get("file")
    if file and file.filename:
        ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
        if ext not in current_app.config["ALLOWED_EXTENSIONS"]:
            raise ApiError("Type de fichier non accepté.", 422, {"file": "Format non autorisé."})
        folder = current_app.config["UPLOAD_FOLDER"]
        os.makedirs(folder, exist_ok=True)
        stored = f"{uuid.uuid4().hex}.{ext}"
        path = os.path.join(folder, stored)
        file.save(path)
        doc.filename = stored
        doc.original_name = os.path.basename(file.filename)
        doc.size = os.path.getsize(path)
    db.session.add(doc)
    db.session.commit()
    return jsonify(doc.to_dict()), 201


@bp.get("/<int:doc_id>/download")
@login_required
def download_document(doc_id):
    me = current_user()
    doc = get_or_404(Document, doc_id, "Document introuvable.")
    if doc.is_restricted and me.role not in PRIVILEGED:
        raise ApiError("Document introuvable.", 404)
    if not doc.filename:
        raise ApiError("Aucun fichier n'est joint à ce document.", 404)
    return send_from_directory(
        current_app.config["UPLOAD_FOLDER"], doc.filename, as_attachment=True, download_name=doc.original_name
    )


@bp.delete("/<int:doc_id>")
@login_required
def delete_document(doc_id):
    me = current_user()
    doc = get_or_404(Document, doc_id, "Document introuvable.")
    if not (me.role in PRIVILEGED or doc.uploaded_by_id == me.id):
        forbid()
    if doc.filename:
        try:
            os.remove(os.path.join(current_app.config["UPLOAD_FOLDER"], doc.filename))
        except FileNotFoundError:
            pass
    db.session.delete(doc)
    db.session.commit()
    return "", 204
