import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Download, FileText, Lock, Trash2, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Badge, Button, Checkbox, Empty, ErrorNote, Field, FormActions, Input, Loading, Modal, PageHeader, Pagination, SearchInput, Select, Textarea } from "@/components/ui";
import { useToast } from "@/components/toast";
import { api, errorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { DOC_CATEGORY, fmtDate, fmtSize } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { LabDocument, Paginated } from "@/lib/types";

export default function Documents() {
  const { user, can } = useAuth();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [page, setPage] = useState(1);
  const [uploading, setUploading] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["documents", { q, category, page }],
    queryFn: () => api.get<Paginated<LabDocument>>("/documents", { params: { q: q || undefined, category: category || undefined, page, per_page: 20 } }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });
  const remove = useAction((id: number) => api.delete(`/documents/${id}`), { invalidate: [["documents"]], success: "Document supprimé." });

  const download = async (d: LabDocument) => {
    try {
      const r = await api.get(`/documents/${d.id}/download`, { responseType: "blob" });
      const url = URL.createObjectURL(r.data);
      const a = Object.assign(document.createElement("a"), { href: url, download: d.original_name ?? d.title });
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast(errorMessage(err), "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Documents"
        description="Règlements, procès-verbaux, rapports, conventions et modèles du laboratoire."
        actions={can("admin", "labhead", "secretary", "researcher", "teacher") && <Button icon={<Upload className="h-4 w-4" />} onClick={() => setUploading(true)}>Déposer un document</Button>}
      />
      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Rechercher un document" />
        <Select className="w-auto" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} aria-label="Catégorie">
          <option value="">Toutes les catégories</option>
          {Object.entries(DOC_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </div>
      <div className="overflow-hidden rounded-md border border-line bg-white">
        {isLoading || !data ? (
          <Loading />
        ) : data.data.length === 0 ? (
          <Empty title="Aucun document">Déposez le premier document de cette catégorie.</Empty>
        ) : (
          <ul className="divide-y divide-line">
            {data.data.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-4 px-5 py-3.5">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded bg-paper text-slate-450"><FileText className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-[14px] font-medium">
                    {d.title}
                    {d.is_restricted && <span title="Réservé à la direction et au secrétariat"><Lock className="h-3.5 w-3.5 text-amber" aria-label="Accès restreint" /></span>}
                  </p>
                  <p className="text-[13px] text-slate-450">
                    {d.uploaded_by?.name} · {fmtDate(d.created_at)}
                    {d.has_file && ` · ${d.original_name} (${fmtSize(d.size)})`}
                  </p>
                </div>
                <Badge>{DOC_CATEGORY[d.category] ?? d.category}</Badge>
                <div className="flex gap-1">
                  {d.has_file ? (
                    <Button size="sm" variant="secondary" icon={<Download className="h-3.5 w-3.5" />} onClick={() => download(d)}>Télécharger</Button>
                  ) : (
                    <span className="px-2 text-[12px] text-slate-450">Sans fichier</span>
                  )}
                  {(can("admin", "labhead", "secretary") || d.uploaded_by?.id === user?.id) && (
                    <Button size="sm" variant="ghost" aria-label="Supprimer" icon={<Trash2 className="h-4 w-4" />} onClick={() => confirm(`Supprimer « ${d.title} » ?`) && remove.mutate(d.id)} />
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>
      <Modal open={uploading} onClose={() => setUploading(false)} title="Déposer un document">
        {uploading && <UploadForm onDone={() => setUploading(false)} />}
      </Modal>
    </>
  );
}

function UploadForm({ onDone }: { onDone: () => void }) {
  const { can } = useAuth();
  const [f, setF] = useState({ title: "", category: "administratif", description: "", is_restricted: false });
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const save = useAction(
    () => {
      const fd = new FormData();
      Object.entries(f).forEach(([k, v]) => fd.append(k, String(v)));
      if (file) fd.append("file", file);
      return api.post("/documents", fd);
    },
    { invalidate: [["documents"], ["dashboard"]], success: "Document déposé.", onSuccess: onDone, silentError: true },
  );
  return (
    <form onSubmit={(e: FormEvent) => { e.preventDefault(); setError(""); save.mutate(undefined, { onError: (err) => setError(errorMessage(err)) }); }} className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      <Field label="Titre"><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      <Field label="Catégorie">
        <Select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
          {Object.entries(DOC_CATEGORY).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
      </Field>
      <Field label="Fichier" hint="PDF, Word, Excel, PowerPoint, image ou archive, 10 Mo maximum">
        <input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="field file:mr-3 file:rounded file:border-0 file:bg-paper file:px-3 file:py-1 file:text-[13px]" />
      </Field>
      <Field label="Description"><Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      {can("admin", "labhead", "secretary") && (
        <Checkbox label="Réservé à la direction et au secrétariat" checked={f.is_restricted} onChange={(e) => setF({ ...f, is_restricted: e.target.checked })} />
      )}
      <FormActions onCancel={onDone} submitLabel="Déposer" loading={save.isPending} />
    </form>
  );
}
