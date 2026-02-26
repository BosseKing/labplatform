/**
 * Users Service
 *
 * Flask routes expected:
 *   GET    /api/users           → PaginatedResponse<User>
 *   GET    /api/users/:id       → User
 *   POST   /api/users           → User
 *   PUT    /api/users/:id       → User
 *   DELETE /api/users/:id       → { message }
 */

import api from "./api";
import type { User, PaginatedResponse, ApiResponse } from "@/types";
import { MOCK_USERS } from "@/constants/mockData";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export const usersService = {
  async getAll(page = 1, per_page = 20): Promise<PaginatedResponse<User>> {
    if (USE_MOCK) {
      const safeUsers = MOCK_USERS.map(({ password: _, ...u }) => u as User);
      return mockPaginated(safeUsers, page, per_page);
    }
    const { data } = await api.get<PaginatedResponse<User>>("/users", {
      params: { page, per_page },
    });
    return data;
  },

  async getById(id: number): Promise<User> {
    const { data } = await api.get<User>(`/users/${id}`);
    return data;
  },

  async create(payload: Omit<User, "id">): Promise<User> {
    const { data } = await api.post<ApiResponse<User>>("/users", payload);
    return data.data;
  },

  async update(id: number, payload: Partial<User>): Promise<User> {
    const { data } = await api.put<ApiResponse<User>>(`/users/${id}`, payload);
    return data.data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/users/${id}`);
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
