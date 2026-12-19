import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "./api";
import type { Paginated, Project, Room, Team, UserBrief } from "./types";

/** Annuaire complet, utilisé pour les listes de choix (auteurs, membres, encadrants). */
export function useDirectory() {
  return useQuery({
    queryKey: ["directory"],
    queryFn: () => api.get<Paginated<UserBrief & { team: { id: number } | null }>>("/users", { params: { per_page: 100 } }).then((r) => r.data.data),
    staleTime: 5 * 60_000,
  });
}

export function useTeams() {
  return useQuery({ queryKey: ["teams"], queryFn: () => api.get<{ data: Team[] }>("/teams").then((r) => r.data.data) });
}

export function useRooms() {
  return useQuery({ queryKey: ["rooms"], queryFn: () => api.get<{ data: Room[] }>("/rooms").then((r) => r.data.data) });
}

export function useProjectOptions() {
  return useQuery({
    queryKey: ["projects", "options"],
    queryFn: () => api.get<Paginated<Project>>("/projects", { params: { per_page: 100 } }).then((r) => r.data.data),
    staleTime: 60_000,
  });
}

/**
 * Mutation qui invalide les clés données et affiche un message.
 * Les erreurs sont aussi signalées par un message, sauf si onError est fourni.
 */
export function useAction<TVars, TData = unknown>(
  fn: (vars: TVars) => Promise<TData>,
  opts: { invalidate: string[][]; success?: string; onSuccess?: (data: TData) => void; silentError?: boolean },
) {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: fn,
    onSuccess: (data) => {
      opts.invalidate.forEach((key) => qc.invalidateQueries({ queryKey: key }));
      if (opts.success) toast(opts.success);
      opts.onSuccess?.(data);
    },
    onError: (err) => {
      if (!opts.silentError) toast(errorMessage(err), "error");
    },
  });
}
