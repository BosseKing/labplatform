"""Données de démonstration : un laboratoire fictif.

Toutes les personnes, équipes, publications et revues ci-dessous sont inventées.
Les adresses utilisent le domaine réservé « .example ».
"""

import os
import uuid
from datetime import date, datetime, time, timedelta

import click
from flask import current_app

from .extensions import db
from .models import (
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
    Resource,
    Room,
    Team,
    User,
)

DEMO_PASSWORD = "demo1234"
DOMAIN = "orion-lab.example"


def register_cli(app):
    @app.cli.command("seed")
    @click.option("--reset", is_flag=True, help="Vider la base avant de la remplir.")
    def seed_command(reset):
        """Remplit la base avec le laboratoire de démonstration."""
        if reset:
            db.drop_all()
            db.create_all()
        elif User.query.first():
            click.echo("La base contient déjà des données. Utilisez --reset pour repartir de zéro.")
            return
        seed()
        click.echo(f"Base remplie. Mot de passe de tous les comptes : {DEMO_PASSWORD}")


def _pdf(title, lines):
    """Écrit un petit PDF d'une page (texte seul) dans le dossier des fichiers et renvoie (nom, taille)."""

    def esc(t):
        return t.encode("latin-1", "replace").decode("latin-1").replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")

    rows = [f"BT /F1 20 Tf 72 760 Td ({esc(title)}) Tj ET"]
    y = 720
    for line in lines:
        rows.append(f"BT /F1 11 Tf 72 {y} Td ({esc(line)}) Tj ET")
        y -= 18
    stream = "\n".join(rows).encode("latin-1")
    objs = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
        b"<< /Length " + str(len(stream)).encode() + b" >>\nstream\n" + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ]
    out, offsets = bytearray(b"%PDF-1.4\n"), []
    for i, o in enumerate(objs, 1):
        offsets.append(len(out))
        out += f"{i} 0 obj\n".encode() + o + b"\nendobj\n"
    xref = len(out)
    out += f"xref\n0 {len(objs) + 1}\n0000000000 65535 f \n".encode()
    out += b"".join(f"{o:010d} 00000 n \n".encode() for o in offsets)
    out += f"trailer << /Size {len(objs) + 1} /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF\n".encode()
    folder = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(folder, exist_ok=True)
    name = f"{uuid.uuid4().hex}.pdf"
    with open(os.path.join(folder, name), "wb") as fh:
        fh.write(out)
    return name, len(out)


def _at(day_offset, hour, minute=0):
    return datetime.combine(date.today() + timedelta(days=day_offset), time(hour, minute))


def _d(day_offset):
    return date.today() + timedelta(days=day_offset)


