import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Check, Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { statusTone } from "@/components/ProjectLine";
import { useLab } from "@/components/Layout";
import { Avatar, Badge, Button, Empty, Field, FormActions, Input, Loading, Modal, Progress, Section, Select, cn } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { EXPENSE_CATEGORY, PROJECT_STATUS, PUB_STATUS, fmtDate, fmtMoney, relativeDays } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { Project } from "@/lib/types";

export default function ProjectDetail() {
  const { id } = useParams();
  const { user, can } = useAuth();
  const navigate = useNavigate();
  const { data: lab } = useLab();
  const cur = lab?.currency ?? "DT";
  const [editing, setEditing] = useState(false);
  const [addingExpense, setAddingExpense] = useState(false);
  const { data: p, isLoading, isError } = useQuery({
    queryKey: ["project", id],
    queryFn: () => api.get<Project>(`/projects/${id}`).then((r) => r.data),
  });

  const remove = useAction(() => api.delete(`/projects/${id}`), {
    invalidate: [["projects"], ["dashboard"]],
    success: "Projet supprimé.",
    onSuccess: () => navigate("/projets"),
  });

  if (isLoading) return <Loading />;
  if (isError || !p) return <Empty title="Projet introuvable">Il a peut-être été supprimé.</Empty>;

  const isMember = !!user && (p.member_ids.includes(user.id) || p.lead?.id === user.id);
  const used = p.budget ? Math.round((p.spent / p.budget) * 100) : 0;

  return (
    <>
      <Link to="/projets" className="mb-5 inline-flex items-center gap-1.5 text-[14px] text-slate-450 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Projets
      </Link>

      <header className="mb-8 border-b border-line pb-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="flex flex-wrap items-center gap-2 text-[13px] text-slate-450">
              <span className="font-semibold tracking-wide text-ink">{p.acronym}</span>
              <Badge tone={statusTone[p.status]}>{PROJECT_STATUS[p.status]}</Badge>
              {p.team && <span>Équipe {p.team.acronym}</span>}
            </p>
            <h1 className="mt-2 font-serif text-[32px] font-medium leading-tight tracking-[-0.01em] sm:text-[38px]">{p.title}</h1>
            {p.summary && <p className="mt-3 text-[16px] leading-relaxed text-ink-soft">{p.summary}</p>}
          </div>
          {p.can_edit && (
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setEditing(true)}>Modifier</Button>
              {can("admin", "labhead") && (
                <Button
                  variant="danger"
                  loading={remove.isPending}
                  onClick={() => confirm(`Supprimer définitivement le projet ${p.acronym || p.title} ?`) && remove.mutate(undefined)}
                  aria-label="Supprimer le projet"
                  icon={<Trash2 className="h-4 w-4" />}
                />
              )}
            </div>
          )}
        </div>

        <dl className="mt-7 grid grid-cols-2 gap-y-5 sm:grid-cols-4">
          <div>
            <dt className="text-[13px] text-slate-450">Responsable</dt>
            <dd className="mt-1 text-[14px] font-medium">{p.lead?.name ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-slate-450">Période</dt>
            <dd className="mt-1 text-[14px] tabular">{fmtDate(p.start_date)} → {fmtDate(p.end_date)}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-slate-450">Financement</dt>
            <dd className="mt-1 text-[14px]">{p.funding_source || "—"}</dd>
          </div>
          <div>
            <dt className="mb-1.5 flex justify-between text-[13px] text-slate-450">
              Avancement <span className="tabular text-ink">{p.progress} %</span>
            </dt>
            <dd><Progress value={p.progress} /></dd>
          </div>
        </dl>
        {p.keywords.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1.5">
            {p.keywords.map((k) => <Badge key={k}>{k}</Badge>)}
          </div>
        )}
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <Milestones project={p} canEdit={!!p.can_edit} canTick={!!p.can_edit || isMember} />

          <Section title="Publications liées">
            {p.publications?.length ? (
              <ul className="divide-y divide-line">
                {p.publications.map((pub) => (
                  <li key={pub.id} className="px-5 py-3.5">
                    <p className="font-serif text-[16px] leading-snug">{pub.title}</p>
                    <p className="mt-0.5 text-[13px] text-slate-450">
                      {pub.authors} · {pub.venue || "Sans support"} {pub.year ? `(${pub.year})` : ""}
                      {pub.status !== "published" && <Badge tone="amber" className="ml-2">{PUB_STATUS[pub.status]}</Badge>}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Aucune publication liée">Rattachez une publication à ce projet depuis la page Publications.</Empty>
            )}
          </Section>

          {(p.can_edit || can("admin", "labhead")) && (
            <Section
              title="Dépenses"
              action={p.can_edit && <Button size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => setAddingExpense(true)}>Ajouter</Button>}
            >
              {p.expenses?.length ? (
                <table className="w-full text-[14px]">
                  <tbody className="divide-y divide-line">
                    {p.expenses.map((e) => (
                      <tr key={e.id}>
                        <td className="px-5 py-2.5 text-slate-450 tabular">{fmtDate(e.date)}</td>
                        <td className="px-2 py-2.5">{e.label}</td>
                        <td className="px-2 py-2.5"><Badge>{EXPENSE_CATEGORY[e.category] ?? e.category}</Badge></td>
                        <td className="px-5 py-2.5 text-right tabular">{fmtMoney(e.amount, cur)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Empty title="Aucune dépense enregistrée" />
              )}
            </Section>
          )}
        </div>

        <aside className="space-y-6">
          {p.budget > 0 && (
            <Section title="Budget">
              <div className="px-5 py-4">
                <p className="font-serif text-[28px] leading-none tabular">{fmtMoney(p.spent, cur)}</p>
                <p className="mt-1 text-[13px] text-slate-450">dépensés sur {fmtMoney(p.budget, cur)}</p>
                <div className="mt-4 h-2 overflow-hidden rounded-full bg-ink/[0.08]">
                  <div className={cn("h-full rounded-full", used > 100 ? "bg-brick" : used > 85 ? "bg-amber" : "bg-pine")} style={{ width: `${Math.min(used, 100)}%` }} />
                </div>
                <p className="mt-2 text-[13px] text-slate-450 tabular">
                  {used} % consommé · reste {fmtMoney(Math.max(p.budget - p.spent, 0), cur)}
                </p>
              </div>
            </Section>
          )}
          <Section title={`Membres (${p.members?.length ?? 0})`}>
            <ul className="divide-y divide-line">
              {p.members?.map((m) => (
                <li key={m.id}>
                  <Link to={`/membres/${m.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-paper">
                    <Avatar first={m.first_name} last={m.last_name} size={28} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px]">{m.name}</span>
                      <span className="block truncate text-[12px] text-slate-450">{m.position}</span>
                    </span>
                    {p.lead?.id === m.id && <Badge tone="pine">Resp.</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </Section>
        </aside>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="Modifier le projet" wide>
        {editing && <ProjectForm project={p} onDone={() => setEditing(false)} />}
      </Modal>
      <Modal open={addingExpense} onClose={() => setAddingExpense(false)} title="Nouvelle dépense" description={p.acronym || p.title}>
        {addingExpense && <ExpenseForm projectId={p.id} onDone={() => setAddingExpense(false)} />}
      </Modal>
    </>
  );
}

function Milestones({ project, canEdit, canTick }: { project: Project; canEdit: boolean; canTick: boolean }) {
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const inv = { invalidate: [["project"], ["dashboard"]] };
  const toggle = useAction(({ id, done }: { id: number; done: boolean }) => api.patch(`/projects/${project.id}/milestones/${id}`, { done }), inv);
  const add = useAction(() => api.post(`/projects/${project.id}/milestones`, { title, due_date: due || null }), {
    ...inv,
    success: "Jalon ajouté.",
    onSuccess: () => { setTitle(""); setDue(""); },
  });
  const remove = useAction((id: number) => api.delete(`/projects/${project.id}/milestones/${id}`), inv);
  const items = project.milestones ?? [];
  const done = items.filter((m) => m.done).length;

  return (
    <Section title={`Jalons · ${done}/${items.length}`}>
      {items.length === 0 && !canEdit ? (
        <Empty title="Aucun jalon défini" />
      ) : (
        <ol className="divide-y divide-line">
          {items.map((m) => {
            const late = !m.done && m.due_date && new Date(m.due_date) < new Date();
            return (
              <li key={m.id} className="group flex items-center gap-3 px-5 py-3">
                <button
                  type="button"
                  disabled={!canTick}
                  onClick={() => toggle.mutate({ id: m.id, done: !m.done })}
                  aria-label={m.done ? "Marquer comme à faire" : "Marquer comme terminé"}
                  className={cn(
                    "grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-colors",
                    m.done ? "border-pine bg-pine text-white" : "border-ink/25 hover:border-pine",
                    !canTick && "cursor-default",
                  )}
                >
                  {m.done && <Check className="h-3 w-3" strokeWidth={3} />}
                </button>
                <span className={cn("flex-1 text-[14px]", m.done && "text-slate-450 line-through decoration-ink/30")}>{m.title}</span>
                {m.due_date && (
                  <span className={cn("whitespace-nowrap text-[13px] tabular", late ? "text-brick" : "text-slate-450")}>
                    {fmtDate(m.due_date)}{!m.done && ` · ${relativeDays(m.due_date)}`}
                  </span>
                )}
                {canEdit && (
                  <button type="button" onClick={() => remove.mutate(m.id)} aria-label="Supprimer le jalon" className="rounded p-1 text-ink-muted opacity-0 hover:text-brick group-hover:opacity-100 focus:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {canEdit && (
        <form
          onSubmit={(e: FormEvent) => { e.preventDefault(); if (title.trim()) add.mutate(undefined); }}
          className="flex flex-wrap gap-2 border-t border-line px-5 py-3"
        >
          <Input className="min-w-[200px] flex-1" placeholder="Nouveau jalon" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Nouveau jalon" />
          <Input type="date" className="w-auto" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Échéance" />
          <Button type="submit" variant="secondary" loading={add.isPending}>Ajouter</Button>
        </form>
      )}
    </Section>
  );
}

export function ExpenseForm({ projectId, onDone }: { projectId?: number; onDone: () => void }) {
  const [f, setF] = useState({ label: "", amount: "", date: new Date().toISOString().slice(0, 10), category: "equipement" });
  const save = useAction(() => api.post("/budget/expenses", { ...f, amount: Number(f.amount), project_id: projectId ?? null }), {
    invalidate: [["project"], ["budget"], ["dashboard"]],
    success: "Dépense enregistrée.",
    onSuccess: onDone,
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined); }} className="space-y-4">
      <Field label="Libellé"><Input required value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Montant"><Input required type="number" min={1} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} /></Field>
        <Field label="Date"><Input required type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Catégorie">
          <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {Object.entries(EXPENSE_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
      </div>
      <FormActions onCancel={onDone} submitLabel="Enregistrer la dépense" loading={save.isPending} />
    </form>
  );
}
