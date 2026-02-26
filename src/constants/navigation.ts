import type { RoleKey, NavItem, PageMeta } from "@/types";

export const NAV: Record<RoleKey, NavItem[]> = {
  admin: [
    { id: "dashboard",    label: "Tableau de bord",      icon: "dashboard"    },
    { id: "users",        label: "Gestion Utilisateurs", icon: "users"        },
    { id: "rooms",        label: "Salles & Ressources",  icon: "rooms"        },
    { id: "schedule",     label: "Planification",        icon: "schedule"     },
    { id: "reports",      label: "Rapports",             icon: "reports"      },
    { id: "settings",     label: "Paramètres",           icon: "settings"     },
  ],
  student: [
    { id: "dashboard",    label: "Mon Espace",           icon: "dashboard"    },
    { id: "projects",     label: "Mes Projets",          icon: "projects"     },
    { id: "schedule",     label: "Emploi du Temps",      icon: "schedule"     },
    { id: "publications", label: "Publications",         icon: "publications" },
    { id: "resources",    label: "Ressources",           icon: "resources"    },
  ],
  teacher: [
    { id: "dashboard",    label: "Tableau de bord",      icon: "dashboard"    },
    { id: "courses",      label: "Mes Cours",            icon: "courses"      },
    { id: "users",        label: "Mes Étudiants",        icon: "users"        },
    { id: "projects",     label: "Projets Encadrés",     icon: "projects"     },
    { id: "publications", label: "Publications",         icon: "publications" },
    { id: "schedule",     label: "Emploi du Temps",      icon: "schedule"     },
  ],
  secretary: [
    { id: "dashboard",    label: "Tableau de bord",      icon: "dashboard"    },
    { id: "users",        label: "Membres du Labo",      icon: "users"        },
    { id: "schedule",     label: "Planning",             icon: "schedule"     },
    { id: "documents",    label: "Documents",            icon: "documents"    },
    { id: "rooms",        label: "Réservations",         icon: "rooms"        },
  ],
  researcher: [
    { id: "dashboard",    label: "Tableau de bord",      icon: "dashboard"    },
    { id: "projects",     label: "Mes Projets",          icon: "projects"     },
    { id: "publications", label: "Publications",         icon: "publications" },
    { id: "team",         label: "Mon Équipe",           icon: "team"         },
    { id: "resources",    label: "Ressources",           icon: "resources"    },
    { id: "events",       label: "Événements",           icon: "events"       },
  ],
  labhead: [
    { id: "dashboard",    label: "Direction",            icon: "dashboard"    },
    { id: "projects",     label: "Tous les Projets",     icon: "projects"     },
    { id: "publications", label: "Publications",         icon: "publications" },
    { id: "team",         label: "Équipes",              icon: "team"         },
    { id: "budget",       label: "Budget & Financement", icon: "budget"       },
    { id: "reports",      label: "Rapports",             icon: "reports"      },
    { id: "events",       label: "Événements",           icon: "events"       },
    { id: "settings",     label: "Paramètres Labo",      icon: "settings"     },
  ],
};

export const PAGE_META: Record<string, PageMeta> = {
  users:        { title: "Gestion Utilisateurs",        icon: "users",        desc: "Gérez les comptes et les accès de tous les membres du laboratoire." },
  rooms:        { title: "Salles & Ressources",          icon: "rooms",        desc: "Réservation et gestion des salles et équipements." },
  schedule:     { title: "Planification",                icon: "schedule",     desc: "Calendrier des activités, séminaires et événements." },
  reports:      { title: "Rapports",                     icon: "reports",      desc: "Rapports d'activité et indicateurs de performance." },
  settings:     { title: "Paramètres",                   icon: "settings",     desc: "Configuration de la plateforme et préférences." },
  projects:     { title: "Projets de Recherche",         icon: "projects",     desc: "Gestion des projets de recherche en cours et planifiés." },
  publications: { title: "Publications Scientifiques",   icon: "publications", desc: "Gestion et suivi des publications et articles de recherche." },
  resources:    { title: "Ressources",                   icon: "resources",    desc: "Bibliothèque numérique et ressources partagées." },
  courses:      { title: "Mes Cours",                    icon: "courses",      desc: "Gestion de vos cours et matières enseignées." },
  team:         { title: "Équipes de Recherche",         icon: "team",         desc: "Organisation et gestion des équipes de recherche." },
  events:       { title: "Événements",                   icon: "events",       desc: "Séminaires, conférences et événements du laboratoire." },
  budget:       { title: "Budget & Financement",         icon: "budget",       desc: "Suivi du budget et sources de financement des projets." },
  documents:    { title: "Documents Administratifs",     icon: "documents",    desc: "Gestion des documents officiels et administratifs." },
};
