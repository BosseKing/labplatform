import { useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { Dashboard as DashboardComponent } from "@/components/dashboard/Dashboard";
import GenericPage from "./GenericPage";
import { NAV } from "@/constants/navigation";
import { useTheme } from "@/contexts/ThemeContext";
import { useAuth } from "@/contexts/AuthContext";
import type { User, ThemeColors } from "@/types";

interface DashboardPageProps {
  user: User;
  C: ThemeColors;
  dark: boolean;
}

export default function DashboardPage({ user, C, dark }: DashboardPageProps) {
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [page, setPage] = useState("dashboard");
  const nav = NAV[user.role as import("@/types").RoleKey] ?? [];
  const { toggle } = useTheme();

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  return (
    <div style={{ display: "flex", height: "100vh", overflow: "hidden" }}>
      <div style={{ position: 'fixed', top: 0, left: 0, height: '100vh', zIndex: 101 }}>
        <Sidebar
          user={user}
          nav={nav}
          page={page}
          collapsed={collapsed}
          C={C}
          onNavigate={setPage}
          onCollapse={() => setCollapsed((c) => !c)}
          logout={handleLogout}
        />
      </div>
      <div style={{ marginLeft: collapsed ? 64 : 248, flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", background: C.main, position: 'relative' }}>
        <div style={{ position: 'fixed', top: 0, left: collapsed ? 64 : 248, right: 0, zIndex: 100, width: `calc(100% - ${collapsed ? 64 : 248}px)` }}>
          <Header
            currentPage={page}
            nav={nav}
            dark={dark}
            C={C}
            onToggleDark={toggle}
            onOpenMobile={() => {}}
          />
        </div>
        <main style={{ flex: 1, overflowY: "auto", padding: "88px 24px 28px 24px" }}>
          <div style={{ maxWidth: 1280, margin: "0 auto" }}>
            {page === "dashboard"
              ? <DashboardComponent user={user} C={C} dark={dark} />
              : <GenericPage id={page} C={C} user={user} />}
          </div>
        </main>
      </div>
    </div>
  );
}
