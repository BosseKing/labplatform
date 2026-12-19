# LabPlatform : notes de développement

## Lancer le projet

Deux terminaux.

```bash
# 1. API Flask (port 5000)
cd backend
python -m venv .venv && source .venv/bin/activate   # Windows : .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
flask --app wsgi.py seed          # crée la base et le laboratoire de démonstration
python wsgi.py

# 2. Interface (port 3000, redirige /api vers le port 5000)
cd frontend
npm install
npm run dev
```

Tous les comptes de démonstration ont le mot de passe `demo1234`. La page de connexion propose un bouton par rôle.

`flask --app wsgi.py seed --reset` vide la base et la recrée.

## Structure

```
backend/
  app/
    __init__.py       fabrique de l'application, erreurs JSON, JWT
    models.py         modèles SQLAlchemy
    utils.py          contrôle des rôles, validation, pagination
    seed.py           laboratoire de démonstration (fictif)
    api/              une route par domaine : auth, users, teams, projects,
                      publications, events, rooms, courses, documents,
                      resources, budget, dashboard
  tests/              tests pytest de l'API
frontend/
  src/
    pages/            une page par écran
    components/       mise en page, éléments d'interface, graphiques, formulaires
    lib/              client HTTP, session, formats, requêtes partagées
```

## Rôles

| Rôle | Peut notamment |
| --- | --- |
| Administrateur | Tout, dont les comptes administrateurs et la suppression de membres |
| Direction | Projets, équipes, budget, rapports, paramètres, annonces |
| Chercheur | Créer et mener ses projets, déclarer ses publications, organiser des événements |
| Enseignant | Gérer ses cours, déclarer ses publications |
| Secrétariat | Comptes, salles, validation des réservations, documents, annonces |
| Étudiant | Consulter, réserver (soumis à validation), déclarer ses publications |

Les droits sont vérifiés côté API (`roles_required`, `can_edit`) ; l'interface masque seulement ce qui ne serait pas autorisé.

## Authentification

Jeton d'accès JWT (30 min) et jeton de rafraîchissement (14 jours). Le client renouvelle le jeton d'accès automatiquement. La déconnexion met le jeton sur liste noire.

## API

Toutes les routes sont sous `/api`. Les listes longues sont paginées (`page`, `per_page`) et filtrables (`q`, `status`, `type`…). Les erreurs renvoient `{ "message": "…", "errors": { champ: "…" } }`.

Exemples : `POST /api/auth/login`, `GET /api/dashboard`, `GET /api/projects?mine=true`, `POST /api/reservations` (409 si le créneau est pris), `GET /api/budget/summary?year=2026`, `GET /api/reports`.

## Tests

```bash
cd backend && python -m pytest -q
```

36 tests couvrent l'authentification, les droits de chaque rôle, les conflits de réservation, les fichiers, le budget et les rapports.

## Production

Définir `SECRET_KEY`, `JWT_SECRET_KEY`, `DATABASE_URL` (PostgreSQL) et `CORS_ORIGINS`, puis lancer `gunicorn wsgi:app`. Construire l'interface avec `npm run build` et définir `VITE_API_URL` si l'API est sur un autre domaine.
