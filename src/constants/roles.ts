import type { RoleKey, Role } from "@/types";

export const ROLES: Record<RoleKey, Role> = {
  admin:      { label: "Administrateur",    g1: "#e11d48", g2: "#be123c", init: "AD" },
  student:    { label: "Étudiant",          g1: "#0284c7", g2: "#0369a1", init: "ET" },
  teacher:    { label: "Enseignant",        g1: "#7c3aed", g2: "#6d28d9", init: "EN" },
  secretary:  { label: "Secrétaire",        g1: "#0891b2", g2: "#0e7490", init: "SE" },
  researcher: { label: "Chercheur",         g1: "#059669", g2: "#047857", init: "CH" },
  labhead:    { label: "Responsable Labo",  g1: "#d97706", g2: "#b45309", init: "RL" },
};
