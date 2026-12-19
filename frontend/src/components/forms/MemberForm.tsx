import { useState, type FormEvent } from "react";
import { api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { useAction, useTeams } from "@/lib/hooks";
import type { Role, User } from "@/lib/types";
import { Button, Checkbox, Field, Input, Select, Textarea } from "../ui";

export function MemberForm({ user, onDone }: { user: User | null; onDone: () => void }) {
  const { can, user: me } = useAuth();
  const { data: teams } = useTeams();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    first_name: user?.first_name ?? "",
    last_name: user?.last_name ?? "",
    title: user?.title ?? "",
    email: user?.email ?? "",
    role: (user?.role ?? "student") as Role,
    position: user?.position ?? "",
    team_id: user?.team?.id ? String(user.team.id) : "",
    office: user?.office ?? "",
    phone: user?.phone ?? "",
    research_interests: user?.research_interests.join(", ") ?? "",
    is_active: user?.is_active ?? true,
    password: "",
  });
  const set = (k: keyof typeof form) => (v: string | boolean) => setForm((f) => ({ ...f, [k]: v }));

  const save = useAction(
    (payload: Record<string, unknown>) => (user ? api.patch(`/users/${user.id}`, payload) : api.post("/users", payload)),
    {
      invalidate: [["users"], ["directory"], ["teams"], ["member"]],
      success: user ? "Membre mis à jour." : "Membre ajouté.",
      onSuccess: onDone,
    },
  );
  const remove = useAction(() => api.delete(`/users/${user!.id}`), {
    invalidate: [["users"], ["directory"], ["teams"]],
    success: "Membre supprimé.",
    onSuccess: onDone,
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const payload: Record<string, unknown> = { ...form, team_id: form.team_id ? Number(form.team_id) : null };
    if (!form.password) delete payload.password;
    save.mutate(payload, { onError: (err) => setErrors(fieldErrors(err)) });
  };

  const roles = (Object.keys(ROLE_LABELS) as Role[]).filter((r) => r !== "admin" || can("admin"));

  return (
    <form onSubmit={submit}>
      <div className="grid gap-4 sm:grid-cols-[110px_1fr_1fr]">
        <Field label="Titre">
          <Select value={form.title} onChange={(e) => set("title")(e.target.value)}>
            <option value="">Aucun</option>
            <option>Dr.</option>
            <option>Pr.</option>
          </Select>
        </Field>
        <Field label="Prénom" error={errors.first_name}>
          <Input required value={form.first_name} onChange={(e) => set("first_name")(e.target.value)} />
        </Field>
        <Field label="Nom" error={errors.last_name}>
          <Input required value={form.last_name} onChange={(e) => set("last_name")(e.target.value)} />
        </Field>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field label="Adresse e-mail" error={errors.email}>
          <Input type="email" required value={form.email} onChange={(e) => set("email")(e.target.value)} />
        </Field>
        <Field label="Rôle sur la plateforme" error={errors.role}>
          <Select value={form.role} onChange={(e) => set("role")(e.target.value)}>
            {roles.map((r) => (
              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
            ))}
          </Select>
        </Field>
        <Field label="Poste" hint="Par exemple : Maître de conférences, Doctorante (2e année)">
          <Input value={form.position} onChange={(e) => set("position")(e.target.value)} />
        </Field>
        <Field label="Équipe">
          <Select value={form.team_id} onChange={(e) => set("team_id")(e.target.value)}>
            <option value="">Aucune équipe</option>
            {teams?.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Bureau">
          <Input value={form.office} onChange={(e) => set("office")(e.target.value)} />
        </Field>
        <Field label="Téléphone">
          <Input value={form.phone} onChange={(e) => set("phone")(e.target.value)} />
        </Field>
      </div>
      <Field label="Thèmes de recherche" hint="Séparés par des virgules" className="mt-4">
        <Textarea rows={2} value={form.research_interests} onChange={(e) => set("research_interests")(e.target.value)} />
      </Field>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 sm:items-end">
        <Field
          label={user ? "Nouveau mot de passe" : "Mot de passe provisoire"}
          error={errors.password}
          hint={user ? "Laisser vide pour ne pas le changer" : "8 caractères minimum"}
        >
          <Input type="password" required={!user} minLength={8} value={form.password} onChange={(e) => set("password")(e.target.value)} autoComplete="new-password" />
        </Field>
        {user && user.id !== me?.id && (
          <div className="pb-7">
            <Checkbox label="Compte actif" checked={form.is_active} onChange={(e) => set("is_active")(e.target.checked)} />
          </div>
        )}
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
        {user && can("admin") && user.id !== me?.id ? (
          <Button
            type="button"
            variant="danger"
            loading={remove.isPending}
            onClick={() => confirm(`Supprimer définitivement le compte de ${user.name} ?`) && remove.mutate(undefined)}
          >
            Supprimer
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onDone}>
            Annuler
          </Button>
          <Button type="submit" loading={save.isPending}>
            {user ? "Enregistrer" : "Ajouter le membre"}
          </Button>
        </div>
      </div>
    </form>
  );
}
