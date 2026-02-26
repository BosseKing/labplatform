import { useState } from "react";
import type { Publication, ThemeColors } from "@/types";

interface Props {
  p: Publication;
  C: ThemeColors;
}

export function PubRow({ p, C }: Props) {
  const [hov, setHov] = useState(false);
  const isPublished = p.status === "Publié";

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{ padding: "10px 12px", borderRadius: 12, background: hov ? C.sbHov : "none", transition: "background .14s" }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: C.text, lineHeight: 1.4 }}>{p.title}</div>
          <div style={{ fontSize: 11, color: C.muted, marginTop: 3 }}>{p.authors} · {p.venue} · {p.year}</div>
        </div>
        <span style={{
          fontSize: 10.5, fontWeight: 700, padding: "3px 9px", borderRadius: 20, flexShrink: 0,
          background: isPublished ? "#10b98118" : "#f59e0b18",
          color:       isPublished ? "#10b981"  : "#f59e0b",
        }}>
          {p.status}
        </span>
      </div>
    </div>
  );
}
