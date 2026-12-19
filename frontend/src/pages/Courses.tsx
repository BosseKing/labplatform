import { useQuery } from "@tanstack/react-query";
import { Clock, MapPin, Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Avatar, Button, Empty, Field, FormActions, Input, Loading, MemberPicker, Modal, PageHeader, Select, Tabs, Textarea } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { useAction, useDirectory, useRooms } from "@/lib/hooks";
import type { Course } from "@/lib/types";

export default function Courses() {
  const { can } = useAuth();
  const [scope, setScope] = useState<"all" | "mine">(can("teacher", "student") ? "mine" : "all");
  const [open, setOpen] = useState<number | null>(null);
  const [editing, setEditing] = useState<Course | "new" | null>(null);
  const { data, isLoading } = useQuery({
    queryKey: ["courses", scope],
    queryFn: () => api.get<{ data: Course[] }>("/courses", { params: { mine: scope === "mine" || undefined } }).then((r) => r.data.data),
  });

  const bySemester = (data ?? []).reduce<Record<string, Course[]>>((acc, c) => ((acc[c.semester] ??= []).push(c), acc), {});

  return (
    <>
      <PageHeader
        title="Enseignement"
        description="Les cours assurés par les membres du laboratoire, en mastère de recherche et en doctorat."
        actions={can("admin", "labhead", "teacher") && <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>Nouveau cours</Button>}
      />
      <div className="mb-5">
        <Tabs value={scope} onChange={setScope} items={[{ value: "mine", label: "Mes cours" }, { value: "all", label: "Tous les cours" }]} />
      </div>
      {isLoading ? (
        <Loading />
      ) : !data?.length ? (
        <div className="rounded-md border border-line bg-white"><Empty title={scope === "mine" ? "Aucun cours vous concerne" : "Aucun cours"} /></div>
      ) : (
        <div className="space-y-8">
          {Object.entries(bySemester).map(([sem, courses]) => (
            <section key={sem}>
              <h2 className="mb-3 font-serif text-[20px]">Semestre {sem.replace("S", "")}</h2>
              <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2">
                {courses.map((c) => (
                  <button key={c.id} type="button" onClick={() => setOpen(c.id)} className="bg-white p-5 text-left transition-colors hover:bg-paper">
                    <p className="text-[12px] font-semibold tracking-wide text-pine-dark">{c.code} · {c.level}</p>
                    <p className="mt-1 font-serif text-[19px] leading-snug">{c.title}</p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-slate-450">
                      <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5" /> {c.schedule || "Horaire à définir"} · {c.hours} h</span>
                      {c.room && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {c.room.name}</span>}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[13px]">
                      <span className="flex items-center gap-2">
                        {c.teacher && <Avatar first={c.teacher.first_name} last={c.teacher.last_name} size={22} />}
                        {c.teacher?.name}
                      </span>
                      <span className="text-slate-450 tabular">{c.student_count} étudiants</span>
                    </div>
                  </button>
                ))}
                {courses.length % 2 === 1 && <div className="hidden bg-white sm:block" aria-hidden />}
              </div>
            </section>
          ))}
        </div>
      )}
      <Modal open={open !== null} onClose={() => setOpen(null)} title="Cours" wide>
        {open !== null && <CourseDetail id={open} onEdit={(c) => { setOpen(null); setEditing(c); }} />}
      </Modal>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Nouveau cours" : "Modifier le cours"} wide>
        {editing !== null && <CourseForm course={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function CourseDetail({ id, onEdit }: { id: number; onEdit: (c: Course) => void }) {
  const { data: c } = useQuery({ queryKey: ["course", id], queryFn: () => api.get<Course>(`/courses/${id}`).then((r) => r.data) });
  if (!c) return <Loading />;
  return (
    <div className="space-y-4">
      <div>
        <p className="text-[12px] font-semibold tracking-wide text-pine-dark">{c.code} · {c.level} · {c.semester}</p>
        <p className="mt-1 font-serif text-[24px] leading-snug">{c.title}</p>
        <p className="mt-2 text-[15px] text-ink-soft">{c.description}</p>
      </div>
      <dl className="grid grid-cols-3 gap-3 text-[14px]">
        <div><dt className="text-[12px] text-slate-450">Enseignant</dt><dd>{c.teacher?.name ?? "—"}</dd></div>
        <div><dt className="text-[12px] text-slate-450">Horaire</dt><dd>{c.schedule || "—"}</dd></div>
        <div><dt className="text-[12px] text-slate-450">Volume</dt><dd>{c.hours} h</dd></div>
      </dl>
      <div>
        <p className="mb-2 text-[13px] font-medium text-ink-soft">Étudiants inscrits ({c.students?.length ?? 0})</p>
        <ul className="grid gap-1 sm:grid-cols-2">
          {c.students?.map((s) => (
            <li key={s.id} className="flex items-center gap-2 text-[14px]"><Avatar first={s.first_name} last={s.last_name} size={24} /> {s.name}</li>
          ))}
        </ul>
      </div>
      {c.can_edit && <div className="flex justify-end border-t border-line pt-4"><Button variant="secondary" onClick={() => onEdit(c)}>Modifier</Button></div>}
    </div>
  );
}

function CourseForm({ course, onDone }: { course: Course | null; onDone: () => void }) {
  const { can } = useAuth();
  const { data: people } = useDirectory();
  const { data: rooms } = useRooms();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({
    code: course?.code ?? "", title: course?.title ?? "", level: course?.level ?? "Mastère de recherche (M1)", semester: course?.semester ?? "S1",
    hours: course?.hours ?? 21, schedule: course?.schedule ?? "", description: course?.description ?? "",
    teacher_id: course?.teacher?.id ? String(course.teacher.id) : "", room_id: course?.room?.id ? String(course.room.id) : "",
    student_ids: course?.student_ids ?? [],
  });
  const save = useAction((p: Record<string, unknown>) => (course ? api.patch(`/courses/${course.id}`, p) : api.post("/courses", p)), {
    invalidate: [["courses"], ["course"], ["dashboard"]], success: course ? "Cours mis à jour." : "Cours créé.", onSuccess: onDone,
  });
  const remove = useAction(() => api.delete(`/courses/${course!.id}`), { invalidate: [["courses"], ["dashboard"]], success: "Cours supprimé.", onSuccess: onDone });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    const p: Record<string, unknown> = { ...f, room_id: f.room_id ? Number(f.room_id) : null };
    if (can("admin", "labhead") && f.teacher_id) p.teacher_id = Number(f.teacher_id);
    else delete p.teacher_id;
    save.mutate(p, { onError: (err) => setErrors(fieldErrors(err)) });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <Field label="Code" error={errors.code}><Input required value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></Field>
        <Field label="Intitulé" error={errors.title}><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Niveau"><Input value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} /></Field>
        <Field label="Semestre"><Select value={f.semester} onChange={(e) => setF({ ...f, semester: e.target.value })}><option>S1</option><option>S2</option></Select></Field>
        <Field label="Volume horaire"><Input type="number" min={0} value={f.hours} onChange={(e) => setF({ ...f, hours: Number(e.target.value) })} /></Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Horaire"><Input placeholder="Lundi 9h-12h" value={f.schedule} onChange={(e) => setF({ ...f, schedule: e.target.value })} /></Field>
        <Field label="Salle">
          <Select value={f.room_id} onChange={(e) => setF({ ...f, room_id: e.target.value })}>
            <option value="">Aucune</option>
            {rooms?.filter((r) => r.kind !== "equipment").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        </Field>
      </div>
      {can("admin", "labhead") && (
        <Field label="Enseignant">
          <Select value={f.teacher_id} onChange={(e) => setF({ ...f, teacher_id: e.target.value })}>
            <option value="">Moi</option>
            {people?.filter((p) => ["teacher", "researcher", "labhead"].includes(p.role)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
      )}
      <Field label="Description"><Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Field label="Étudiants inscrits">
        <MemberPicker options={(people ?? []).filter((p) => p.role === "student").map((p) => ({ id: p.id, name: p.name, hint: p.position }))} value={f.student_ids} onChange={(ids) => setF({ ...f, student_ids: ids })} />
      </Field>
      <div className="flex items-center justify-between border-t border-line pt-4">
        {course ? <Button type="button" variant="danger" loading={remove.isPending} onClick={() => confirm("Supprimer ce cours ?") && remove.mutate(undefined)}>Supprimer</Button> : <span />}
        <div className="[&>div]:mt-0 [&>div]:border-0 [&>div]:pt-0"><FormActions onCancel={onDone} submitLabel={course ? "Enregistrer" : "Créer le cours"} loading={save.isPending} /></div>
      </div>
    </form>
  );
}
