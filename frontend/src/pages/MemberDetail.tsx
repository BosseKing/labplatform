import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Mail, MapPin, Phone } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { ProjectLine } from "@/components/ProjectLine";
import { Avatar, Badge, Empty, Loading, Section } from "@/components/ui";
import { api } from "@/lib/api";
import { fmtDate, PUB_STATUS, ROLE_LABELS } from "@/lib/format";
import type { Paginated, Project, Publication, User } from "@/lib/types";

export default function MemberDetail() {
  const { id } = useParams();
  const { data: user, isLoading } = useQuery({
    queryKey: ["member", id],
    queryFn: () => api.get<User>(`/users/${id}`).then((r) => r.data),
  });
  const { data: pubs } = useQuery({
    queryKey: ["publications", { author: id }],
    queryFn: () => api.get<Paginated<Publication>>("/publications", { params: { author_id: id, per_page: 50 } }).then((r) => r.data.data),
  });
  const { data: projects } = useQuery({
    queryKey: ["projects", { member: id }],
    queryFn: () => api.get<Paginated<Project>>("/projects", { params: { per_page: 100 } }).then((r) => r.data.data),
    select: (all) => all.filter((p) => p.member_ids.includes(Number(id)) || p.lead?.id === Number(id)),
  });

  if (isLoading || !user) return <Loading />;

  return (
    <>
      <Link to="/membres" className="mb-4 inline-flex items-center gap-1.5 text-[14px] text-slate-450 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Annuaire
      </Link>
      <header className="mb-8 flex flex-wrap items-start gap-5 border-b border-line pb-6">
        <Avatar first={user.first_name} last={user.last_name} size={72} />
        <div className="min-w-0 flex-1">
          <h1 className="font-serif text-[34px] font-medium leading-tight">{user.name}</h1>
          <p className="text-[15px] text-ink-soft">
            {user.position || ROLE_LABELS[user.role]}
            {user.team && <> · {user.team.name}</>}
          </p>
          {!user.is_active && <Badge className="mt-2">Compte inactif</Badge>}
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-slate-450">
            <a href={`mailto:${user.email}`} className="inline-flex items-center gap-1.5 hover:text-pine">
              <Mail className="h-4 w-4" /> {user.email}
            </a>
            {user.office && (
              <span className="inline-flex items-center gap-1.5"><MapPin className="h-4 w-4" /> Bureau {user.office}</span>
            )}
            {user.phone && (
              <span className="inline-flex items-center gap-1.5"><Phone className="h-4 w-4" /> {user.phone}</span>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-6">
          <Section title="Publications">
            {pubs?.length ? (
              <ul className="divide-y divide-line">
                {pubs.map((p) => (
                  <li key={p.id} className="px-5 py-3">
                    <p className="font-serif text-[16px] leading-snug">{p.title}</p>
                    <p className="mt-0.5 text-[13px] text-slate-450">
                      {p.authors} · {p.venue || "Sans support"} {p.year ? `(${p.year})` : ""}
                      {p.status !== "published" && <Badge tone="amber" className="ml-2">{PUB_STATUS[p.status]}</Badge>}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty title="Aucune publication" />
            )}
          </Section>
          <Section title="Projets">
            {projects?.length ? (
              <ul className="divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id}><ProjectLine project={p} /></li>
                ))}
              </ul>
            ) : (
              <Empty title="Aucun projet" />
            )}
          </Section>
        </div>
        <aside className="space-y-6">
          {user.bio && (
            <div>
              <h2 className="mb-1.5 text-[14px] font-semibold">Présentation</h2>
              <p className="text-[14px] text-ink-soft">{user.bio}</p>
            </div>
          )}
          {user.research_interests.length > 0 && (
            <div>
              <h2 className="mb-2 text-[14px] font-semibold">Thèmes de recherche</h2>
              <div className="flex flex-wrap gap-1.5">
                {user.research_interests.map((t) => (
                  <Badge key={t}>{t}</Badge>
                ))}
              </div>
            </div>
          )}
          <div>
            <h2 className="mb-1.5 text-[14px] font-semibold">Au laboratoire depuis</h2>
            <p className="text-[14px] text-ink-soft">{fmtDate(user.joined_at)}</p>
          </div>
        </aside>
      </div>
    </>
  );
}
