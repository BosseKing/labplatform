import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PROJECT_STATUS } from "@/lib/format";
import { useAction, useDirectory, useTeams } from "@/lib/hooks";
import type { Project, ProjectStatus } from "@/lib/types";
import { Field, FormActions, Input, MemberPicker, Select, Textarea } from "../ui";

export function ProjectForm({ project, onDone }: { project: Project | null; onDone: () => void }) {
  const { can } = useAuth();
  const navigate = useNavigate();
  const { data: teams } = useTeams();
  const { data: people } = useDirectory();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [form, setForm] = useState({
    title: project?.title ?? "",
    acronym: project?.acronym ?? "",
    summary: project?.summary ?? "",
    status: (project?.status ?? "planned") as ProjectStatus,
    progress: project?.progress ?? 0,
    team_id: project?.team?.id ? String(project.team.id) : "",
    lead_id: project?.lead?.id ? String(project.lead.id) : "",
    funding_source: project?.funding_source ?? "",
    budget: project?.budget ?? 0,
    start_date: project?.start_date ?? "",
    end_date: project?.end_date ?? "",
    keywords: project?.keywords.join(", ") ?? "",
    member_ids: project?.member_ids ?? [],
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const save = useAction(
    (payload: Record<string, unknown>) =>
      (project ? api.patch<Project>(`/projects/${project.id}`, payload) : api.post<Project>("/projects", payload)).then((r) => r.data),
    {
      invalidate: [["projects"], ["project"], ["dashboard"], ["teams"]],
      success: project ? "Projet mis à jour." : "Projet créé.",
      onSuccess: (p) => {
        onDone();
        if (!project) navigate(`/projets/${p.id}`);
      },
    },
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const payload: Record<string, unknown> = {
      ...form,
      team_id: form.team_id ? Number(form.team_id) : null,
      budget: Number(form.budget) || 0,
      progress: Number(form.progress) || 0,
    };
    if (can("admin", "labhead")) payload.lead_id = form.lead_id ? Number(form.lead_id) : null;
    else delete payload.lead_id;
    save.mutate(payload, { onError: (err) => setErrors(fieldErrors(err)) });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_140px]">
        <Field label="Titre" error={errors.title}>
          <Input required value={form.title} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Acronyme">
          <Input value={form.acronym} onChange={(e) => set("acronym", e.target.value.toUpperCase())} />
        </Field>
      </div>
      <Field label="Résumé">
        <Textarea rows={3} value={form.summary} onChange={(e) => set("summary", e.target.value)} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Statut" error={errors.status}>
          <Select value={form.status} onChange={(e) => set("status", e.target.value as ProjectStatus)}>
            {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((s) => (
              <option key={s} value={s}>{PROJECT_STATUS[s]}</option>
            ))}
          </Select>
        </Field>
        <Field label={`Avancement (${form.progress} %)`} error={errors.progress}>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={form.progress}
            onChange={(e) => set("progress", Number(e.target.value))}
            className="mt-3 w-full accent-pine"
          />
        </Field>
        <Field label="Équipe">
          <Select value={form.team_id} onChange={(e) => set("team_id", e.target.value)}>
            <option value="">Aucune</option>
            {teams?.map((t) => (
              <option key={t.id} value={t.id}>{t.acronym} · {t.name}</option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Début" error={errors.start_date}>
          <Input type="date" value={form.start_date} onChange={(e) => set("start_date", e.target.value)} />
        </Field>
        <Field label="Fin prévue" error={errors.end_date}>
          <Input type="date" value={form.end_date} onChange={(e) => set("end_date", e.target.value)} />
        </Field>
        <Field label="Financement">
          <Input value={form.funding_source} onChange={(e) => set("funding_source", e.target.value)} />
        </Field>
        <Field label="Budget alloué" error={errors.budget}>
          <Input type="number" min={0} step={100} value={form.budget} onChange={(e) => set("budget", Number(e.target.value))} />
        </Field>
      </div>
      {can("admin", "labhead") && (
        <Field label="Responsable">
          <Select value={form.lead_id} onChange={(e) => set("lead_id", e.target.value)}>
            <option value="">Moi</option>
            {people?.filter((p) => ["researcher", "teacher", "labhead"].includes(p.role)).map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </Select>
        </Field>
      )}
      <Field label="Mots-clés" hint="Séparés par des virgules">
        <Input value={form.keywords} onChange={(e) => set("keywords", e.target.value)} />
      </Field>
      <Field label="Membres du projet">
        <MemberPicker
          options={(people ?? []).map((p) => ({ id: p.id, name: p.name, hint: p.position }))}
          value={form.member_ids}
          onChange={(ids) => set("member_ids", ids)}
        />
      </Field>
      <FormActions onCancel={onDone} submitLabel={project ? "Enregistrer" : "Créer le projet"} loading={save.isPending} />
    </form>
  );
}

