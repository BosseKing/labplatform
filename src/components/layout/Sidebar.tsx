import { Icon } from "@/components/icons/Icons";
import { SidebarItem } from "./SidebarItem";
import { UserBlock } from "./UserBlock";
import type { User, ThemeColors, NavItem } from "@/types";

interface Props {
  user: User;
  nav: NavItem[];
  page: string;
  collapsed: boolean;
  C: ThemeColors;
  onNavigate: (id: string) => void;
  onCollapse: () => void;
  logout: () => void;
}

export function Sidebar({ user, nav, page, collapsed, C, onNavigate, onCollapse, logout }: Props) {
  const SB = collapsed ? 64 : 248;

  return (
    <aside
      style={{
        width: SB,
        flexShrink: 0,
        display: "flex",
        flexDirection: "column",
        height: "100vh",
        background: C.sb,
        borderRight: `1px solid ${C.sbB}`,
        transition: "width .22s cubic-bezier(.4,0,.2,1)",
        overflow: "hidden",
        position: "relative",
        zIndex: 40,
      }}
    >
      {/* ── Logo ── */}
      <div style={{ height: 60, display: "flex", alignItems: "center", gap: 10, padding: "0 14px", borderBottom: `1px solid ${C.sbB}`, flexShrink: 0 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg,#4f46e5,#818cf8)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, flexShrink: 0 }}>
          🔬
        </div>
        {!collapsed && (
          <div style={{ overflow: "hidden", flex: 1 }}>
            <div style={{ fontWeight: 900, fontSize: 14, color: C.text, whiteSpace: "nowrap", letterSpacing: "-0.02em" }}>LRIA Lab</div>
            <div style={{ fontSize: 11, color: C.muted, whiteSpace: "nowrap" }}>Laboratoire de Recherche</div>
          </div>
        )}
      </div>

      {/* ── Nav ── */}
      <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto", overflowX: "hidden" }}>
        {!collapsed && (
          <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: C.muted, padding: "4px 10px 8px", marginBottom: 2 }}>
            Navigation
          </div>
        )}
        {nav.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            active={page === item.id}
            collapsed={collapsed}
            C={C}
            onClick={() => onNavigate(item.id)}
          />
        ))}
      </nav>

      {/* ── Collapse toggle ── */}
      <div style={{ padding: "8px", borderTop: `1px solid ${C.sbB}`, flexShrink: 0 }}>
        <CollapseButton collapsed={collapsed} C={C} onClick={onCollapse} />
      </div>

      {/* ── User block ── */}
      <UserBlock user={user} collapsed={collapsed} C={C} logout={logout} />
    </aside>
  );
}

// ─── Collapse Button ──────────────────────────────────────────────────────────

function CollapseButton({ collapsed, C, onClick }: { collapsed: boolean; C: ThemeColors; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", display: "flex", alignItems: "center", gap: 8,
        padding: "8px 10px", borderRadius: 10, border: "none", cursor: "pointer",
        background: "none", color: C.muted, fontSize: 12.5, fontWeight: 600,
        justifyContent: collapsed ? "center" : "flex-start",
        transition: "background .15s, color .15s",
      }}
      onMouseEnter={(e) => { e.currentTarget.style.background = C.sbHov; e.currentTarget.style.color = C.text; }}
      onMouseLeave={(e) => { e.currentTarget.style.background = "none"; e.currentTarget.style.color = C.muted; }}
      title={collapsed ? "Agrandir la sidebar" : "Réduire la sidebar"}
    >
      <Icon name={collapsed ? "chevRight" : "chevLeft"} size={15} />
      {!collapsed && <span>Réduire</span>}
    </button>
  );
}
