/**
 * Auth Service
 *
 * Flask routes expected:
 *   POST /api/auth/login     → { user, access_token, refresh_token }
 *   POST /api/auth/logout    → 200 OK
 *   POST /api/auth/refresh   → { access_token }
 *   GET  /api/auth/me        → User
 *
 * During development the mock login below is used.
 * Switch VITE_USE_MOCK=false in .env to use real API.
 */

import api from "./api";
import type { LoginRequest, LoginResponse, User } from "@/types";
import { MOCK_USERS } from "@/constants/mockData";

const USE_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

export const authService = {
  /**
   * Login — returns user + tokens.
   * Stores tokens in localStorage for the Axios interceptor.
   */
  async login(credentials: LoginRequest): Promise<LoginResponse> {
    if (USE_MOCK) {
      // ── Mock implementation ──────────────────────────
      await delay(700);
      const found = MOCK_USERS.find(
        (u) => u.email === credentials.email && u.password === credentials.password
      );
      if (!found) throw new Error("Email ou mot de passe incorrect.");
      const tokens = { access_token: "mock-jwt", refresh_token: "mock-refresh" };
      storeTokens(tokens.access_token, tokens.refresh_token);
      localStorage.setItem("mock_user", JSON.stringify(found));
      return { user: found, ...tokens };
      // ────────────────────────────────────────────────
    }

    const { data } = await api.post<LoginResponse>("/auth/login", credentials);
    storeTokens(data.access_token, data.refresh_token);
    return data;
  },

  async logout(): Promise<void> {
    if (!USE_MOCK) {
      try { await api.post("/auth/logout"); } catch { /* ignore */ }
    }
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("mock_user");
  },

  async getMe(): Promise<User> {
    if (USE_MOCK) {
      const userStr = localStorage.getItem("mock_user");
      if (!userStr) throw new Error("No user in mock session");
      return JSON.parse(userStr);
    }
    const { data } = await api.get<User>("/auth/me");
    return data;
  },

  isAuthenticated(): boolean {
    return !!localStorage.getItem("access_token");
  },
};

// ── helpers ──────────────────────────────────────────────────────────────────

function storeTokens(access: string, refresh: string) {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
}

function delay(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}
