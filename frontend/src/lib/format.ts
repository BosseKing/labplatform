import type { EventType, ProjectStatus, PubStatus, PubType, ReservationStatus, Role } from "./types";

export const ROLE_LABELS: Record<Role, string> = {
  admin: "Administrateur",
  labhead: "Direction",
  researcher: "Chercheur",
  teacher: "Enseignant",
  secretary: "Secrétariat",
  student: "Étudiant",
};

export const PROJECT_STATUS: Record<ProjectStatus, string> = {
  planned: "Planifié",
  active: "En cours",
  completed: "Terminé",
  suspended: "Suspendu",
};

export const PUB_STATUS: Record<PubStatus, string> = {
  draft: "Brouillon",
  submitted: "Soumis",
  under_review: "En évaluation",
  accepted: "Accepté",
  published: "Publié",
};

export const PUB_TYPE: Record<PubType, string> = {
  journal: "Revue",
  conference: "Conférence",
  chapter: "Chapitre",
  thesis: "Thèse",
  preprint: "Prépublication",
};

export const EVENT_TYPE: Record<EventType, string> = {
  seminar: "Séminaire",
  defense: "Soutenance",
  conference: "Conférence",
  workshop: "Atelier",
  meeting: "Réunion",
  other: "Autre",
};

export const RESERVATION_STATUS: Record<ReservationStatus, string> = {
  pending: "En attente",
  approved: "Validée",
  rejected: "Refusée",
  cancelled: "Annulée",
};

export const ROOM_KIND: Record<string, string> = {
  meeting: "Salle de réunion",
  lab: "Plateforme",
  classroom: "Salle de cours",
  equipment: "Équipement",
};

export const DOC_CATEGORY: Record<string, string> = {
  administratif: "Administratif",
  rapport: "Rapport",
  contrat: "Contrat",
  proces_verbal: "Procès-verbal",
  modele: "Modèle",
  autre: "Autre",
};

export const RESOURCE_KIND: Record<string, string> = {
  dataset: "Jeu de données",
  software: "Logiciel",
  book: "Ouvrage",
  tutorial: "Guide",
  service: "Service",
  other: "Autre",
};

export const EXPENSE_CATEGORY: Record<string, string> = {
  equipement: "Équipement",
  mission: "Missions",
  consommables: "Consommables",
  logiciels: "Logiciels",
  publication: "Publication",
  autre: "Autre",
};

const dateFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short" });
const timeFmt = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" });
const monthFmt = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

export const fmtDate = (v?: string | null) => (v ? dateFmt.format(new Date(v)) : "—");
export const fmtDay = (v: string) => dayFmt.format(new Date(v));
export const fmtTime = (v: string) => timeFmt.format(new Date(v));
export const fmtMonth = (v: string) => monthFmt.format(new Date(v));
export const fmtRange = (a: string, b: string) => `${fmtDay(a)}, ${fmtTime(a)} – ${fmtTime(b)}`;

export function fmtMoney(value: number, currency = "DT") {
  return `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} ${currency}`;
}

export function fmtSize(bytes: number) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} Ko`;
  return `${(bytes / 1024 / 1024).toFixed(1)} Mo`;
}

export function initials(first?: string, last?: string) {
  return `${(first ?? "")[0] ?? ""}${(last ?? "")[0] ?? ""}`.toUpperCase();
}

export function relativeDays(v: string) {
  const days = Math.round((new Date(v).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (days === 0) return "aujourd'hui";
  if (days === 1) return "demain";
  if (days === -1) return "hier";
  return days > 0 ? `dans ${days} jours` : `il y a ${-days} jours`;
}

/** Valeur pour un champ <input type="datetime-local">. */
export function toLocalInput(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
