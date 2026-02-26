/**
 * Projects Service
 *
 * Flask routes expected:
 *   GET    /api/projects            → PaginatedResponse<Project>
 *   GET    /api/projects/:id        → Project
 *   POST   /api/projects            → Project
 *   PUT    /api/projects/:id        → Project
 *   DELETE /api/projects/:id        → { message }
 */

import api from "./api";
import type { Project, PaginatedResponse, ApiResponse } from "@/types";
import { MOCK_PROJECTS } from "@/constants/mockData";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export const projectsService = {
  async getAll(page = 1, per_page = 20): Promise<PaginatedResponse<Project>> {
    if (USE_MOCK) {
      return mockPaginated(MOCK_PROJECTS, page, per_page);
    }
    const { data } = await api.get<PaginatedResponse<Project>>("/projects", {
      params: { page, per_page },
    });
    return data;
  },

  async getById(id: number): Promise<Project> {
    if (USE_MOCK) {
      const found = MOCK_PROJECTS.find((p) => p.id === id);
      if (!found) throw new Error("Projet introuvable.");
      return found;
    }
    const { data } = await api.get<Project>(`/projects/${id}`);
    return data;
  },

  async create(payload: Omit<Project, "id">): Promise<Project> {
    const { data } = await api.post<ApiResponse<Project>>("/projects", payload);
    return data.data;
  },

  async update(id: number, payload: Partial<Project>): Promise<Project> {
    const { data } = await api.put<ApiResponse<Project>>(`/projects/${id}`, payload);
    return data.data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/projects/${id}`);
  },
};

// ── helper ────────────────────────────────────────────────────────────────────

function mockPaginated<T>(items: T[], page: number, per_page: number): PaginatedResponse<T> {
  const start = (page - 1) * per_page;
  return {
    data:     items.slice(start, start + per_page),
    total:    items.length,
    page,
    per_page,
    pages:    Math.ceil(items.length / per_page),
  };
}