def seed():
    today = date.today()
    year = today.year

    # ─── Équipes ────────────────────────────────────────────────────────
    teams = {
        "RA": Team(
            name="Raisonnement automatique",
            acronym="RA",
            description="Logique, satisfiabilité, planification et vérification de systèmes.",
            themes="SAT, Planification, Logiques non classiques, Vérification",
        ),
        "AAP": Team(
            name="Apprentissage automatique et données",
            acronym="AAD",
            description="Apprentissage profond, apprentissage frugal et explicabilité des modèles.",
            themes="Apprentissage profond, Explicabilité, Données peu dotées",
        ),
        "TAL": Team(
            name="Traitement automatique des langues",
            acronym="TAL",
            description="Modèles de langue pour les langues peu dotées, extraction d'information, traduction.",
            themes="Langues peu dotées, Classification de textes, Traduction",
        ),
        "SIC": Team(
            name="Systèmes intelligents et connectés",
            acronym="SIC",
            description="Agents autonomes, systèmes multi-agents et intelligence embarquée pour l'internet des objets.",
            themes="Systèmes multi-agents, IoT, Agents autonomes",
        ),
    }
    db.session.add_all(teams.values())
    db.session.flush()

    # ─── Membres ────────────────────────────────────────────────────────
    people = [
        # clé, prénom, nom, rôle, titre, poste, équipe, intérêts
        ("admin", "Samir", "Ouali", "admin", "", "Administrateur de la plateforme", None, ""),
        ("head", "Leïla", "Mansouri", "labhead", "Pr.", "Directrice du laboratoire", "RA", "Logique, Raisonnement sous incertitude"),
        ("sec", "Nadia", "Belkacem", "secretary", "", "Secrétaire de direction", None, ""),
        ("r1", "Karim", "Haddad", "researcher", "Dr.", "Maître de conférences", "RA", "SAT, Planification"),
        ("r2", "Aïcha", "Diallo", "researcher", "Dr.", "Chargée de recherche", "TAL", "Langues peu dotées, Modèles de langue"),
        ("r3", "Julien", "Moreau", "researcher", "Dr.", "Maître de conférences", "AAP", "Explicabilité, Apprentissage frugal"),
        ("r4", "Ines", "Trabelsi", "researcher", "Pr.", "Professeure", "SIC", "Systèmes multi-agents, IoT"),
        ("r5", "Moussa", "Abdou", "researcher", "Dr.", "Chercheur postdoctoral", "TAL", "Extraction d'information"),
        ("t1", "Hédi", "Gharbi", "teacher", "Dr.", "Maître-assistant", "AAP", "Vision par ordinateur"),
        ("t2", "Claire", "Fontaine", "teacher", "Dr.", "Maîtresse de conférences", "RA", "Vérification formelle"),
        ("t3", "Youssef", "Ben Amor", "teacher", "", "Enseignant vacataire", "SIC", "Systèmes embarqués"),
        ("s1", "Amina", "Kaboré", "student", "", "Doctorante (2e année)", "TAL", "Classification de textes"),
        ("s2", "Rami", "Saidi", "student", "", "Doctorant (3e année)", "RA", "Solveurs SAT"),
        ("s3", "Sarra", "Jlassi", "student", "", "Doctorante (1re année)", "AAP", "Explicabilité"),
        ("s4", "Ibrahim", "Moussa", "student", "", "Étudiant en mastère de recherche", "SIC", "Agents autonomes"),
        ("s5", "Lina", "Chérif", "student", "", "Étudiante en mastère de recherche", "TAL", "Traduction automatique"),
        ("s6", "Omar", "Benali", "student", "", "Étudiant en mastère de recherche", "RA", "Planification"),
        ("s7", "Fatou", "Ndiaye", "student", "", "Doctorante (2e année)", "AAP", "Apprentissage frugal"),
        ("s8", "Mehdi", "Zouari", "student", "", "Étudiant en mastère de recherche", "AAP", "Vision par ordinateur"),
    ]
    users = {}
    for key, first, last, role, title, position, team, interests in people:
        email_local = f"{first}.{last}".lower()
        for a, b in (("ï", "i"), ("é", "e"), ("è", "e"), (" ", "-"), ("'", "")):
            email_local = email_local.replace(a, b)
        u = User(
            email=f"{email_local}@{DOMAIN}",
            first_name=first,
            last_name=last,
            role=role,
            title=title,
            position=position,
            team=teams[team] if team else None,
            research_interests=interests,
            office=f"C{200 + len(users) * 3}" if role != "admin" else "",
            joined_at=_d(-((len(users) * 97) % 1800) - 30),
        )
        u.set_password(DEMO_PASSWORD)
        users[key] = u
    # Un compte inactif pour montrer la gestion des accès
    old = User(
        email=f"thomas.girard@{DOMAIN}",
        first_name="Thomas",
        last_name="Girard",
        role="student",
        position="Ancien doctorant",
        is_active=False,
        team=teams["RA"],
        joined_at=_d(-1600),
    )
    old.set_password(DEMO_PASSWORD)
    users["old"] = old
    db.session.add_all(users.values())
    db.session.flush()

    users["head"].bio = (
        "Directrice du laboratoire. Ses travaux portent sur le raisonnement sous incertitude "
        "et les logiques pour la représentation des connaissances."
    )
    teams["RA"].lead = users["r1"]
    teams["AAP"].lead = users["r3"]
    teams["TAL"].lead = users["r2"]
    teams["SIC"].lead = users["r4"]

    # ─── Salles ─────────────────────────────────────────────────────────
    rooms = {
        "conf": Room(name="Salle de conférences", kind="meeting", capacity=60, location="Bâtiment C, rez-de-chaussée",
                     equipment="Vidéoprojecteur, Visioconférence, Micro"),
        "reu": Room(name="Salle de réunion C210", kind="meeting", capacity=14, location="Bâtiment C, 2e étage",
                    equipment="Écran, Tableau blanc"),
        "tp": Room(name="Salle de TP C105", kind="classroom", capacity=30, location="Bâtiment C, 1er étage",
                   equipment="30 postes, Vidéoprojecteur"),
        "gpu": Room(name="Serveur de calcul GPU", kind="equipment", capacity=4, location="Salle machines",
                    equipment="4 GPU, 512 Go de RAM"),
        "lab": Room(name="Plateforme IoT", kind="lab", capacity=8, location="Bâtiment C, 1er étage",
                    equipment="Capteurs, Cartes embarquées, Banc de test"),
    }
    db.session.add_all(rooms.values())
    db.session.flush()

    # ─── Projets ────────────────────────────────────────────────────────
    project_data = [
        ("HAKORI", "Classification de textes pour les langues peu dotées", "TAL", "r2", "active", 64, -420, 300,
         "Fonds national de la recherche (fictif)", 85000, ["r5", "s1", "s5"],
         "Comparer des méthodes classiques et des modèles multilingues pour classer des textes dans des langues "
         "disposant de peu de données annotées.", "Langues peu dotées, Classification, Modèles multilingues"),
        ("SATURNE", "Solveurs SAT parallèles pour la planification", "RA", "r1", "active", 48, -300, 430,
         "Convention avec un partenaire industriel (fictif)", 62000, ["t2", "s2", "s6"],
         "Concevoir des stratégies de parallélisation pour résoudre de grands problèmes de planification "
         "encodés en logique propositionnelle.", "SAT, Planification, Parallélisme"),
        ("LUMEN", "Explicabilité des modèles de vision", "AAP", "r3", "active", 35, -200, 530,
         "Dotation du laboratoire", 40000, ["t1", "s3", "s8"],
         "Produire des explications fidèles et compréhensibles pour des classifieurs d'images utilisés "
         "dans des contextes sensibles.", "Explicabilité, Vision, Évaluation"),
        ("ESSAIM", "Coordination d'agents autonomes sur l'internet des objets", "SIC", "r4", "active", 72, -500, 160,
         "Programme régional (fictif)", 120000, ["t3", "s4"],
         "Faire coopérer des agents logiciels embarqués sur des capteurs pour économiser l'énergie "
         "sans perdre en qualité de service.", "Multi-agents, IoT, Énergie"),
        ("FRUGAL", "Apprentissage frugal sur données tabulaires", "AAP", "r3", "planned", 5, 60, 790,
         "Appel à projets interne (fictif)", 25000, ["s7"],
         "Étudier comment réduire le coût d'entraînement sans perte de précision sur des jeux de données tabulaires.",
         "Apprentissage frugal, Données tabulaires"),
        ("VERITAS", "Vérification de protocoles par model checking", "RA", "t2", "completed", 100, -1100, -60,
         "Dotation du laboratoire", 30000, ["r1"],
         "Vérifier formellement des protocoles de communication avec des outils de model checking.",
         "Model checking, Protocoles"),
        ("LEXIQUE", "Ressources lexicales ouvertes", "TAL", "r5", "suspended", 30, -350, 200,
         "Sans financement", 0, ["s5"],
         "Construire et publier des lexiques annotés pour des langues peu dotées. Suspendu en attente de financement.",
         "Lexiques, Données ouvertes"),
    ]
    projects = {}
    for acr, title, team, lead, status, progress, start, end, source, budget, members, summary, kw in project_data:
        p = Project(
            acronym=acr, title=title, team=teams[team], lead=users[lead], status=status, progress=progress,
            start_date=_d(start), end_date=_d(end), funding_source=source, budget=budget, summary=summary, keywords=kw,
        )
        p.members = [users[lead]] + [users[m] for m in members]
        projects[acr] = p
    db.session.add_all(projects.values())
    db.session.flush()

    milestones = [
        ("HAKORI", "Corpus annoté et accord inter-annotateurs", -180, True),
        ("HAKORI", "Comparaison des modèles de référence", -40, True),
        ("HAKORI", "Article pour la conférence de mi-parcours", 25, False),
        ("HAKORI", "Rapport final", 290, False),
        ("SATURNE", "Prototype de solveur parallèle", -60, True),
        ("SATURNE", "Campagne d'expériences sur les jeux de référence", 45, False),
        ("SATURNE", "Livraison au partenaire", 400, False),
        ("LUMEN", "État de l'art", -90, True),
        ("LUMEN", "Protocole d'évaluation avec utilisateurs", 30, False),
        ("ESSAIM", "Démonstrateur sur la plateforme IoT", 12, False),
        ("ESSAIM", "Rapport de fin de projet", 150, False),
        ("FRUGAL", "Réunion de lancement", 62, False),
    ]
    for acr, title, due, done in milestones:
        db.session.add(Milestone(project=projects[acr], title=title, due_date=_d(due), done=done))

    # ─── Publications (revues et conférences fictives) ──────────────────
    pubs = [
        ("Méthodes classiques et modèles multilingues pour la classification de textes peu dotés",
         "A. Diallo, A. Kaboré, M. Abdou", "Revue des sciences du langage computationnel (fictive)", "journal",
         "published", year - 1, "HAKORI", ["r2", "s1", "r5"]),
        ("Combien de données faut-il pour battre un modèle multilingue ?",
         "A. Kaboré, A. Diallo", "Actes des Journées de raisonnement et d'apprentissage (JRAA)", "conference",
         "published", year, "HAKORI", ["s1", "r2"]),
        ("Un corpus d'actualités annoté pour trois langues peu dotées",
         "M. Abdou, L. Chérif, A. Diallo", "Atelier sur les ressources linguistiques ouvertes (fictif)", "conference",
         "under_review", year, "HAKORI", ["r5", "s5", "r2"]),
        ("Partage de clauses apprises dans les solveurs SAT parallèles",
         "R. Saidi, K. Haddad, C. Fontaine", "Journal du raisonnement automatique appliqué (fictif)", "journal",
         "published", year - 1, "SATURNE", ["s2", "r1", "t2"]),
        ("Encodages compacts pour la planification classique",
         "O. Benali, K. Haddad", "Actes des Journées de raisonnement et d'apprentissage (JRAA)", "conference",
         "submitted", year, "SATURNE", ["s6", "r1"]),
        ("Vérification de protocoles d'authentification légers",
         "C. Fontaine, K. Haddad", "Revue de méthodes formelles (fictive)", "journal",
         "published", year - 2, "VERITAS", ["t2", "r1"]),
        ("Les explications par saillance sont-elles stables ?",
         "S. Jlassi, J. Moreau, H. Gharbi", "Conférence francophone d'apprentissage (fictive)", "conference",
         "accepted", year, "LUMEN", ["s3", "r3", "t1"]),
        ("Évaluer l'explicabilité avec des utilisateurs : un protocole",
         "J. Moreau, S. Jlassi", "Prépublication", "preprint",
         "published", year, "LUMEN", ["r3", "s3"]),
        ("Coordination économe en énergie pour des réseaux de capteurs",
         "I. Trabelsi, I. Moussa, Y. Ben Amor", "Revue des systèmes intelligents embarqués (fictive)", "journal",
         "published", year - 1, "ESSAIM", ["r4", "s4", "t3"]),
        ("Négociation entre agents pour l'allocation de bande passante",
         "I. Moussa, I. Trabelsi", "Atelier sur les systèmes multi-agents (fictif)", "conference",
         "published", year, "ESSAIM", ["s4", "r4"]),
        ("Raisonner avec des préférences incertaines",
         "L. Mansouri, K. Haddad", "Journal du raisonnement automatique appliqué (fictif)", "journal",
         "published", year - 2, None, ["head", "r1"]),
        ("Logiques de croyance pour agents autonomes",
         "L. Mansouri, I. Trabelsi", "Chapitre d'ouvrage collectif (fictif)", "chapter",
         "published", year - 1, None, ["head", "r4"]),
        ("Réseaux légers pour la reconnaissance d'objets embarquée",
         "M. Zouari, H. Gharbi", "Journée des doctorants et mastérants", "conference",
         "published", year, None, ["s8", "t1"]),
        ("Apprentissage avec peu d'exemples sur données tabulaires : premiers résultats",
         "F. Ndiaye, J. Moreau", "", "preprint", "draft", year, "FRUGAL", ["s7", "r3"]),
        ("Résolution de contraintes temporelles en logique propositionnelle",
         "R. Saidi", "Thèse de doctorat (en préparation)", "thesis", "draft", year + 1, "SATURNE", ["s2"]),
    ]
    for title, authors, venue, ptype, status, pyear, proj, lab_authors in pubs:
        pub = Publication(
            title=title, authors_text=authors, venue=venue, pub_type=ptype, status=status, year=pyear,
            project=projects[proj] if proj else None, created_by=users[lab_authors[0]],
            abstract="Résumé de démonstration : ce travail est fictif et sert uniquement à illustrer la plateforme.",
        )
        pub.lab_authors = [users[k] for k in lab_authors]
        db.session.add(pub)

    # ─── Événements ─────────────────────────────────────────────────────
    events = [
        ("Séminaire : planification et satisfiabilité", "seminar", 2, 14, 16, "conf", "Dr. Karim Haddad", "r1"),
        ("Réunion d'avancement HAKORI", "meeting", 3, 10, 11, "reu", "", "r2"),
        ("Soutenance de thèse de Thomas Girard", "defense", 9, 9, 12, "conf", "Thomas Girard", "head"),
        ("Atelier : écrire un article scientifique", "workshop", 12, 14, 17, "tp", "Pr. Leïla Mansouri", "head"),
        ("Journée des doctorants et mastérants", "conference", 20, 8, 17, "conf", "", "sec"),
        ("Séminaire : explicabilité en vision", "seminar", 27, 14, 16, "conf", "Dr. Julien Moreau", "r3"),
        ("Conseil de laboratoire", "meeting", 6, 10, 12, "reu", "", "head"),
        ("Séminaire : agents et énergie", "seminar", -8, 14, 16, "conf", "Pr. Ines Trabelsi", "r4"),
        ("Réunion d'équipe TAL", "meeting", -3, 10, 11, "reu", "", "r2"),
    ]
    for title, etype, day, h1, h2, room, speaker, org in events:
        db.session.add(
            Event(title=title, event_type=etype, starts_at=_at(day, h1), ends_at=_at(day, h2), room=rooms[room],
                  speaker=speaker, organizer=users[org],
                  description="Ouvert à tous les membres du laboratoire." if etype != "meeting" else "")
        )

    # ─── Réservations ───────────────────────────────────────────────────
    reservations = [
        ("gpu", "s1", "Entraînement des modèles multilingues", 1, 8, 20, "approved", "sec"),
        ("gpu", "s3", "Calcul des cartes de saillance", 2, 8, 18, "pending", None),
        ("reu", "r3", "Réunion LUMEN avec les doctorants", 4, 14, 15, "pending", None),
        ("lab", "s4", "Tests du démonstrateur ESSAIM", 5, 9, 12, "pending", None),
        ("tp", "t1", "TP de vision par ordinateur", 1, 9, 12, "approved", "sec"),
        ("reu", "s2", "Répétition de la présentation", -2, 15, 16, "approved", "sec"),
        ("gpu", "s8", "Entraînement d'un réseau léger", 3, 8, 12, "rejected", "sec"),
    ]
    for room, user, purpose, day, h1, h2, status, by in reservations:
        db.session.add(
            Reservation(room=rooms[room], user=users[user], purpose=purpose, starts_at=_at(day, h1),
                        ends_at=_at(day, h2), status=status, decided_by=users[by] if by else None)
        )

    # ─── Cours ──────────────────────────────────────────────────────────
    courses = [
        ("RAA-101", "Logique et raisonnement automatique", "Mastère de recherche (M1)", "S1", 42, "t2", "tp",
         "Lundi 9h-12h", ["s4", "s5", "s6", "s8"]),
        ("RAA-204", "Apprentissage profond", "Mastère de recherche (M2)", "S1", 42, "t1", "tp",
         "Mardi 14h-17h", ["s4", "s5", "s6", "s8"]),
        ("RAA-210", "Systèmes multi-agents", "Mastère de recherche (M2)", "S2", 28, "t3", "reu",
         "Jeudi 9h-11h", ["s4", "s6"]),
        ("DOC-01", "Méthodologie de la recherche", "Doctorat", "S1", 18, "t2", "reu",
         "Vendredi 10h-12h", ["s1", "s2", "s3", "s7"]),
    ]
    for code, title, level, sem, hours, teacher, room, sched, students in courses:
        c = Course(code=code, title=title, level=level, semester=sem, hours=hours, teacher=users[teacher],
                   room=rooms[room], schedule=sched,
                   description=f"Cours de {title.lower()} pour les étudiants du laboratoire.")
        c.students = [users[s] for s in students]
        db.session.add(c)

    # ─── Documents (sans fichier joint) ─────────────────────────────────
    docs = [
        ("Règlement intérieur du laboratoire", "administratif", False, "sec", -400),
        ("Rapport d'activité de l'année précédente", "rapport", False, "head", -120),
        ("Procès-verbal du dernier conseil de laboratoire", "proces_verbal", True, "sec", -30),
        ("Modèle d'ordre de mission", "modele", False, "sec", -200),
        ("Convention de partenariat SATURNE", "contrat", True, "head", -300),
        ("Charte d'utilisation du serveur GPU", "administratif", False, "admin", -90),
    ]
    for title, cat, restricted, by, day in docs:
        fichier, taille = _pdf(title, [
            "Laboratoire Orion - document de demonstration.",
            "Ce fichier est fictif et sert uniquement a illustrer la plateforme.",
        ])
        db.session.add(Document(title=title, category=cat, is_restricted=restricted, uploaded_by=users[by],
                                created_at=datetime.combine(_d(day), time(10)),
                                filename=fichier, original_name=title.lower().replace(" ", "-") + ".pdf", size=taille,
                                description="Document de démonstration."))

    # ─── Ressources ─────────────────────────────────────────────────────
    res = [
        ("Guide d'accès au serveur GPU", "tutorial", "Réserver un créneau, se connecter, lancer un entraînement.",
         "", "GPU, Calcul", "admin"),
        ("Corpus d'actualités annoté (version interne)", "dataset", "Corpus construit dans le cadre de HAKORI.",
         "", "TAL, Corpus", "r2"),
        ("Bibliothèque de solveurs du laboratoire", "software", "Solveurs SAT et outils de planification développés par l'équipe RA.",
         "", "SAT, Logiciel", "r1"),
        ("Modèle LaTeX pour les thèses", "tutorial", "Modèle conforme aux exigences de l'école doctorale.",
         "", "LaTeX, Thèse", "sec"),
        ("Accès aux bases bibliographiques", "service", "Comment accéder aux revues depuis le réseau de l'université.",
         "", "Bibliographie", "sec"),
        ("Bonnes pratiques de reproductibilité", "tutorial", "Graines aléatoires, versions, journaux d'expériences.",
         "", "Reproductibilité", "r3"),
    ]
    for title, kind, desc, url, tags, by in res:
        db.session.add(Resource(title=title, kind=kind, description=desc, url=url, tags=tags, added_by=users[by]))

    # ─── Budget ─────────────────────────────────────────────────────────
    fundings = [
        ("Dotation annuelle de l'université", "dotation", 150000, year, date(year, 2, 15)),
        ("Fonds national de la recherche : HAKORI", "projet", 42500, year, date(year, 3, 10)),
        ("Programme régional : ESSAIM", "projet", 40000, year, date(year, 4, 2)),
        ("Convention partenaire : SATURNE", "contrat", 31000, year, date(year, 5, 20)),
        ("Dotation annuelle de l'université", "dotation", 140000, year - 1, date(year - 1, 2, 12)),
        ("Fonds national de la recherche : HAKORI", "projet", 42500, year - 1, date(year - 1, 3, 1)),
    ]
    for source, kind, amount, fyear, received in fundings:
        db.session.add(Funding(source=source, kind=kind, amount=amount, year=fyear, received_on=received))

    expenses = [
        ("Carte GPU supplémentaire", "equipement", 18500, 2, 8, "HAKORI"),
        ("Mission : conférence JRAA", "mission", 3200, 4, 22, "HAKORI"),
        ("Annotation du corpus (vacations)", "autre", 9600, 3, 5, "HAKORI"),
        ("Serveur de calcul (contribution)", "equipement", 22000, 2, 28, "SATURNE"),
        ("Mission : visite chez le partenaire", "mission", 1800, 6, 14, "SATURNE"),
        ("Capteurs et cartes embarquées", "equipement", 14300, 3, 18, "ESSAIM"),
        ("Licences logicielles", "logiciels", 2400, 1, 30, None),
        ("Frais de publication en accès ouvert", "publication", 1500, 5, 9, "ESSAIM"),
        ("Consommables de la plateforme IoT", "consommables", 3100, 7, 3, "ESSAIM"),
        ("Écran pour la salle de réunion", "equipement", 2700, 9, 12, None),
        ("Mission : école d'été", "mission", 2900, 7, 15, "LUMEN"),
        ("Fournitures de bureau", "consommables", 950, 10, 7, None),
    ]
    for label, cat, amount, month, day, proj in expenses:
        exp_date = date(year, month, day)
        if exp_date > today:
            exp_date = today - timedelta(days=day)
        db.session.add(Expense(label=label, category=cat, amount=amount, date=exp_date,
                               project=projects[proj] if proj else None, created_by=users["head"]))

    # ─── Annonces ───────────────────────────────────────────────────────
    announcements = [
        ("Journée des doctorants et mastérants",
         "Les résumés sont attendus au secrétariat avant la fin du mois. Chaque doctorant présente ses travaux en 15 minutes.",
         True, "sec", -2),
        ("Maintenance du serveur GPU",
         "Le serveur sera indisponible samedi matin pour une mise à jour des pilotes.", False, "admin", -5),
        ("Bienvenue aux nouveaux membres",
         "Le laboratoire accueille cette année trois étudiants de mastère de recherche.", False, "head", -20),
    ]
    for title, body, pinned, by, day in announcements:
        db.session.add(Announcement(title=title, body=body, pinned=pinned, author=users[by],
                                    created_at=datetime.combine(_d(day), time(9))))

    db.session.commit()
    return users
