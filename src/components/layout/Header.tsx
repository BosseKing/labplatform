import { useState } from "react";
import { Icon } from "@/components/icons/Icons";
import type { NavItem, ThemeColors } from "@/types";

interface Props {
  currentPage: string;
  nav: NavItem[];
  dark: boolean;
  C: ThemeColors;
  onToggleDark: () => void;
  onOpenMobile: () => void;
}

export function Header({ currentPage, nav, dark, C, onToggleDark, onOpenMobile }: Props) {
  const pageLabel = nav.find((n) => n.id === currentPage)?.label ?? "Tableau de bord";

  return (
    <header
      style={{
        height: 60,
        flexShrink: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 24px",
        background: C.head,
        borderBottom: `1px solid ${C.headB}`,
      }}
    >
      {/* Left — breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* Mobile hamburger */}
        <button
          className="lg:hidden"
          onClick={onOpenMobile}
          style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, padding: 4, display: "flex" }}
        >
          <Icon name="menu" size={20} />
        </button>
        <span style={{ fontWeight: 800, fontSize: 15, color: C.text, letterSpacing: "-0.01em" }}>
          {pageLabel}
        </span>
      </div>

      {/* Right — actions */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        {/* Search */}
        <button
          style={{
            display: "flex", alignItems: "center", gap: 7, padding: "7px 14px",
            borderRadius: 10, border: `1px solid ${C.headB}`, background: "none",
            color: C.muted, fontSize: 13, cursor: "pointer", transition: "background .15s",
          }}
          onMouseEnter={(e) => { e.currentTarget.style.background = C.sbHov; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "none"; }}
        >
          <Icon name="search" size={14} />
          <span className="hidden sm:inline">Rechercher…</span>
        </button>

        {/* Dark mode toggle */}
        <HeaderBtn onClick={onToggleDark} C={C}>
          <Icon name={dark ? "sun" : "moon"} size={16} />
        </HeaderBtn>

        {/* Notifications */}
        <div style={{ position: "relative" }}>
          <HeaderBtn C={C}>
            <Icon name="bell" size={16} />
          </HeaderBtn>
          <div style={{ position: "absolute", top: 7, right: 7, width: 7, height: 7, borderRadius: "50%", background: "#f43f5e", border: `2px solid ${C.head}` }} />
        </div>
      </div>
    </header>
  );
}

// ─── Generic icon button ──────────────────────────────────────────────────────

function HeaderBtn({ onClick, C, children }: { onClick?: () => void; C: ThemeColors; children: React.ReactNode }) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: 36, height: 36, borderRadius: 10, border: `1px solid ${C.headB}`,
        background: hov ? C.sbHov : "none", cursor: "pointer",
        display: "flex", alignItems: "center", justifyContent: "center",
        color: C.muted, transition: "background .15s",
      }}
    >
      {children}
    </button>
  );
}
