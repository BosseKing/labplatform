from collections import defaultdict
from datetime import date

from flask import Blueprint, jsonify, request

from ..extensions import db
from ..models import Expense, Funding, Project
from ..utils import (
    MANAGEMENT,
    ApiError,
    choice,
    current_user,
    forbid,
    get_json,
    get_or_404,
    login_required,
    parse_date,
    require_fields,
    roles_required,
)
from .projects import can_edit as can_edit_project

bp = Blueprint("budget", __name__, url_prefix="/api/budget")


def _year():
    return request.args.get("year", type=int) or date.today().year


@bp.get("/summary")
@roles_required(*MANAGEMENT)
def summary():
    year = _year()
    fundings = Funding.query.filter_by(year=year).order_by(Funding.received_on).all()
    expenses = Expense.query.filter(db.extract("year", Expense.date) == year).all()
    income = round(sum(f.amount for f in fundings), 2)
    spent = round(sum(e.amount for e in expenses), 2)

    by_category = defaultdict(float)
    by_month = defaultdict(float)
    for e in expenses:
        by_category[e.category] += e.amount
        by_month[e.date.month] += e.amount

    projects = []
    for p in Project.query.filter(Project.budget > 0).order_by(Project.budget.desc()):
        projects.append(
            {"id": p.id, "title": p.title, "acronym": p.acronym, "budget": p.budget, "spent": p.spent, "status": p.status}
        )

    years = sorted({f.year for f in Funding.query.all()} | {year}, reverse=True)
    return jsonify(
        {
            "year": year,
            "years": years,
            "income": income,
            "spent": spent,
            "balance": round(income - spent, 2),
            "by_category": [{"category": k, "amount": round(v, 2)} for k, v in sorted(by_category.items(), key=lambda kv: -kv[1])],
            "by_month": [{"month": m, "amount": round(by_month.get(m, 0), 2)} for m in range(1, 13)],
            "fundings": [f.to_dict() for f in fundings],
            "projects": projects,
        }
    )


@bp.get("/expenses")
@login_required
def list_expenses():
    me = current_user()
    query = Expense.query
    if project_id := request.args.get("project_id", type=int):
        project = get_or_404(Project, project_id, "Projet introuvable.")
        if not can_edit_project(me, project):
            forbid()
        query = query.filter_by(project_id=project_id)
    elif me.role not in MANAGEMENT:
        forbid()
    else:
        query = query.filter(db.extract("year", Expense.date) == _year())
    return jsonify({"data": [e.to_dict() for e in query.order_by(Expense.date.desc())]})


@bp.post("/expenses")
@login_required
def create_expense():
    me = current_user()
    data = get_json()
    require_fields(data, "label", "amount", "date")
    project = None
    if data.get("project_id"):
        project = get_or_404(Project, int(data["project_id"]), "Projet introuvable.")
        if not can_edit_project(me, project):
            forbid()
    elif me.role not in MANAGEMENT:
        forbid()
    try:
        amount = float(data["amount"])
    except (TypeError, ValueError):
        raise ApiError("Montant invalide.", 422, {"amount": "Montant attendu."})
    if amount <= 0:
        raise ApiError("Montant invalide.", 422, {"amount": "Doit être positif."})
    expense = Expense(
        label=data["label"].strip(),
        category=choice(data.get("category", "autre"), Expense.CATEGORIES, "category"),
        amount=amount,
        date=parse_date(data["date"]),
        project=project,
        created_by=me,
    )
    db.session.add(expense)
    db.session.commit()
    return jsonify(expense.to_dict()), 201


@bp.delete("/expenses/<int:expense_id>")
@login_required
def delete_expense(expense_id):
    me = current_user()
    expense = get_or_404(Expense, expense_id, "Dépense introuvable.")
    if not (me.role in MANAGEMENT or (expense.project and can_edit_project(me, expense.project))):
        forbid()
    db.session.delete(expense)
    db.session.commit()
    return "", 204


@bp.post("/fundings")
@roles_required(*MANAGEMENT)
def create_funding():
    data = get_json()
    require_fields(data, "source", "amount", "year")
    try:
        amount = float(data["amount"])
        year = int(data["year"])
    except (TypeError, ValueError):
        raise ApiError("Montant ou année invalide.", 422)
    funding = Funding(
        source=data["source"].strip(),
        kind=(data.get("kind") or "dotation").strip(),
        amount=amount,
        year=year,
        received_on=parse_date(data.get("received_on"), "received_on"),
        notes=(data.get("notes") or "").strip(),
    )
    db.session.add(funding)
    db.session.commit()
    return jsonify(funding.to_dict()), 201


@bp.delete("/fundings/<int:funding_id>")
@roles_required(*MANAGEMENT)
def delete_funding(funding_id):
    db.session.delete(get_or_404(Funding, funding_id, "Financement introuvable."))
    db.session.commit()
    return "", 204
