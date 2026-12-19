import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge, Button, Empty, Field, FormActions, Input, Loading, Modal, PageHeader, SearchInput, Select, Tabs, Textarea } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { RESOURCE_KIND } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { Paginated, Resource } from "@/lib/types";

export default function Resources() {
  const { user, can } = useAuth();
  const [kind, setKind] = useState("");
  const [q, setQ] = useState("");
  const [adding, setAdding] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["resources", { kind, q }],
    queryFn: () => api.get<Paginated<Resource>>("/resources", { params: { kind: kind || undefined, q: q || undefined, per_page: 100 } }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
  const remove = useAction((id: number) => api.delete(`/resources/${id}`), { invalidate: [["resources"]], success: "Ressource retirée." });

  return (
    <>
      <PageHeader
        title="Ressources"
        description="Jeux de données, logiciels, guides et services partagés entre les membres."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setAdding(true)}>Partager une ressource</Button>}
      />
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <Tabs value={kind} onChange={setKind} items={[{ value: "", label: "Tout" }, ...Object.entries(RESOURCE_KIND).map(([k, v]) => ({ value: k, label: v }))]} />
        <SearchInput value={q} onChange={setQ} placeholder="Titre, mot-clé" />
      </div>
      {isLoading || !data ? (
        <Loading />
      ) : data.data.length === 0 ? (
        <div className="rounded-md border border-line bg-white"><Empty title="Aucune ressource ici">Partagez un jeu de données, un outil ou un guide utile au laboratoire.</Empty></div>
      ) : (
        <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line md:grid-cols-2 xl:grid-cols-3">
          {data.data.map((r) => (
            <article key={r.id} className="group flex flex-col bg-white p-5">
              <div className="flex items-start justify-between gap-2">
                <Badge>{RESOURCE_KIND[r.kind] ?? r.kind}</Badge>
                {(can("admin", "labhead") || r.added_by?.id === user?.id) && (
                  <button type="button" aria-label="Retirer" onClick={() => confirm(`Retirer « ${r.title} » ?`) && remove.mutate(r.id)} className="rounded p-1 text-ink-muted opacity-0 hover:text-brick focus:opacity-100 group-hover:opacity-100">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <h2 className="mt-3 font-serif text-[19px] leading-snug">{r.title}</h2>
              <p className="mt-1.5 flex-1 text-[14px] text-ink-soft">{r.description}</p>
              <div className="mt-4 flex flex-wrap gap-1">{r.tags.map((t) => <span key={t} className="text-[12px] text-slate-450">#{t}</span>)}</div>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-[13px] text-slate-450">
                <span>{r.added_by?.name}</span>
                {r.url && <a href={r.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-medium text-pine hover:underline">Ouvrir <ExternalLink className="h-3.5 w-3.5" /></a>}
              </div>
            </article>
          ))}
        </div>
      )}
      <Modal open={adding} onClose={() => setAdding(false)} title="Partager une ressource">
        {adding && <ResourceForm onDone={() => setAdding(false)} />}
      </Modal>
    </>
  );
}

function ResourceForm({ onDone }: { onDone: () => void }) {
  const [f, setF] = useState({ title: "", kind: "dataset", description: "", url: "", tags: "" });
  const save = useAction(() => api.post("/resources", f), { invalidate: [["resources"]], success: "Ressource partagée.", onSuccess: onDone });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(undefined); }} className="space-y-4">
      <Field label="Titre"><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Type">
        <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
          {Object.entries(RESOURCE_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Field>
      <Field label="Description"><Textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Field label="Lien"><Input type="url" placeholder="https://" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></Field>
      <Field label="Mots-clés" hint="Séparés par des virgules"><Input value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} /></Field>
      <FormActions onCancel={onDone} submitLabel="Partager" loading={save.isPending} />
    </form>
  );
}
