import type { ThemeColors } from "@/types";
import type { ReactNode } from "react";

interface Props {
  title: string;
  C: ThemeColors;
  children: ReactNode;
}

export function PanelCard({ title, C, children }: Props) {
  return (
    <div style={{ background: C.card, borderRadius: 20, padding: "20px", border: `1px solid ${C.cardB}` }}>
      <h2 style={{ fontSize: 14, fontWeight: 800, color: C.text, marginBottom: 14, letterSpacing: "-0.01em" }}>
        {title}
      </h2>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>{children}</div>
    </div>
  );
}
