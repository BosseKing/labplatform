import { useQuery } from "@tanstack/react-query";
import { Pin } from "lucide-react";
import { Link } from "react-router-dom";
import { EventItem } from "@/components/EventItem";
import { ProjectLine } from "@/components/ProjectLine";
import { Badge, Button, Empty, Loading, PageHeader, Section } from "@/components/ui";
import { api } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { fmtDate, fmtRange, PUB_STATUS, relativeDays } from "@/lib/format";
import { useAction } from "@/lib/hooks";
import type { Announcement, Course, LabEvent, Milestone, Project, Publication, Reservation, Stat, Team, User } from "@/lib/types";

interface DashboardData {
  user: User;
  stats: Stat[];
  upcoming_events: LabEvent[];
  announcements: Announcement[];
  projects?: Project[];
  teams?: Team[];
  recent_users?: User[];
  pending_reservations?: Reservation[];
  courses?: Course[];
  publications?: Publication[];
  deadlines?: (Milestone & { project: string })[];
}

function greeting() {
  const h = new Date().getHours();
  return h < 18 ? "Bonjour" : "Bonsoir";
}

export default function Dashboard() {
  const me = useMe();
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get<DashboardData>("/dashboard").then((r) => r.data),
  });

  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());

  return (
    <>
      <PageHeader title={`${greeting()}, ${me.first_name}`} description={`Nous sommes le ${today}.`} />
      {isLoading || !data ? (
        <Loading />
      ) : (
        <>
          <dl className="mb-8 grid grid-cols-2 overflow-hidden rounded-md border border-line bg-white sm:grid-cols-4">
            {data.stats.map((s, i) => (
              <div key={s.key} className={`px-5 py-4 ${i > 0 ? "border-l border-line" : ""} ${i === 2 ? "max-sm:border-l-0 max-sm:border-t" : ""} ${i === 3 ? "max-sm:border-t" : ""}`}>
                <dt className="text-[13px] text-slate-450">{s.label}</dt>
                <dd className="mt-1 font-serif text-[32px] leading-none tabular">
                  {s.value}
                  {s.unit && <span className="ml-0.5 text-[20px] text-slate-450">{s.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="space-y-6">
              <RoleBlocks data={data} />
            </div>
            <div className="space-y-6">
              <Section
                title="À venir"
                action={
                  <Link to="/agenda" className="text-[13px] text-pine hover:underline">
                    Agenda complet
                  </Link>
                }
              >
                {data.upcoming_events.length ? (
                  <ul className="divide-y divide-line">
                    {data.upcoming_events.map((e) => (
                      <li key={e.id}>
                        <EventItem event={e} compact />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Empty title="Aucun événement prévu" />
                )}
              </Section>
              <Announcements items={data.announcements} />
            </div>
          </div>
        </>
      )}
    </>
  );
}

function RoleBlocks({ data }: { data: DashboardData }) {
  const me = useMe();
  return (
    <>
      {data.pending_reservations && <PendingReservations items={data.pending_reservations} />}

      {data.deadlines && (
        <Section title="Prochaines échéances de mes projets">
          {data.deadlines.length ? (
            <ul className="divide-y divide-line">
              {data.deadlines.map((m) => (
                <li key={m.id} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-[14px] font-medium">{m.title}</p>
                    <p className="text-[13px] text-slate-450">{m.project}</p>
                  </div>
                  {m.due_date && (
                    <span className="whitespace-nowrap text-[13px] text-slate-450">
                      {fmtDate(m.due_date)} · {relativeDays(m.due_date)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Aucune échéance en attente" />
          )}
        </Section>
      )}

      {data.projects && (
        <Section
          title={me.role === "admin" || me.role === "labhead" ? "Projets en cours" : "Mes projets"}
          action={
            <Link to="/projets" className="text-[13px] text-pine hover:underline">
              Tous les projets
            </Link>
          }
        >
          {data.projects.length ? (
            <ul className="divide-y divide-line">
              {data.projects.map((p) => (
                <li key={p.id}>
                  <ProjectLine project={p} />
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Aucun projet pour l'instant" />
          )}
        </Section>
      )}

      {data.courses && (
        <Section
          title="Mes cours"
          action={
            <Link to="/cours" className="text-[13px] text-pine hover:underline">
              Voir les cours
            </Link>
          }
        >
          {data.courses.length ? (
            <ul className="divide-y divide-line">
              {data.courses.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-4 px-5 py-3">
                  <div>
                    <p className="text-[14px] font-medium">{c.title}</p>
                    <p className="text-[13px] text-slate-450">
                      {c.code} · {c.level}
                    </p>
                  </div>
                  <span className="text-[13px] text-slate-450">{c.schedule}</span>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Aucun cours cette année" />
          )}
        </Section>
      )}

      {data.publications && (
        <Section
          title="Mes dernières publications"
          action={
            <Link to="/publications" className="text-[13px] text-pine hover:underline">
              Toutes les publications
            </Link>
          }
        >
          {data.publications.length ? (
            <ul className="divide-y divide-line">
              {data.publications.map((p) => (
                <li key={p.id} className="px-5 py-3">
                  <p className="font-serif text-[16px] leading-snug">{p.title}</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[13px] text-slate-450">
                    <span>
                      {p.venue || "Sans support"} {p.year ? `(${p.year})` : ""}
                    </span>
                    <Badge tone={p.status === "published" ? "pine" : p.status === "draft" ? "neutral" : "amber"}>
                      {PUB_STATUS[p.status]}
                    </Badge>
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title="Aucune publication enregistrée" />
          )}
        </Section>
      )}

      {data.teams && (
        <Section title="Équipes">
          <table className="w-full text-[14px]">
            <thead>
              <tr className="text-left text-[13px] text-slate-450">
                <th className="px-5 py-2 font-normal">Équipe</th>
                <th className="px-5 py-2 font-normal">Responsable</th>
                <th className="px-5 py-2 text-right font-normal">Membres</th>
                <th className="px-5 py-2 text-right font-normal">Projets</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line border-t border-line">
              {data.teams.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-2.5">
                    <span className="font-medium">{t.acronym}</span> <span className="text-slate-450">{t.name}</span>
                  </td>
                  <td className="px-5 py-2.5">{t.lead?.name ?? "—"}</td>
                  <td className="px-5 py-2.5 text-right tabular">{t.member_count}</td>
                  <td className="px-5 py-2.5 text-right tabular">{t.project_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>
      )}
    </>
  );
}

function PendingReservations({ items }: { items: Reservation[] }) {
  const decide = useAction(
    ({ id, status }: { id: number; status: "approved" | "rejected" }) => api.patch(`/reservations/${id}`, { status }),
    { invalidate: [["dashboard"], ["reservations"]], success: "Décision enregistrée." },
  );
  return (
    <Section
      title="Réservations à valider"
      action={
        <Link to="/salles" className="text-[13px] text-pine hover:underline">
          Planning des salles
        </Link>
      }
    >
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
              <div className="min-w-0">
                <p className="text-[14px] font-medium">
                  {r.room.name} <span className="font-normal text-slate-450">pour {r.user.name}</span>
                </p>
                <p className="text-[13px] text-slate-450">
                  {fmtRange(r.starts_at, r.ends_at)} · {r.purpose}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="secondary" onClick={() => decide.mutate({ id: r.id, status: "rejected" })}>
                  Refuser
                </Button>
                <Button size="sm" onClick={() => decide.mutate({ id: r.id, status: "approved" })}>
                  Valider
                </Button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Rien à valider">Toutes les demandes ont été traitées.</Empty>
      )}
    </Section>
  );
}

function Announcements({ items }: { items: Announcement[] }) {
  return (
    <Section title="Annonces">
      {items.length ? (
        <ul className="divide-y divide-line">
          {items.map((a) => (
            <li key={a.id} className="px-5 py-3.5">
              <p className="flex items-start gap-1.5 text-[14px] font-medium">
                {a.pinned && <Pin className="mt-1 h-3.5 w-3.5 shrink-0 text-amber" aria-label="Épinglée" />}
                {a.title}
              </p>
              {a.body && <p className="mt-1 text-[14px] text-ink-soft">{a.body}</p>}
              <p className="mt-1.5 text-[12px] text-slate-450">
                {a.author?.name} · {fmtDate(a.created_at)}
              </p>
            </li>
          ))}
        </ul>
      ) : (
        <Empty title="Aucune annonce" />
      )}
    </Section>
  );
}
