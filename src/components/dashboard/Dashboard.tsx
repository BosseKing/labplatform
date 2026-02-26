import type { User, ThemeColors } from "@/types";
import { ROLES } from "@/constants/roles";
import { MOCK_STATS, MOCK_PROJECTS, MOCK_PUBLICATIONS, MOCK_MEMBERS } from "@/constants/mockData";
import { StatCard } from "./StatCard";
import { PanelCard } from "./PanelCard";
import { ProjectRow } from "./ProjectRow";
import { PubRow } from "./PubRow";
import { MemberCard } from "./MemberCard";

interface Props {
  user: User;
  C: ThemeColors;
  dark: boolean;
}

export function Dashboard({ user, C }: Props) {
  const stats = MOCK_STATS[user.role] ?? MOCK_STATS.researcher;
  const showMembers = ["admin", "labhead", "secretary"].includes(user.role);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>

      {/* Welcome */}
      <div className="animate-fade-up">
        <h1 style={{ fontSize: 30, fontWeight: 900, letterSpacing: "-0.035em", color: C.text, fontFamily: "'DM Serif Display', Georgia, serif" }}>
          Bienvenue, {user.name.split(" ").pop()} 👋
        </h1>
        <p style={{ fontSize: 13.5, color: C.muted, marginTop: 5 }}>
          {user.dept} · {ROLES[user.role]?.label}
        </p>
      </div>

      {/* Stats grid */}
      <div
        className="animate-fade-up stagger-1"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: 14 }}
      >
        {stats.map((s, i) => (
          <StatCard key={i} s={s} C={C} />
        ))}
      </div>

      {/* Two-column panels */}
      <div
        className="animate-fade-up stagger-2"
        style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 20 }}
      >
        <PanelCard title="Projets Récents" C={C}>
          {MOCK_PROJECTS.map((p, i) => (
            <ProjectRow key={i} p={p} C={C} />
          ))}
        </PanelCard>
        <PanelCard title="Publications Récentes" C={C}>
          {MOCK_PUBLICATIONS.map((p, i) => (
            <PubRow key={i} p={p} C={C} />
          ))}
        </PanelCard>
      </div>

      {/* Members (admin / labhead / secretary) */}
      {showMembers && (
        <div className="animate-fade-up stagger-3">
          <PanelCard title="Membres du Laboratoire" C={C}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 8 }}>
              {MOCK_MEMBERS.map((m, i) => (
                <MemberCard key={i} m={m} C={C} />
              ))}
            </div>
          </PanelCard>
        </div>
      )}
    </div>
  );
}
