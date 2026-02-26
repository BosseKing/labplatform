import { useState } from "react";
import { Icon } from "@/components/icons/Icons";
import type { StatItem, ThemeColors } from "@/types";

interface Props {
  s: StatItem;
  C: ThemeColors;
}

export function StatCard({ s, C }: Props) {
  const [hov, setHov] = useState(false);

  const trendColor = s.t.startsWith("+") ? "#10b981" : s.t.startsWith("-") ? "#f43f5e" : "#9ca3af";
  const trendBg    = s.t.startsWith("+") ? "#10b98118" : s.t.startsWith("-") ? "#f43f5e18" : "#6b728018";

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: C.card,
        borderRadius: 18,
        padding: "20px",
        border: `1px solid ${hov ? C.accent + "44" : C.cardB}`,
        transition: "border-color .2s, transform .2s, box-shadow .2s",
        transform: hov ? "translateY(-2px)" : "none",
        boxShadow: hov ? "0 8px 28px rgba(0,0,0,.2)" : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 14 }}>
        <div style={{ width: 38, height: 38, borderRadius: 11, background: `${C.accent}18`, display: "flex", alignItems: "center", justifyContent: "center", color: C.accent }}>
          <Icon name={s.i} size={18} />
        </div>
        {s.t && (
          <span style={{ fontSize: 11.5, fontWeight: 800, padding: "3px 9px", borderRadius: 20, background: trendBg, color: trendColor }}>
            {s.t}
          </span>
        )}
      </div>
      <div style={{ fontSize: 30, fontWeight: 900, color: C.text, letterSpacing: "-0.04em", fontFamily: "'DM Serif Display', Georgia, serif" }}>
        {s.v}
      </div>
      <div style={{ fontSize: 12.5, color: C.muted, marginTop: 3 }}>{s.l}</div>
    </div>
  );
}
