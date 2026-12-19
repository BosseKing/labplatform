import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Plus, Users } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { Badge, Button, Checkbox, Empty, ErrorNote, Field, FormActions, Input, Loading, Modal, PageHeader, Select, Tabs, Textarea, cn } from "@/components/ui";
import { api, errorMessage, fieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { RESERVATION_STATUS, ROOM_KIND, fmtRange, fmtTime, toLocalInput } from "@/lib/format";
import { useAction, useRooms } from "@/lib/hooks";
import type { Reservation, ReservationStatus, Room } from "@/lib/types";

type Tab = "planning" | "mine" | "pending" | "rooms";
const stTone: Record<ReservationStatus, "pine" | "amber" | "brick" | "neutral"> = { approved: "pine", pending: "amber", rejected: "brick", cancelled: "neutral" };

function monday(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}
const iso = (d: Date) => toLocalInput(d);

export default function Rooms() {
  const { can } = useAuth();
  const approver = can("admin", "labhead", "secretary");
  const [tab, setTab] = useState<Tab>("planning");
  const [booking, setBooking] = useState<{ room?: Room; start?: Date } | null>(null);
  const [editingRoom, setEditingRoom] = useState<Room | "new" | null>(null);

  const tabs: { value: Tab; label: string }[] = [
    { value: "planning", label: "Planning de la semaine" },
    { value: "mine", label: "Mes réservations" },
    ...(approver ? [{ value: "pending" as Tab, label: "À valider" }] : []),
    ...(can("admin", "secretary") ? [{ value: "rooms" as Tab, label: "Salles et équipements" }] : []),
  ];

  return (
    <>
      <PageHeader
        title="Salles et réservations"
        description="Réservez une salle, la plateforme IoT ou un créneau sur le serveur de calcul."
        actions={<Button icon={<Plus className="h-4 w-4" />} onClick={() => setBooking({})}>Réserver</Button>}
      />
      <div className="mb-5"><Tabs value={tab} onChange={setTab} items={tabs} /></div>
      {tab === "planning" && <WeekPlanning onBook={(room, start) => setBooking({ room, start })} />}
      {tab === "mine" && <ReservationList scope="mine" />}
      {tab === "pending" && <ReservationList scope="pending" />}
      {tab === "rooms" && <RoomAdmin onEdit={setEditingRoom} />}

      <Modal open={booking !== null} onClose={() => setBooking(null)} title="Nouvelle réservation" description={approver ? "Vos réservations sont validées immédiatement." : "Le secrétariat valide votre demande."}>
        {booking && <BookingForm room={booking.room} start={booking.start} onDone={() => setBooking(null)} />}
      </Modal>
      <Modal open={editingRoom !== null} onClose={() => setEditingRoom(null)} title={editingRoom === "new" ? "Nouvelle salle" : "Modifier la salle"}>
        {editingRoom !== null && <RoomForm room={editingRoom === "new" ? null : editingRoom} onDone={() => setEditingRoom(null)} />}
      </Modal>
    </>
  );
}

function WeekPlanning({ onBook }: { onBook: (room: Room, start: Date) => void }) {
  const [week, setWeek] = useState(() => monday(new Date()));
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => new Date(week.getTime() + i * 864e5)), [week]);
  const end = new Date(week.getTime() + 7 * 864e5);
  const { data: rooms } = useRooms();
  const { data: res, isLoading } = useQuery({
    queryKey: ["reservations", "week", week.toISOString()],
    queryFn: () => api.get<{ data: Reservation[] }>("/reservations", { params: { scope: "all", from: iso(week), to: iso(end) } }).then((r) => r.data.data),
  });
  const today = new Date().toDateString();
  const dayFmt = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric" });
  const rangeFmt = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long" });

  return (
    <div className="overflow-hidden rounded-md border border-line bg-white">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
        <p className="font-serif text-[18px]">
          {rangeFmt.format(days[0])} – {rangeFmt.format(days[6])}
        </p>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onClick={() => setWeek(monday(new Date()))}>Cette semaine</Button>
          <Button size="sm" variant="secondary" aria-label="Semaine précédente" onClick={() => setWeek(new Date(week.getTime() - 7 * 864e5))} icon={<ChevronLeft className="h-4 w-4" />} />
          <Button size="sm" variant="secondary" aria-label="Semaine suivante" onClick={() => setWeek(new Date(week.getTime() + 7 * 864e5))} icon={<ChevronRight className="h-4 w-4" />} />
        </div>
      </div>
      {isLoading || !rooms ? (
        <Loading />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] table-fixed border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="w-[190px] border-b border-line px-4 py-2 text-left font-normal text-slate-450">Salle</th>
                {days.map((d) => (
                  <th key={d.toISOString()} className={cn("border-b border-l border-line px-2 py-2 text-left font-normal first-letter:uppercase", d.toDateString() === today ? "bg-pine-light/60 font-medium text-pine-dark" : "text-slate-450")}>
                    {dayFmt.format(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rooms.map((room) => (
                <tr key={room.id} className="align-top">
                  <th scope="row" className="border-b border-line px-4 py-3 text-left font-normal">
                    <span className="block text-[14px] font-medium text-ink">{room.name}</span>
                    <span className="mt-0.5 flex items-center gap-1 text-[12px] text-slate-450">
                      <Users className="h-3 w-3" /> {room.capacity} · {ROOM_KIND[room.kind]}
                    </span>
                  </th>
                  {days.map((d) => {
                    const items = (res ?? []).filter((r) => r.room.id === room.id && new Date(r.starts_at).toDateString() === d.toDateString() && r.status !== "rejected" && r.status !== "cancelled");
                    const start = new Date(d);
                    start.setHours(9);
                    return (
                      <td key={d.toISOString()} className="group h-[84px] border-b border-l border-line p-1.5">
                        <div className="flex h-full flex-col gap-1">
                          {items.map((r) => (
                            <div
                              key={r.id}
                              title={`${r.purpose} · ${r.user.name}`}
                              className={cn(
                                "rounded border-l-2 px-1.5 py-1 leading-tight",
                                r.status === "approved" ? "border-pine bg-pine-light text-pine-dark" : "border-amber bg-amber-light text-[#7A5206]",
                              )}
                            >
                              <span className="block tabular">{fmtTime(r.starts_at)}–{fmtTime(r.ends_at)}</span>
                              <span className="block truncate opacity-80">{r.purpose}</span>
                            </div>
                          ))}
                          {room.is_available && (
                            <button
                              type="button"
                              onClick={() => onBook(room, start)}
                              className="mt-auto rounded py-0.5 text-[12px] text-slate-450 opacity-0 hover:bg-paper hover:text-ink focus:opacity-100 group-hover:opacity-100"
                            >
                              + Réserver
                            </button>
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="flex gap-4 border-t border-line px-5 py-2.5 text-[12px] text-slate-450">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-pine" /> Validée</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber" /> En attente</span>
      </p>
    </div>
  );
}

function ReservationList({ scope }: { scope: "mine" | "pending" }) {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["reservations", scope],
    queryFn: () =>
      api.get<{ data: Reservation[] }>("/reservations", { params: scope === "pending" ? { scope: "all", status: "pending" } : {} }).then((r) => r.data.data),
  });
  const decide = useAction(({ id, status }: { id: number; status: ReservationStatus }) => api.patch(`/reservations/${id}`, { status }), {
    invalidate: [["reservations"], ["dashboard"]],
    success: "C'est enregistré.",
  });
  const items = scope === "mine" ? [...(data ?? [])].reverse() : data ?? [];

  return (
    <div className="overflow-hidden rounded-md border border-line bg-white">
      {isLoading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Empty title={scope === "pending" ? "Aucune demande à valider" : "Vous n'avez aucune réservation"} />
      ) : (
        <ul className="divide-y divide-line">
          {items.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <div className="min-w-0">
                <p className="text-[14px] font-medium">
                  {r.room.name}
                  {scope === "pending" && <span className="font-normal text-slate-450"> · {r.user.name}</span>}
                </p>
                <p className="text-[13px] text-slate-450">{fmtRange(r.starts_at, r.ends_at)} · {r.purpose}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={stTone[r.status]}>{RESERVATION_STATUS[r.status]}</Badge>
                {scope === "pending" ? (
                  <>
                    <Button size="sm" variant="secondary" onClick={() => decide.mutate({ id: r.id, status: "rejected" })}>Refuser</Button>
                    <Button size="sm" onClick={() => decide.mutate({ id: r.id, status: "approved" })}>Valider</Button>
                  </>
                ) : (
                  r.user.id === user?.id && ["pending", "approved"].includes(r.status) && new Date(r.ends_at) > new Date() && (
                    <Button size="sm" variant="ghost" onClick={() => confirm("Annuler cette réservation ?") && decide.mutate({ id: r.id, status: "cancelled" })}>Annuler</Button>
                  )
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function BookingForm({ room, start, onDone }: { room?: Room; start?: Date; onDone: () => void }) {
  const { data: rooms } = useRooms();
  const s = start ?? (() => { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(9, 0, 0, 0); return d; })();
  const [f, setF] = useState({ room_id: room ? String(room.id) : "", purpose: "", starts_at: toLocalInput(s), ends_at: toLocalInput(new Date(s.getTime() + 2 * 3600e3)) });
  const [error, setError] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useAction(() => api.post("/reservations", { ...f, room_id: Number(f.room_id) }), {
    invalidate: [["reservations"], ["dashboard"]],
    success: "Réservation enregistrée.",
    onSuccess: onDone,
    silentError: true,
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    save.mutate(undefined, { onError: (err) => { setError(errorMessage(err)); setErrors(fieldErrors(err)); } });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}
      <Field label="Salle ou équipement">
        <Select required value={f.room_id} onChange={(e) => setF({ ...f, room_id: e.target.value })}>
          <option value="" disabled>Choisir</option>
          {rooms?.filter((r) => r.is_available).map((r) => <option key={r.id} value={r.id}>{r.name} · {r.capacity} places</option>)}
        </Select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Début" error={errors.starts_at}><Input required type="datetime-local" value={f.starts_at} onChange={(e) => setF({ ...f, starts_at: e.target.value })} /></Field>
        <Field label="Fin" error={errors.ends_at}><Input required type="datetime-local" value={f.ends_at} onChange={(e) => setF({ ...f, ends_at: e.target.value })} /></Field>
      </div>
      <Field label="Objet"><Input required placeholder="Réunion d'équipe, entraînement d'un modèle…" value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} /></Field>
      <FormActions onCancel={onDone} submitLabel="Réserver" loading={save.isPending} />
    </form>
  );
}

function RoomAdmin({ onEdit }: { onEdit: (r: Room | "new") => void }) {
  const { data: rooms, isLoading } = useRooms();
  return (
    <div className="overflow-hidden rounded-md border border-line bg-white">
      <div className="flex justify-end border-b border-line px-5 py-3">
        <Button size="sm" variant="secondary" icon={<Plus className="h-3.5 w-3.5" />} onClick={() => onEdit("new")}>Ajouter une salle</Button>
      </div>
      {isLoading ? <Loading /> : (
        <table className="w-full text-[14px]">
          <thead>
            <tr className="border-b border-line text-left text-[13px] text-slate-450">
              <th className="px-5 py-2 font-normal">Nom</th><th className="px-3 py-2 font-normal">Type</th><th className="px-3 py-2 font-normal">Capacité</th><th className="px-3 py-2 font-normal">Équipement</th><th />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rooms?.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-3"><span className="font-medium">{r.name}</span><span className="block text-[12px] text-slate-450">{r.location}</span></td>
                <td className="px-3 py-3">{ROOM_KIND[r.kind]}</td>
                <td className="px-3 py-3 tabular">{r.capacity}</td>
                <td className="px-3 py-3 text-slate-450">{r.equipment.join(", ")}</td>
                <td className="px-5 py-3 text-right">
                  {!r.is_available && <Badge tone="brick" className="mr-2">Indisponible</Badge>}
                  <Button size="sm" variant="ghost" onClick={() => onEdit(r)}>Modifier</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function RoomForm({ room, onDone }: { room: Room | null; onDone: () => void }) {
  const [f, setF] = useState({
    name: room?.name ?? "", kind: room?.kind ?? "meeting", capacity: room?.capacity ?? 10, location: room?.location ?? "",
    equipment: room?.equipment.join(", ") ?? "", is_available: room?.is_available ?? true,
  });
  const save = useAction((p: Record<string, unknown>) => (room ? api.patch(`/rooms/${room.id}`, p) : api.post("/rooms", p)), {
    invalidate: [["rooms"]], success: room ? "Salle mise à jour." : "Salle ajoutée.", onSuccess: onDone,
  });
  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(f); }} className="space-y-4">
      <Field label="Nom"><Input required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">
          <Select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Room["kind"] })}>
            {Object.entries(ROOM_KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </Field>
        <Field label="Capacité"><Input type="number" min={0} value={f.capacity} onChange={(e) => setF({ ...f, capacity: Number(e.target.value) })} /></Field>
      </div>
      <Field label="Emplacement"><Input value={f.location} onChange={(e) => setF({ ...f, location: e.target.value })} /></Field>
      <Field label="Équipement" hint="Séparé par des virgules"><Textarea rows={2} value={f.equipment} onChange={(e) => setF({ ...f, equipment: e.target.value })} /></Field>
      <Checkbox label="Disponible à la réservation" checked={f.is_available} onChange={(e) => setF({ ...f, is_available: e.target.checked })} />
      <FormActions onCancel={onDone} submitLabel={room ? "Enregistrer" : "Ajouter"} loading={save.isPending} />
    </form>
  );
}
