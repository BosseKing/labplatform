import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";

const BASE_URL = import.meta.env.VITE_API_URL ?? "/api";

export const api = axios.create({ baseURL: BASE_URL, timeout: 15000 });

const tokens = {
  get access() {
    return localStorage.getItem("orion.access");
  },
  get refresh() {
    return localStorage.getItem("orion.refresh");
  },
  set(access: string, refresh?: string) {
    localStorage.setItem("orion.access", access);
    if (refresh) localStorage.setItem("orion.refresh", refresh);
  },
  clear() {
    localStorage.removeItem("orion.access");
    localStorage.removeItem("orion.refresh");
  },
};

export { tokens };

api.interceptors.request.use((config) => {
  const token = tokens.access;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let refreshing: Promise<string> | null = null;

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    const isAuthCall = original?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall && tokens.refresh) {
      original._retry = true;
      try {
        refreshing ??= axios
          .post(`${BASE_URL}/auth/refresh`, null, { headers: { Authorization: `Bearer ${tokens.refresh}` } })
          .then((r) => r.data.access_token as string)
          .finally(() => {
            refreshing = null;
          });
        const access = await refreshing;
        tokens.set(access);
        original.headers.Authorization = `Bearer ${access}`;
        return api(original);
      } catch {
        tokens.clear();
        window.dispatchEvent(new Event("orion:logout"));
      }
    }
    return Promise.reject(error);
  },
);

/** Message lisible à partir d'une erreur d'API. */
export function errorMessage(err: unknown, fallback = "Une erreur est survenue.") {
  if (axios.isAxiosError(err)) {
    if (!err.response) return "Le serveur ne répond pas. Vérifiez que l'API est lancée.";
    return (err.response.data as { message?: string })?.message ?? fallback;
  }
  return fallback;
}

export function fieldErrors(err: unknown): Record<string, string> {
  if (axios.isAxiosError(err)) return (err.response?.data as { errors?: Record<string, string> })?.errors ?? {};
  return {};
}
