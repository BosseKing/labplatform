/**
 * Mock data — used ONLY during development / before backend is connected.
 * Replace all calls in services/ with real API calls once Flask is ready.
 */

import type { User, Project, Publication, Member, StatItem, RoleKey } from "@/types";

export const MOCK_USERS: User[] = [
  { id: 1, email: "admin@labo.dz",     password: "admin123", role: "admin",      name: "Dr. Karim Benzara",   dept: "Administration" },
  { id: 2, email: "etudiant@labo.dz",  password: "etud123",  role: "student",    name: "Amira Boukhalfa",     dept: "Master 2 IA" },
  { id: 3, email: "prof@labo.dz",      password: "prof123",  role: "teacher",    name: "Pr. Sadia Meziani",   dept: "Département Informatique" },
  { id: 4, email: "sec@labo.dz",       password: "sec123",   role: "secretary",  name: "Fatima Chelli",       dept: "Secrétariat" },
  { id: 5, email: "chercheur@labo.dz", password: "rech123",  role: "researcher", name: "Dr. Yacine Ourabah",  dept: "Équipe RL" },
  { id: 6, email: "chef@labo.dz",      password: "chef123",  role: "labhead",    name: "Pr. Nadir Ait Ahmed", dept: "Direction du Labo" },
];

export const MOCK_PROJECTS: Project[] = [
  { id: 1, name: "Deep Learning pour NLP",         status: "En cours", progress: 72,  team: "Équipe IA",       date: "Mar 2025" },
  { id: 2, name: "Sécurité IoT - Edge Computing",  status: "En cours", progress: 45,  team: "Équipe Sécurité", date: "Fév 2025" },
  { id: 3, name: "Optimisation Multi-Objectifs",   status: "Terminé",  progress: 100, team: "Équipe Algo",     date: "Jan 2025" },
  { id: 4, name: "Vision par Ordinateur Médicale", status: "Planifié", progress: 10,  team: "Équipe IA",       date: "Avr 2025" },
];

export const MOCK_PUBLICATIONS: Publication[] = [
  { id: 1, title: "Transformer-based Sentiment Analysis for Arabic Text",    authors: "Ourabah, Y. et al.",  venue: "IEEE Access",           year: 2024, status: "Publié" },
  { id: 2, title: "Federated Learning in Resource-Constrained Environments", authors: "Meziani, S. et al.", venue: "JNCA",                  year: 2024, status: "Publié" },
  { id: 3, title: "Quantum-Inspired Optimization Algorithms",                authors: "Benzara, K. et al.", venue: "Applied Soft Computing", year: 2025, status: "Soumis" },
];

export const MOCK_MEMBERS: Member[] = [
  { id: 1, name: "Dr. Yacine Ourabah", role: "Chercheur",            team: "Équipe IA",       isOnline: true  },
  { id: 2, name: "Pr. Sadia Meziani",  role: "Enseignant-Chercheur", team: "Équipe Réseau",   isOnline: true  },
  { id: 3, name: "Amira Boukhalfa",    role: "Doctorante",           team: "Équipe IA",       isOnline: false },
  { id: 4, name: "Fatima Chelli",      role: "Secrétaire",           team: "Administration",  isOnline: true  },
  { id: 5, name: "Youssef Tadj",       role: "Étudiant Master",      team: "Équipe Sécurité", isOnline: false },
];

export const MOCK_STATS: Record<RoleKey, StatItem[]> = {
  admin:      [
    { l: "Utilisateurs",     v: "124", t: "+12", i: "users"        },
    { l: "Projets Actifs",   v: "38",  t: "+4",  i: "projects"     },
    { l: "Publications",     v: "217", t: "+23", i: "publications"  },
    { l: "Salles Dispo",     v: "6/8", t: "",    i: "rooms"         },
  ],
  student:    [
    { l: "Mes Projets",      v: "3",   t: "",    i: "projects"      },
    { l: "Publications",     v: "2",   t: "+1",  i: "publications"  },
    { l: "Cours Suivis",     v: "5",   t: "",    i: "courses"       },
    { l: "Tâches",           v: "7",   t: "-2",  i: "reports"       },
  ],
  teacher:    [
    { l: "Étudiants",        v: "42",  t: "+3",  i: "users"         },
    { l: "Projets Encadrés", v: "8",   t: "+1",  i: "projects"      },
    { l: "Publications",     v: "31",  t: "+5",  i: "publications"  },
    { l: "Cours",            v: "4",   t: "",    i: "courses"       },
  ],
  secretary:  [
    { l: "Membres Actifs",   v: "89",  t: "+5",  i: "users"         },
    { l: "Réservations",     v: "12",  t: "",    i: "rooms"         },
    { l: "Documents",        v: "34",  t: "+8",  i: "documents"     },
    { l: "Événements",       v: "6",   t: "+2",  i: "events"        },
  ],
  researcher: [
    { l: "Projets Actifs",   v: "5",   t: "+1",  i: "projects"      },
    { l: "Publications",     v: "18",  t: "+3",  i: "publications"  },
    { l: "Équipe",           v: "7",   t: "",    i: "team"          },
    { l: "Citations",        v: "143", t: "+21", i: "reports"       },
  ],
  labhead:    [
    { l: "Total Membres",    v: "124", t: "+12", i: "users"         },
    { l: "Projets en cours", v: "38",  t: "+4",  i: "projects"      },
    { l: "Budget Consommé",  v: "67%", t: "",    i: "budget"        },
    { l: "Publications/An",  v: "54",  t: "+12", i: "publications"  },
  ],
};
