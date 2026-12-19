import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { MemberForm } from "@/components/forms/MemberForm";
import { Avatar, Badge, Button, Empty, Loading, Modal, PageHeader, Pagination, SearchInput, Select } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { useTeams } from "@/lib/hooks";
import type { Paginated, Role, User } from "@/lib/types";

export default function Members() {
  const { can } = useAuth();
  const [q, setQ] = useState("");
  const [role, setRole] = useState("");
  const [team, setTeam] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User | "new" | null>(null);
  const { data: teams } = useTeams();
  const isStaff = can("admin", "secretary");

  const { data, isLoading } = useQuery({
    queryKey: ["users", { q, role, team, page }],
    queryFn: () =>
      api
        .get<Paginated<User>>("/users", { params: { q: q || undefined, role: role || undefined, team_id: team || undefined, page, per_page: 15 } })
        .then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  return (
    <>
      <PageHeader
        title="Membres"
        description="L'annuaire du laboratoire : chercheurs, enseignants, doctorants et personnel."
        actions={
          isStaff && (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setEditing("new")}>
              Ajouter un membre
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-wrap gap-2">
        <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Rechercher un nom, un poste" />
        <Select className="w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filtrer par rôle">
          <option value="">Tous les rôles</option>
          {(Object.keys(ROLE_LABELS) as Role[]).map((r) => (
            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
          ))}
        </Select>
        <Select className="w-auto" value={team} onChange={(e) => { setTeam(e.target.value); setPage(1); }} aria-label="Filtrer par équipe">
          <option value="">Toutes les équipes</option>
          {teams?.map((t) => (
            <option key={t.id} value={t.id}>{t.name}</option>
          ))}
        </Select>
      </div>

      <div className="overflow-hidden rounded-md border border-line bg-white">
        {isLoading || !data ? (
          <Loading />
        ) : data.data.length === 0 ? (
          <Empty title="Aucun membre ne correspond">Essayez un autre nom ou retirez un filtre.</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[14px]">
              <thead>
                <tr className="border-b border-line text-left text-[13px] text-slate-450">
                  <th className="px-5 py-2.5 font-normal">Nom</th>
                  <th className="px-5 py-2.5 font-normal">Équipe</th>
                  <th className="px-5 py-2.5 font-normal">Bureau</th>
                  <th className="px-5 py-2.5 font-normal">Contact</th>
                  {isStaff && <th className="px-5 py-2.5"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.data.map((u) => (
                  <tr key={u.id} className={u.is_active ? "" : "text-slate-450"}>
                    <td className="px-5 py-3">
                      <Link to={`/membres/${u.id}`} className="flex items-center gap-3 hover:underline">
                        <Avatar first={u.first_name} last={u.last_name} />
                        <span>
                          <span className="block font-medium text-ink">{u.name}</span>
                          <span className="block text-[13px] text-slate-450">
                            {u.position || ROLE_LABELS[u.role]}
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="px-5 py-3">{u.team?.acronym ?? "—"}</td>
                    <td className="px-5 py-3">{u.office || "—"}</td>
                    <td className="px-5 py-3">
                      <a href={`mailto:${u.email}`} className="text-ink-soft hover:text-pine hover:underline">{u.email}</a>
                    </td>
                    {isStaff && (
                      <td className="px-5 py-3 text-right">
                        {!u.is_active && <Badge className="mr-2">Inactif</Badge>}
                        <Button size="sm" variant="ghost" onClick={() => setEditing(u)}>Modifier</Button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>

      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Nouveau membre" : "Modifier le membre"}
        wide
      >
        {editing !== null && <MemberForm user={editing === "new" ? null : editing} onDone={() => setEditing(null)} />}
      </Modal>
    </>
  );
}
