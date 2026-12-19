import { useState } from "react";
import { Link } from "react-router-dom";
import { Avatar, Button, ErrorNote, Field, Input, PageHeader, Section, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { useAuth, useMe } from "@/lib/auth";
import { ROLE_LABELS, fmtDate } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { User } from "@/lib/types";

export default function Profile() {
  const me = useMe();
  const { setUser } = useAuth();
  const [f, setF] = useState({ phone: me.phone, office: me.office, bio: me.bio, research_interests: me.research_interests.join(", ") });
  const save = useAction(() => api.patch<User>("/auth/me", f).then((r) => r.data), {
    invalidate: [["users"], ["member"], ["directory"]],
    success: "Profil mis à jour.",
    onSuccess: setUser,
  });

  return (
    <>
      <PageHeader
        title="Mon profil"
        description={<>Ces informations apparaissent dans l'annuaire. <Link to={`/membres/${me.id}`} className="text-pine hover:underline">Voir ma fiche publique</Link></>}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Section title="Informations">
          <div className="flex items-center gap-4 border-b border-line px-5 py-5">
            <Avatar first={me.first_name} last={me.last_name} size={56} />
            <div>
              <p className="font-serif text-[22px] leading-tight">{me.name}</p>
              <p className="text-[14px] text-slate-450">{me.position || ROLE_LABELS[me.role]}{me.team && ` · ${me.team.name}`}</p>
              <p className="text-[13px] text-slate-450">{me.email} · membre depuis le {fmtDate(me.joined_at)}</p>
            </div>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined); }} className="space-y-4 px-5 py-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Bureau"><Input value={f.office} onChange={(e) => setF({ ...f, office: e.target.value })} /></Field>
              <Field label="Téléphone"><Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            </div>
            <Field label="Présentation"><Textarea rows={4} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></Field>
            <Field label="Thèmes de recherche" hint="Séparés par des virgules"><Input value={f.research_interests} onChange={(e) => setF({ ...f, research_interests: e.target.value })} /></Field>
            <p className="text-[13px] text-slate-450">Votre nom, votre rôle et votre équipe sont gérés par le secrétariat.</p>
            <div className="flex justify-end border-t border-line pt-4"><Button type="submit" loading={save.isPending}>Enregistrer</Button></div>
          </form>
        </Section>
        <PasswordForm />
      </div>
    </>
  );
}

function PasswordForm() {
  const toast = useToast();
  const [f, setF] = useState({ current_password: "", new_password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const save = useAction(() => api.post("/auth/password", { current_password: f.current_password, new_password: f.new_password }), {
    invalidate: [],
    silentError: true,
    onSuccess: () => { toast("Mot de passe modifié."); setF({ current_password: "", new_password: "", confirm: "" }); },
  });
  return (
    <Section title="Mot de passe">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setError(""); setErrors({});
          if (f.new_password !== f.confirm) return setErrors({ confirm: "Les deux mots de passe ne correspondent pas." });
          save.mutate(undefined, { onError: (err) => { setError(errorMessage(err)); setErrors(fieldErrors(err)); } });
        }}
        className="space-y-4 px-5 py-5"
      >
        {error && <ErrorNote>{error}</ErrorNote>}
        <Field label="Mot de passe actuel" error={errors.current_password}><Input type="password" autoComplete="current-password" required value={f.current_password} onChange={(e) => setF({ ...f, current_password: e.target.value })} /></Field>
        <Field label="Nouveau mot de passe" hint="8 caractères minimum" error={errors.new_password}><Input type="password" autoComplete="new-password" required minLength={8} value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} /></Field>
        <Field label="Confirmer" error={errors.confirm}><Input type="password" autoComplete="new-password" required value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} /></Field>
        <div className="flex justify-end border-t border-line pt-4"><Button type="submit" variant="secondary" loading={save.isPending}>Changer le mot de passe</Button></div>
      </form>
    </Section>
  );
}
