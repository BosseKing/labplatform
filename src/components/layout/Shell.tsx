import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { buildThemeColors } from "@/lib/utils";
import { NAV } from "@/constants/navigation";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { SidebarItem } from "./SidebarItem";
import { UserBlock } from "./UserBlock";
import { Icon } from "@/components/icons/Icons";
import { Dashboard } from "@/components/dashboard/Dashboard";


export function Shell() {
  const { user, logout } = useAuth();
  const { dark, toggle } = useTheme();

  const [collapsed, setCollapsed] = useState(false);
  const [page, setPage] = useState("dashboard");
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!user) return null;

  const nav = NAV[user.role] ?? [];
  const C = buildThemeColors(dark);

  const handleNavigate = (id: string) => {
    setPage(id);
    setMobileOpen(false);
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>

      {/* ── Desktop Sidebar ── */}
      <Sidebar
        user={user}
        nav={nav}
        page={page}
        collapsed={collapsed}
        C={C}
        onNavigate={handleNavigate}
        onCollapse={() => setCollapsed((c) => !c)}
        logout={logout}
      />

      {/* ── Main content ── */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.main }}>
        <Header
          currentPage={page}
          nav={nav}
          dark={dark}
          C={C}
          onToggleDark={toggle}
          onOpenMobile={() => setMobileOpen(true)}
        />

        <main style={{ flex: 1, overflowY: "auto", padding: "28px 24px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            {/* Add more page conditions here as you implement them */}
            {page === "dashboard" && <Dashboard user={user} C={C} dark={dark} />}
          </div>
        </main>
      </div>

      {/* ── Mobile sidebar overlay ── */}
      {mobileOpen && (
        <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex" }} className="animate-fade-in">
          <div
            style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,.65)" }}
            onClick={() => setMobileOpen(false)}
          />
          <aside
            style={{
              position: "relative", width: 260, background: C.sb, height: "100%",
              display: "flex", flexDirection: "column", borderRight: `1px solid ${C.sbB}`, zIndex: 1,
            }}
            className="animate-fade-up"
          >
            <div style={{ height: 60, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 16px", borderBottom: `1px solid ${C.sbB}` }}>
              <span style={{ fontWeight: 800, fontSize: 15, color: C.text }}>Menu</span>
              <button onClick={() => setMobileOpen(false)} style={{ background: "none", border: "none", cursor: "pointer", color: C.muted, display: "flex" }}>
                <Icon name="x" size={18} />
              </button>
            </div>
            <nav style={{ flex: 1, padding: "10px 8px", overflowY: "auto" }}>
              {nav.map((item) => (
                <SidebarItem
                  key={item.id}
                  item={item}
                  active={page === item.id}
                  collapsed={false}
                  C={C}
                  onClick={() => handleNavigate(item.id)}
                />
              ))}
            </nav>
            <UserBlock user={user} collapsed={false} C={C} logout={logout} />
          </aside>
        </div>
      )}
    </div>
  );
}
