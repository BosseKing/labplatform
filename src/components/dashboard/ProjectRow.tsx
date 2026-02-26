import { useState } from "react";
import type { Project, ThemeColors } from "@/types";

const STATUS_COLORS: Record<string, string> = {
  "En cours": "#3b82f6",
  "Terminé":  "#10b981",
  "Planifié": "#f59e0b",
  "Suspendu": "#f43f5e",
};

interface Props {
  p: Project;
  C: ThemeColors;
}

export function ProjectRow({ p, C }: Props) {
  const [hov, setHov] = useState(false);
  const color = STATUS_COLORS[p.status] ?? "#9ca3af";

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: 12,
        padding: "10px 12px", borderRadius: 12,
        background: hov ? C.sbHov : "none",
        transition: "background .14s",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {p.name}
        </div>
        <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{p.team} · {p.date}</div>
      </div>

      {/* Progress bar */}
      <div style={{ width: 76, flexShrink: 0 }}>
        <div style={{ height: 4, borderRadius: 4, background: C.cardB }}>
          <div style={{ height: 4, borderRadius: 4, width: `${p.progress}%`, background: "linear-gradient(90deg,#6366f1,#818cf8)" }} />
        </div>
        <div style={{ fontSize: 10, color: C.muted, marginTop: 3, textAlign: "right" }}>{p.progress}%</div>
      </div>

      {/* Status badge */}
      <span style={{ fontSize: 10.5, fontWeight: 700, padding: "3px 9px", borderRadius: 20, flexShrink: 0, background: `${color}18`, color }}>
        {p.status}
      </span>
    </div>
  );
}
