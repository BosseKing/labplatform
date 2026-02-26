// ─────────────────────────────────────────────
// DOMAIN TYPES
// ─────────────────────────────────────────────

export type RoleKey =
  | "admin"
  | "student"
  | "teacher"
  | "secretary"
  | "researcher"
  | "labhead";

export interface Role {
  label: string;
  g1: string;
  g2: string;
  init: string;
}

export interface User {
  id: number;
  email: string;
  name: string;
  role: RoleKey;
  dept: string;
  /** Only present in mock data — never returned by real API */
  password?: string;
}

export interface Project {
  id?: number;
  name: string;
  status: "En cours" | "Terminé" | "Planifié" | "Suspendu";
  progress: number;
  team: string;
  date: string;
}

export interface Publication {
  id?: number;
  title: string;
  authors: string;
  venue: string;
  year: number;
  status: "Publié" | "Soumis" | "En révision";
}

export interface Member {
  id?: number;
  name: string;
  role: string;
  team: string;
  isOnline?: boolean;
}

export interface StatItem {
  l: string;  // label
  v: string;  // value
  t: string;  // trend (e.g. "+12", "-3", "")
  i: string;  // icon key
}

export interface NavItem {
  id: string;
  label: string;
  icon: string;
}

export interface PageMeta {
  title: string;
  icon: string;
  desc: string;
}

// ─────────────────────────────────────────────
// API TYPES
// ─────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
  status: "success" | "error";
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: User;
  access_token: string;
  refresh_token: string;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
}

// ─────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────

export interface ThemeColors {
  sb: string;
  sbB: string;
  sbHov: string;
  sbAct: string;
  main: string;
  head: string;
  headB: string;
  card: string;
  cardB: string;
  text: string;
  muted: string;
  accent: string;
  accentL: string;
}
