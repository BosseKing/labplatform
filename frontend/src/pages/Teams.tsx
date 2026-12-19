import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Avatar, Badge, Button, Field, FormActions, Input, Loading, Modal, PageHeader, Select, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { useAction, useDirectory, useTeams } from "@/lib/hooks";
import type { Team } from "@/lib/types";

export default function Teams() {
  const { can } = useAuth();
  const { data: teams, isLoading } = useTeams();
  const [editing, setEditing] = useState<Team | "new" | null>(null);

  return (
    <>
      <PageHeader
        title="Équipes"
        description="Les équipes de recherche, leurs thèmes et leurs membres."
        actions={
          can("admin", "labhead") && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>
              Créer une équipe
            </Button>
          )
        }
      />
      {isLoading || !teams ? (
        <Loading />
      ) : (
        <div className="space-y-5">
          {teams.map((t) => (
            <TeamBlock key={t.id} team={t} onEdit={can("admin", "labhead") ? () => setEditing(t) : undefined} />
          ))}
        </div>
      )}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Nouvelle équipe" : "Modifier l'équipe"}>
        {editing !== null && <TeamForm team={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function TeamBlock({ team, onEdit }: { team: Team; onEdit?: () => void }) {
  const { data } = useQuery({
    queryKey: ["teams", team.id],
    queryFn: () => api.get<Team>(`/teams/${team.id}`).then((r) => r.data),
  });
  return (
    <section className="grid gap-6 rounded-md border border-line bg-white p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <p className="font-serif text-[15px] text-pine">{team.acronym}</p>
        <h2 className="font-serif text-[24px] font-medium leading-tight">{team.name}</h2>
        <p className="mt-2 text-[14px] text-ink-soft">{team.description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {team.themes.map((th) => (
            <Badge key={th}>{th}</Badge>
          ))}
        </div>
        <p className="mt-4 text-[13px] text-slate-450">
          {team.member_count} membres · {team.project_count} projets ·{" "}
          <Link to={`/projets?team=${team.id}`} className="text-pine hover:underline">voir les projets</Link>
        </p>
        {onEdit && (
          <Button size="sm" variant="secondary" className="mt-4" onClick={onEdit}>
            Modifier
          </Button>
        )}
      </div>
      <ul className="divide-y divide-line border-t border-line md:border-l md:border-t-0 md:pl-6">
        {data?.members?.map((m) => (
          <li key={m.id}>
            <Link to={`/membres/${m.id}`} className="flex items-center gap-3 py-2 hover:underline">
              <Avatar first={m.first_name} last={m.last_name} size={28} />
              <span className="min-w-0 flex-1 text-[14px]">
                {m.name}
                <span className="block text-[12px] text-slate-450">{m.position || ROLE_LABELS[m.role]}</span>
              </span>
              {team.lead?.id === m.id && <Badge tone="pine">Responsable</Badge>}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TeamForm({ team, onDone }: { team: Team | null; onDone: () => void }) {
  const { data: people } = useDirectory();
  const [form, setForm] = useState({
    name: team?.name ?? "",
    acronym: team?.acronym ?? "",
    description: team?.description ?? "",
    themes: team?.themes.join(", ") ?? "",
    lead_id: team?.lead?.id ? String(team.lead.id) : "",
  });
  const save = useAction(
    (p: Record<string, unknown>) => (team ? api.patch(`/teams/${team.id}`, p) : api.post("/teams", p)),
    { invalidate: [["teams"], ["dashboard"]], success: team ? "Équipe mise à jour." : "Équipe créée.", onSuccess: onDone },
  );
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate({ ...form, lead_id: form.lead_id ? Number(form.lead_id) : null });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <Field label="Nom"><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
        <Field label="Sigle"><Input value={form.acronym} onChange={(e) => setForm({ ...form, acronym: e.target.value })} /></Field>
      </div>
      <Field label="Description"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
      <Field label="Thèmes" hint="Séparés par des virgules"><Input value={form.themes} onChange={(e) => setForm({ ...form, themes: e.target.value })} /></Field>
      <Field label="Responsable">
        <Select value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })}>
          <option value="">Aucun</option>
          {people?.filter((p) => ["researcher", "teacher", "labhead"].includes(p.role)).map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </Select>
      </Field>
      <FormActions onCancel={onDone} submitLabel={team ? "Enregistrer" : "Créer l'équipe"} loading={save.isPending} />
    </form>
  );
}
