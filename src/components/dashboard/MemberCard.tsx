import { useState } from "react";
import type { Member, ThemeColors } from "@/types";
import { getInitials } from "@/lib/utils";

interface Props {
  m: Member;
  C: ThemeColors;
}

export function MemberCard({ m, C }: Props) {
  const [hov, setHov] = useState(false);
  const init = getInitials(m.name);

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderRadius: 12,
        border: `1px solid ${hov ? "#6366f1" : C.cardB}`,
        transition: "border-color .15s, background .15s",
        background: hov ? `${C.accent}0a` : "none",
      }}
    >
      <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#6366f1,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontSize: 12, fontWeight: 800, flexShrink: 0 }}>
        {init}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.text, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.name}</div>
        <div style={{ fontSize: 11, color: C.muted }}>{m.role}</div>
      </div>
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: m.isOnline ? "#10b981" : "#6b7280", flexShrink: 0 }} />
    </div>
  );
}
