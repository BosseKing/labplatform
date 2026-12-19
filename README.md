# LabPlatform

Plateforme de gestion d'un laboratoire de recherche : membres, projets, publications, salles, enseignement et budget.

Démo en ligne : [labplatform-nomao.vercel.app](https://labplatform-nomao.vercel.app). Un bouton par rôle sur la page de connexion.

Projet personnel, conçu et développé seul. Le laboratoire présenté, « Laboratoire Orion », est fictif, tout comme ses membres et ses publications.

![Tableau de bord de la direction](docs/screenshots/tableau-de-bord.png)

## Le problème

Un laboratoire de recherche se gère souvent avec des tableurs, des e-mails et des dossiers partagés. Personne n'a une vue d'ensemble : qui travaille sur quel projet, où en sont les jalons, quelle salle est libre, combien reste-t-il du budget, quelles publications sont parues cette année.

## La solution

- Un tableau de bord différent pour chaque rôle : direction, chercheur, enseignant, doctorant, secrétariat, administration.
- Les projets avec leurs membres, leurs jalons, leurs dépenses et leurs publications.
- Un planning des salles et du serveur de calcul, avec détection des conflits et validation par le secrétariat.
- Le budget de l'année : recettes, dépenses par mois, par catégorie et par projet.
- Un rapport d'activité prêt à imprimer, calculé à partir des données.

## Aperçu

| Planning des salles | Page d'un projet |
| --- | --- |
| ![Planning](docs/screenshots/planning-salles.png) | ![Projet](docs/screenshots/projet.png) |

![Connexion](docs/screenshots/connexion.png)

## Technologies

- Backend : Python, Flask, SQLAlchemy, JWT
- Base de données : SQLite par défaut, PostgreSQL possible
- Frontend : React, TypeScript, Vite, TanStack Query
- Interface : Tailwind CSS, Radix UI

La partie technique (installation, rôles, API, tests) est décrite dans [docs/DEVELOPPEMENT.md](docs/DEVELOPPEMENT.md).

## Auteur

Hamissou Nomao Anas · [nomaoanas@gmail.com](mailto:nomaoanas@gmail.com) · [LinkedIn](https://linkedin.com/in/hamissou-anas) · [GitHub](https://github.com/NomaoAnas)
