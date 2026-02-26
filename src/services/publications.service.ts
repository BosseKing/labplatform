/**
 * Publications Service
 *
 * Flask routes expected:
 *   GET    /api/publications         → PaginatedResponse<Publication>
 *   GET    /api/publications/:id     → Publication
 *   POST   /api/publications         → Publication
 *   PUT    /api/publications/:id     → Publication
 *   DELETE /api/publications/:id     → { message }
 */

import api from "./api";
import type { Publication, PaginatedResponse, ApiResponse } from "@/types";
import { MOCK_PUBLICATIONS } from "@/constants/mockData";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export const publicationsService = {
  async getAll(page = 1, per_page = 20): Promise<PaginatedResponse<Publication>> {
    if (USE_MOCK) {
      return mockPaginated(MOCK_PUBLICATIONS, page, per_page);
    }
    const { data } = await api.get<PaginatedResponse<Publication>>("/publications", {
      params: { page, per_page },
    });
    return data;
  },

  async getById(id: number): Promise<Publication> {
    if (USE_MOCK) {
      const found = MOCK_PUBLICATIONS.find((p) => p.id === id);
      if (!found) throw new Error("Publication introuvable.");
      return found;
    }
    const { data } = await api.get<Publication>(`/publications/${id}`);
    return data;
  },

  async create(payload: Omit<Publication, "id">): Promise<Publication> {
    const { data } = await api.post<ApiResponse<Publication>>("/publications", payload);
    return data.data;
  },

  async update(id: number, payload: Partial<Publication>): Promise<Publication> {
    const { data } = await api.put<ApiResponse<Publication>>(`/publications/${id}`, payload);
    return data.data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/publications/${id}`);
  },
};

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
