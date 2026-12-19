export type Role = "admin" | "labhead" | "researcher" | "teacher" | "secretary" | "student";

export interface UserBrief {
  id: number;
  name: string;
  first_name: string;
  last_name: string;
  role: Role;
  position: string;
}

export interface User extends UserBrief {
  email: string;
  title: string;
  phone: string;
  office: string;
  bio: string;
  research_interests: string[];
  is_active: boolean;
  team: { id: number; name: string; acronym: string } | null;
  joined_at: string | null;
  last_login: string | null;
}

export interface Team {
  id: number;
  name: string;
  acronym: string;
  description: string;
  themes: string[];
  lead: UserBrief | null;
  member_count: number;
  project_count: number;
  members?: UserBrief[];
}

export type ProjectStatus = "planned" | "active" | "completed" | "suspended";

export interface Milestone {
  id: number;
  title: string;
  due_date: string | null;
  done: boolean;
}

export interface Expense {
  id: number;
  label: string;
  category: string;
  amount: number;
  date: string;
  project: { id: number; title: string; acronym: string } | null;
}

export interface Project {
  id: number;
  title: string;
  acronym: string;
  summary: string;
  status: ProjectStatus;
  progress: number;
  funding_source: string;
  budget: number;
  spent: number;
  start_date: string | null;
  end_date: string | null;
  keywords: string[];
  team: { id: number; name: string; acronym: string } | null;
  lead: UserBrief | null;
  member_ids: number[];
  member_count: number;
  members?: UserBrief[];
  milestones?: Milestone[];
  expenses?: Expense[];
  publications?: Publication[];
  can_edit?: boolean;
}

export type PubStatus = "draft" | "submitted" | "under_review" | "accepted" | "published";
export type PubType = "journal" | "conference" | "chapter" | "thesis" | "preprint";

export interface Publication {
  id: number;
  title: string;
  authors: string;
  venue: string;
  type: PubType;
  status: PubStatus;
  year: number | null;
  abstract: string;
  keywords: string[];
  url: string;
  project: { id: number; title: string; acronym: string } | null;
  lab_author_ids: number[];
  lab_authors: UserBrief[];
  created_by_id: number | null;
  can_edit?: boolean;
}

export type EventType = "seminar" | "defense" | "conference" | "workshop" | "meeting" | "other";

export interface LabEvent {
  id: number;
  title: string;
  type: EventType;
  description: string;
  speaker: string;
  location: string;
  room_id: number | null;
  starts_at: string;
  ends_at: string;
  is_public: boolean;
  organizer: UserBrief | null;
}

export interface Room {
  id: number;
  name: string;
  kind: "meeting" | "lab" | "classroom" | "equipment";
  capacity: number;
  location: string;
  equipment: string[];
  is_available: boolean;
}

export type ReservationStatus = "pending" | "approved" | "rejected" | "cancelled";

export interface Reservation {
  id: number;
  room: { id: number; name: string };
  user: UserBrief;
  purpose: string;
  starts_at: string;
  ends_at: string;
  status: ReservationStatus;
  decided_by: UserBrief | null;
  created_at: string;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  level: string;
  semester: string;
  hours: number;
  description: string;
  schedule: string;
  teacher: UserBrief | null;
  room: { id: number; name: string } | null;
  student_ids: number[];
  student_count: number;
  students?: UserBrief[];
  can_edit?: boolean;
}

export interface LabDocument {
  id: number;
  title: string;
  category: string;
  description: string;
  original_name: string | null;
  size: number;
  has_file: boolean;
  is_restricted: boolean;
  uploaded_by: UserBrief | null;
  created_at: string;
}

export interface Resource {
  id: number;
  title: string;
  kind: string;
  description: string;
  url: string;
  tags: string[];
  added_by: UserBrief | null;
  created_at: string;
}

export interface Funding {
  id: number;
  source: string;
  kind: string;
  amount: number;
  year: number;
  received_on: string | null;
  notes: string;
}

export interface Announcement {
  id: number;
  title: string;
  body: string;
  pinned: boolean;
  author: UserBrief | null;
  created_at: string;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  per_page: number;
  pages: number;
}

export interface Stat {
  key: string;
  label: string;
  value: number;
  unit?: string;
}

export interface LabInfo {
  name: string;
  full_name: string;
  institution: string;
  academic_year: string;
  currency: string;
  stats: { members: number; teams: number; projects: number; publications: number };
}
