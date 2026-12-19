import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ProjectForm } from "@/components/forms/ProjectForm";
import { ProjectLine } from "@/components/ProjectLine";
import { Button, Empty, Loading, Modal, PageHeader, Pagination, SearchInput, Select, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { PROJECT_STATUS } from "@/lib/format";
import { useTeams } from "@/lib/hooks";
import type { Paginated, Project, ProjectStatus } from "@/lib/types";

type Scope = "all" | "mine";

export default function Projects() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const [scope, setScope] = useState<Scope>("all");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const team = params.get("team") ?? "";
  const { data: teams } = useTeams();

  const { data, isLoading } = useQuery({
    queryKey: ["projects", { scope, q, status, team, page }],
    queryFn: () =>
      api
        .get<Paginated<Project>>("/projects", {
          params: { mine: scope === "mine" || undefined, q: q || undefined, status: status || undefined, team_id: team || undefined, page, per_page: 12 },
        })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        title="Projets de recherche"
        description="Les projets du laboratoire, leur avancement, leurs jalons et leurs dépenses."
        actions={
          can("admin", "labhead", "researcher", "teacher") && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setCreating(true)}>
              Nouveau projet
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <Tabs<Scope>
          value={scope}
          onChange={(v) => { setScope(v); setPage(1); }}
          items={[{ value: "all", label: "Tous les projets" }, { value: "mine", label: "Mes projets" }]}
        />
        <div className="flex flex-wrap gap-2">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Titre, acronyme, mot-clé" />
          <Select className="w-auto" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Statut">
            <option value="">Tous les statuts</option>
            {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((s) => (
              <option key={s} value={s}>{PROJECT_STATUS[s]}</option>
            ))}
          </Select>
          <Select
            className="w-auto"
            value={team}
            onChange={(e) => { setParams(e.target.value ? { team: e.target.value } : {}); setPage(1); }}
            aria-label="Équipe"
          >
            <option value="">Toutes les équipes</option>
            {teams?.map((t) => (
              <option key={t.id} value={t.id}>{t.acronym}</option>
            ))}
          </Select>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-white">
        {isLoading || !data ? (
          <Loading />
        ) : data.data.length === 0 ? (
          <Empty
            title={scope === "mine" ? "Vous ne participez à aucun projet" : "Aucun projet ne correspond"}
            action={can("admin", "labhead", "researcher", "teacher") && <Button variant="secondary" onClick={() => setCreating(true)}>Créer un projet</Button>}
          >
            Retirez un filtre ou créez un projet.
          </Empty>
        ) : (
          <ul className="divide-y divide-line">
            {data.data.map((p) => (
              <li key={p.id}><ProjectLine project={p} /></li>
            ))}
          </ul>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>

      <Modal open={creating} onClose={() => setCreating(false)} title="Nouveau projet" wide>
        {creating && <ProjectForm project={null} onDone={() => setCreating(false)} />}
      </Modal>
    </>
  );
}
