import { useQuery } from "@tanstack/react-query";
import { MapPin, Plus, User } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { EventItem } from "@/components/EventItem";
import { Badge, Button, Checkbox, Empty, Field, FormActions, Input, Loading, Modal, PageHeader, Select, Tabs, Textarea } from "@/components/ui";
import { api, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { EVENT_TYPE, fmtMonth, fmtRange, toLocalInput } from "@/lib/format";
import { useAction, useRooms } from "@/lib/hooks";
import type { EventType, LabEvent } from "@/lib/types";

export default function Agenda() {
  const { user, can } = useAuth();
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const [type, setType] = useState("");
  const [open, setOpen] = useState<LabEvent | null>(null);
  const [editing, setEditing] = useState<LabEvent | "new" | null>(null);
  const now = useMemo(() => new Date().toISOString().slice(0, 16), []);

  const { data, isLoading } = useQuery({
    queryKey: ["events", { when, type }],
    queryFn: () =>
      api
        .get<{ data: LabEvent[] }>("/events", { params: { [when === "upcoming" ? "from" : "to"]: now, type: type || undefined } })
        .then((r) => (when === "past" ? [...r.data.data].reverse() : r.data.data)),
  });

  const byMonth = useMemo(() => {
    const m = new Map<string, LabEvent[]>();
    data?.forEach((e) => {
      const k = fmtMonth(e.starts_at);
      m.set(k, [...(m.get(k) ?? []), e]);
    });
    return [...m.entries()];
  }, [data]);

  const mayEdit = (e: LabEvent) => can("admin", "labhead", "secretary") || e.organizer?.id === user?.id;

  return (
    <>
      <PageHeader
        title="Agenda"
        description="Séminaires, soutenances, ateliers et réunions du laboratoire."
        actions={
          can("admin", "labhead", "researcher", "teacher", "secretary") && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>Nouvel événement</Button>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Tabs value={when} onChange={setWhen} items={[{ value: "upcoming", label: "À venir" }, { value: "past", label: "Passés" }]} />
        <Select className="w-auto" value={type} onChange={(e) => setType(e.target.value)} aria-label="Type d'événement">
          <option value="">Tous les types</option>
          {(Object.keys(EVENT_TYPE) as EventType[]).map((t) => <option key={t} value={t}>{EVENT_TYPE[t]}</option>)}
        </Select>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-white">
        {isLoading ? (
          <Loading />
        ) : byMonth.length === 0 ? (
          <Empty title={when === "upcoming" ? "Rien de prévu pour l'instant" : "Aucun événement passé"} />
        ) : (
          byMonth.map(([month, events]) => (
            <section key={month}>
              <h2 className="border-b border-line bg-paper px-5 py-2 font-serif text-[18px] first-letter:uppercase">{month}</h2>
              <ul className="divide-y divide-line">
                {events.map((e) => (
                  <li key={e.id}><EventItem event={e} onClick={() => setOpen(e)} /></li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title ?? ""} description={open ? fmtRange(open.starts_at, open.ends_at) : ""}>
        {open && (
          <div className="space-y-4">
            <Badge>{EVENT_TYPE[open.type]}</Badge>
            <dl className="space-y-2 text-[14px]">
              {open.speaker && <div className="flex gap-2"><User className="mt-0.5 h-4 w-4 text-slate-450" /> <dd>{open.speaker}</dd></div>}
              {open.location && <div className="flex gap-2"><MapPin className="mt-0.5 h-4 w-4 text-slate-450" /> <dd>{open.location}</dd></div>}
            </dl>
            {open.description && <p className="text-[15px] text-ink-soft">{open.description}</p>}
            {open.organizer && <p className="text-[13px] text-slate-450">Organisé par {open.organizer.name}</p>}
            {mayEdit(open) && (
              <div className="flex justify-end border-t border-line pt-4">
                <Button variant="secondary" onClick={() => { setEditing(open); setOpen(null); }}>Modifier</Button>
              </div>
            )}
          </div>
        )}
      </Modal>
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === "new" ? "Nouvel événement" : "Modifier l'événement"} wide>
        {editing !== null && <EventForm event={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}

function EventForm({ event, onDone }: { event: LabEvent | null; onDone: () => void }) {
  const { data: rooms } = useRooms();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const start = new Date();
  start.setDate(start.getDate() + 7);
  start.setHours(14, 0, 0, 0);
  const end = new Date(start.getTime() + 2 * 3600e3);
  const [f, setF] = useState({
    title: event?.title ?? "",
    type: (event?.type ?? "seminar") as EventType,
    starts_at: event ? event.starts_at.slice(0, 16) : toLocalInput(start),
    ends_at: event ? event.ends_at.slice(0, 16) : toLocalInput(end),
    room_id: event?.room_id ? String(event.room_id) : "",
    location: event && !event.room_id ? event.location : "",
    speaker: event?.speaker ?? "",
    description: event?.description ?? "",
    is_public: event?.is_public ?? true,
  });
  const save = useAction(
    (p: Record<string, unknown>) => (event ? api.patch(`/events/${event.id}`, p) : api.post("/events", p)),
    { invalidate: [["events"], ["dashboard"]], success: event ? "Événement mis à jour." : "Événement ajouté à l'agenda.", onSuccess: onDone },
  );
  const remove = useAction(() => api.delete(`/events/${event!.id}`), { invalidate: [["events"], ["dashboard"]], success: "Événement supprimé.", onSuccess: onDone });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    save.mutate({ ...f, room_id: f.room_id ? Number(f.room_id) : null }, { onError: (err) => setErrors(fieldErrors(err)) });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_180px]">
        <Field label="Titre" error={errors.title}><Input required value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Type">
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as EventType })}>
            {(Object.keys(EVENT_TYPE) as EventType[]).map((t) => <option key={t} value={t}>{EVENT_TYPE[t]}</option>)}
          </Select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Début" error={errors.starts_at}><Input required type="datetime-local" value={f.starts_at} onChange={(e) => setF({ ...f, starts_at: e.target.value })} /></Field>
        <Field label="Fin" error={errors.ends_at}><Input required type="datetime-local" value={f.ends_at} onChange={(e) => setF({ ...f, ends_at: e.target.value })} /></Field>
        <Field label="Salle">
          <Select value={f.room_id} onChange={(e) => setF({ ...f, room_id: e.target.value })}>
            <option value="">Autre lieu</option>
            {rooms?.filter((r) => r.kind !== "equipment").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </Select>
        </Field>
        {!f.room_id && <Field label="Lieu"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>}
        <Field label="Intervenant"><Input value={f.speaker} onChange={(e) => setF({ ...f, speaker: e.target.value })} /></Field>
      </div>
      <Field label="Description"><Textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
      <Checkbox label="Ouvert à tous les membres" checked={f.is_public} onChange={(e) => setF({ ...f, is_public: e.target.checked })} />
      <div className="flex items-center justify-between border-t border-line pt-4">
        {event ? (
          <Button type="button" variant="danger" loading={remove.isPending} onClick={() => confirm("Supprimer cet événement de l'agenda ?") && remove.mutate(undefined)}>Supprimer</Button>
        ) : <span />}
        <div className="[&>div]:mt-0 [&>div]:border-0 [&>div]:pt-0">
          <FormActions onCancel={onDone} submitLabel={event ? "Enregistrer" : "Ajouter à l'agenda"} loading={save.isPending} />
        </div>
      </div>
    </form>
  );
}
