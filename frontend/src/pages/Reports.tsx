import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { BarList, ColumnChart } from "@/components/Charts";
import { useLab } from "@/components/Layout";
import { Button, Loading, PageHeader, Section } from "@/components/ui";
import { api } from "@/lib/api";
import { EVENT_TYPE, PROJECT_STATUS, PUB_TYPE, ROLE_LABELS } from "@/lib/format";
import type { EventType, ProjectStatus, PubType, Role } from "@/lib/types";

interface ReportData {
  publications_by_year: { year: number; count: number }[];
  publications_by_type: { type: PubType; count: number }[];
  teams: { id: number; name: string; acronym: string; members: number; projects: number; publications: number }[];
  members_by_role: { role: Role; count: number }[];
  projects_by_status: { status: ProjectStatus; count: number }[];
  events_by_type: { type: EventType; count: number }[];
  totals: { members: number; projects: number; publications: number; events: number };
}

export default function Reports() {
  const { data: lab } = useLab();
  const { data: r, isLoading } = useQuery({ queryKey: ["reports"], queryFn: () => api.get<ReportData>("/reports").then((x) => x.data) });

  return (
    <>
      <PageHeader
        title="Rapport d'activité"
        description={`Indicateurs du ${lab?.name ?? "laboratoire"} pour l'année ${lab?.academic_year ?? ""}, prêts à être imprimés.`}
        actions={<Button variant="secondary" icon={<Printer className="h-4 w-4" />} onClick={() => window.print()}>Imprimer</Button>}
      />
      {isLoading || !r ? (
        <Loading />
      ) : (
        <div className="space-y-6">
          <dl className="grid grid-cols-2 overflow-hidden rounded-md border border-line bg-white sm:grid-cols-4">
            {[
              ["Membres actifs", r.totals.members],
              ["Projets", r.totals.projects],
              ["Publications parues", r.totals.publications],
              ["Événements organisés", r.totals.events],
            ].map(([l, v], i) => (
              <div key={l} className={`px-5 py-4 ${i ? "border-l border-line" : ""} ${i === 2 ? "max-sm:border-l-0 max-sm:border-t" : ""} ${i === 3 ? "max-sm:border-t" : ""}`}>
                <dt className="text-[13px] text-slate-450">{l}</dt>
                <dd className="mt-1 font-serif text-[32px] leading-none tabular">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
            <Section title="Publications parues par année">
              <ColumnChart label="Publications parues par année" data={r.publications_by_year.map((p) => ({ label: String(p.year), value: p.count }))} />
            </Section>
            <Section title="Par type de publication">
              <BarList label="Publications par type" data={r.publications_by_type.map((p) => ({ label: PUB_TYPE[p.type] ?? p.type, value: p.count }))} />
            </Section>
          </div>

          <Section title="Équipes">
            <table className="w-full text-[14px]">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-slate-450">
                  <th className="px-5 py-2 font-normal">Équipe</th>
                  <th className="px-3 py-2 text-right font-normal">Membres</th>
                  <th className="px-3 py-2 text-right font-normal">Projets</th>
                  <th className="px-5 py-2 text-right font-normal">Publications</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {r.teams.map((t) => (
                  <tr key={t.id}>
                    <td className="px-5 py-3"><span className="font-semibold">{t.acronym}</span> <span className="text-slate-450">{t.name}</span></td>
                    <td className="px-3 py-3 text-right tabular">{t.members}</td>
                    <td className="px-3 py-3 text-right tabular">{t.projects}</td>
                    <td className="px-5 py-3 text-right tabular">{t.publications}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <div className="grid gap-6 lg:grid-cols-3">
            <Section title="Membres par rôle">
              <BarList label="Membres par rôle" data={r.members_by_role.map((m) => ({ label: ROLE_LABELS[m.role], value: m.count }))} />
            </Section>
            <Section title="Projets par statut">
              <BarList label="Projets par statut" data={r.projects_by_status.map((p) => ({ label: PROJECT_STATUS[p.status], value: p.count }))} />
            </Section>
            <Section title="Événements par type">
              <BarList label="Événements par type" data={r.events_by_type.map((e) => ({ label: EVENT_TYPE[e.type], value: e.count }))} />
            </Section>
          </div>
        </div>
      )}
    </>
  );
}
