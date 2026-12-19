import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pin, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Button, Checkbox, Empty, Field, Input, Loading, PageHeader, Section, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { Announcement } from "@/lib/types";

const FIELDS: { key: string; label: string; hint?: string }[] = [
  { key: "lab_name", label: "Nom court", hint: "Affiché dans la barre latérale et sur la page de connexion" },
  { key: "lab_full_name", label: "Nom complet" },
  { key: "institution", label: "Établissement de rattachement" },
  { key: "address", label: "Adresse" },
  { key: "email", label: "E-mail de contact" },
  { key: "phone", label: "Téléphone" },
  { key: "website", label: "Site web" },
  { key: "academic_year", label: "Année universitaire" },
  { key: "currency", label: "Devise" },
];

export default function Settings() {
  const qc = useQueryClient();
  const { can } = useAuth();
  const { data, isLoading } = useQuery({ queryKey: ["settings"], queryFn: () => api.get<Record<string, string>>("/settings").then((r) => r.data) });
  const [f, setF] = useState<Record<string, string>>({});
  useEffect(() => { if (data) setF(data); }, [data]);
  const save = useAction(() => api.patch("/settings", f), {
    invalidate: [["settings"]],
    success: "Paramètres enregistrés.",
    onSuccess: () => qc.invalidateQueries({ queryKey: ["lab"] }),
  });

  return (
    <>
      <PageHeader title="Paramètres" description="Identité du laboratoire et annonces affichées sur le tableau de bord." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Section title="Le laboratoire">
          {isLoading ? <Loading /> : (
            <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined); }} className="space-y-4 px-5 py-5">
              {FIELDS.map((x) => (
                <Field key={x.key} label={x.label} hint={x.hint}>
                  <Input value={f[x.key] ?? ""} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} disabled={!can("admin", "labhead")} />
                </Field>
              ))}
              <div className="flex justify-end border-t border-line pt-4"><Button type="submit" loading={save.isPending}>Enregistrer</Button></div>
            </form>
          )}
        </Section>
        <Announcements />
      </div>
    </>
  );
}

function Announcements() {
  const { data } = useQuery({ queryKey: ["announcements"], queryFn: () => api.get<{ data: Announcement[] }>("/announcements").then((r) => r.data.data) });
  const [f, setF] = useState({ title: "", body: "", pinned: false });
  const inv = { invalidate: [["announcements"], ["dashboard"]] };
  const add = useAction(() => api.post("/announcements", f), { ...inv, success: "Annonce publiée.", onSuccess: () => setF({ title: "", body: "", pinned: false }) });
  const remove = useAction((id: number) => api.delete(`/announcements/${id}`), { ...inv, success: "Annonce retirée." });
  return (
    <Section title="Annonces">
      <form onSubmit={(e) => { e.preventDefault(); add.mutate(undefined); }} className="space-y-3 border-b border-line px-5 py-5">
        <Field label="Titre"><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Message"><Textarea rows={3} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        <div className="flex items-center justify-between">
          <Checkbox label="Épingler en haut" checked={f.pinned} onChange={(e) => setF({ ...f, pinned: e.target.checked })} />
          <Button type="submit" variant="secondary" loading={add.isPending}>Publier</Button>
        </div>
      </form>
      {data?.length ? (
        <ul className="divide-y divide-line">
          {data.map((a) => (
            <li key={a.id} className="group flex gap-3 px-5 py-3.5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[14px] font-medium">{a.pinned && <Pin className="h-3.5 w-3.5 text-amber" aria-label="Épinglée" />}{a.title}</p>
                <p className="text-[12px] text-slate-450">{a.author?.name} · {fmtDate(a.created_at)}</p>
              </div>
              <button type="button" aria-label="Retirer l'annonce" onClick={() => confirm("Retirer cette annonce ?") && remove.mutate(a.id)} className="rounded p-1 text-ink-muted opacity-0 hover:text-brick focus:opacity-100 group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      ) : <Empty title="Aucune annonce" />}
    </Section>
  );
}
