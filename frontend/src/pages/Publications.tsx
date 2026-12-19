import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ExternalLink, Plus } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Badge, Button, Empty, Field, FormActions, Input, Loading, MemberPicker, Modal, PageHeader, Pagination, SearchInput, Select, Tabs, Textarea } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PUB_STATUS, PUB_TYPE } from "@/lib/format";
import { useAction, useDirectory, useProjectOptions } from "@/lib/hooks";
import type { Paginated, PubStatus, PubType, Publication } from "@/lib/types";

const tone = (s: PubStatus) => (s === "published" ? "pine" : s === "accepted" ? "ink" : s === "draft" ? "neutral" : "amber");

export default function Publications() {
  const { can } = useAuth();
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Publication | "new" | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["publications", { scope, q, type, status, page }],
    queryFn: () =>
      api
        .get<Paginated<Publication>>("/publications", {
          params: { mine: scope === "mine" || undefined, q: q || undefined, type: type || undefined, status: status || undefined, page, per_page: 15 },
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  // Regroupement par année, comme dans une liste de publications académique.
  const byYear = useMemo(() => {
    const groups = new Map<string, Publication[]>();
    data?.data.forEach((p) => {
      const k = p.year ? String(p.year) : "Sans date";
      groups.set(k, [...(groups.get(k) ?? []), p]);
    });
    return [...groups.entries()];
  }, [data]);

  return (
    <>
      <PageHeader
        title="Publications"
        description="Articles, communications, chapitres et thèses des membres du laboratoire."
        actions={
          can("admin", "labhead", "researcher", "teacher", "student") && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>Déclarer une publication</Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Tabs value={scope} onChange={(v) => { setScope(v); setPage(1); }} items={[{ value: "all", label: "Toutes" }, { value: "mine", label: "Les miennes" }]} />
        <div className="flex flex-wrap gap-2">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Titre, auteur, revue" />
          <Select className="w-auto" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} aria-label="Type">
            <option value="">Tous les types</option>
            {(Object.keys(PUB_TYPE) as PubType[]).map((t) => <option key={t} value={t}>{PUB_TYPE[t]}</option>)}
          </Select>
          <Select className="w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Statut">
            <option value="">Tous les statuts</option>
            {(Object.keys(PUB_STATUS) as PubStatus[]).map((s) => <option key={s} value={s}>{PUB_STATUS[s]}</option>)}
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-white">
        {isLoading || !data ? (
          <Loading />
        ) : data.data.length === 0 ? (
          <Empty title="Aucune publication ne correspond">Retirez un filtre ou déclarez une nouvelle publication.</Empty>
        ) : (
          byYear.map(([year, pubs]) => (
            <section key={year}>
              <h2 className="sticky top-0 border-b border-line bg-paper/90 px-5 py-2 font-serif text-[18px] backdrop-blur">{year}</h2>
              <ul className="divide-y divide-line">
                {pubs.map((p) => (
                  <li key={p.id} className="grid gap-2 px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6">
                    <div className="min-w-0">
                      <p className="font-serif text-[17px] leading-snug">{p.title}</p>
                      <p className="mt-1 text-[14px] text-ink-soft">{p.authors}</p>
                      <p className="mt-0.5 text-[13px] italic text-slate-450">{p.venue || "Support non renseigné"}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <Badge>{PUB_TYPE[p.type]}</Badge>
                        <Badge tone={tone(p.status)}>{PUB_STATUS[p.status]}</Badge>
                        {p.project && <Badge>{p.project.acronym || p.project.title}</Badge>}
                      </div>
                    </div>
                    <div className="flex items-start gap-1">
                      {p.url && (
                        <a href={p.url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded px-2.5 text-[13px] text-ink-soft hover:bg-ink/5">
                          Lire <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                      <EditIfAllowed pub={p} onEdit={() => setEditing(p)} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Déclarer une publication" : "Modifier la publication"} wide>
        {editing !== null && <PublicationForm pub={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function EditIfAllowed({ pub, onEdit }: { pub: Publication; onEdit: () => void }) {
  const { user, can } = useAuth();
  const allowed = can("admin", "labhead") || pub.created_by_id === user?.id || pub.lab_author_ids.includes(user?.id ?? -1);
  return allowed ? <Button size="sm" variant="ghost" onClick={onEdit}>Modifier</Button> : null;
}

function PublicationForm({ pub, onDone }: { pub: Publication | null; onDone: () => void }) {
  const { user, can } = useAuth();
  const { data: people } = useDirectory();
  const { data: projects } = useProjectOptions();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    title: pub?.title ?? "",
    authors: pub?.authors ?? "",
    venue: pub?.venue ?? "",
    type: (pub?.type ?? "journal") as PubType,
    status: (pub?.status ?? "draft") as PubStatus,
    year: pub?.year ?? new Date().getFullYear(),
    url: pub?.url ?? "",
    abstract: pub?.abstract ?? "",
    keywords: pub?.keywords.join(", ") ?? "",
    project_id: pub?.project?.id ? String(pub.project.id) : "",
    lab_author_ids: pub?.lab_author_ids ?? (user ? [user.id] : []),
  });
  const save = useAction(
    (payload: Record<string, unknown>) => (pub ? api.patch(`/publications/${pub.id}`, payload) : api.post("/publications", payload)),
    { invalidate: [["publications"], ["dashboard"], ["project"]], success: pub ? "Publication mise à jour." : "Publication déclarée.", onSuccess: onDone },
  );
  const remove = useAction(() => api.delete(`/publications/${pub!.id}`), {
    invalidate: [["publications"], ["dashboard"]],
    success: "Publication supprimée.",
    onSuccess: onDone,
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    save.mutate({ ...f, project_id: f.project_id ? Number(f.project_id) : null, year: Number(f.year) || null }, { onError: (err) => setErrors(fieldErrors(err)) });
  };
  const canDelete = pub && (can("admin", "labhead") || pub.created_by_id === user?.id);

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Titre" error={errors.title}><Textarea rows={2} required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Auteurs" hint="Dans l'ordre de la publication, auteurs externes compris" error={errors.authors}>
        <Input required value={f.authors} onChange={(e) => setF({ ...f, authors: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <Field label="Revue, conférence ou éditeur"><Input value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} /></Field>
        <Field label="Année" error={errors.year}><Input type="number" value={f.year} onChange={(e) => setF({ ...f, year: Number(e.target.value) })} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Type" error={errors.type}>
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as PubType })}>
            {(Object.keys(PUB_TYPE) as PubType[]).map((t) => <option key={t} value={t}>{PUB_TYPE[t]}</option>)}
          </Select>
        </Field>
        <Field label="Statut" error={errors.status}>
          <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as PubStatus })}>
            {(Object.keys(PUB_STATUS) as PubStatus[]).map((s) => <option key={s} value={s}>{PUB_STATUS[s]}</option>)}
          </Select>
        </Field>
        <Field label="Projet">
          <Select value={f.project_id} onChange={(e) => setF({ ...f, project_id: e.target.value })}>
            <option value="">Aucun</option>
            {projects?.map((p) => <option key={p.id} value={p.id}>{p.acronym || p.title}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Lien (DOI ou page)"><Input type="url" placeholder="https://" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
      <Field label="Résumé"><Textarea rows={3} value={f.abstract} onChange={(e) => setF({ ...f, abstract: e.target.value })} /></Field>
      <Field label="Auteurs du laboratoire" hint="La publication apparaîtra sur leur fiche">
        <MemberPicker options={(people ?? []).map((p) => ({ id: p.id, name: p.name, hint: p.position }))} value={f.lab_author_ids} onChange={(ids) => setF({ ...f, lab_author_ids: ids })} />
      </Field>
      <div className="flex items-center justify-between border-t border-line pt-4">
        {canDelete ? (
          <Button type="button" variant="danger" loading={remove.isPending} onClick={() => confirm("Supprimer définitivement cette publication ?") && remove.mutate(undefined)}>
            Supprimer
          </Button>
        ) : <span />}
        <div className="[&>div]:mt-0 [&>div]:border-0 [&>div]:pt-0">
          <FormActions onCancel={onDone} submitLabel={pub ? "Enregistrer" : "Déclarer"} loading={save.isPending} />
        </div>
      </div>
    </form>
  );
}
