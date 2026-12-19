import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  BookMarked,
  BookOpen,
  CalendarDays,
  DoorOpen,
  FileText,
  FlaskConical,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  Users,
  UsersRound,
  Wallet,
  X,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { api } from "@/lib/api";
import { useAuth, useMe } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import type { LabInfo, Role } from "@/lib/types";
import { Avatar, cn } from "./ui";
import { OrionMark } from "./Orion";

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  roles?: Role[];
}

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Laboratoire",
    items: [
      { to: "/", label: "Tableau de bord", icon: LayoutDashboard },
      { to: "/membres", label: "Membres", icon: Users },
      { to: "/equipes", label: "Équipes", icon: UsersRound },
      { to: "/agenda", label: "Agenda", icon: CalendarDays },
    ],
  },
  {
    group: "Recherche",
    items: [
      { to: "/projets", label: "Projets", icon: FlaskConical },
      { to: "/publications", label: "Publications", icon: BookOpen },
      { to: "/ressources", label: "Ressources", icon: BookMarked },
    ],
  },
  {
    group: "Organisation",
    items: [
      { to: "/salles", label: "Salles et réservations", icon: DoorOpen },
      { to: "/cours", label: "Cours", icon: GraduationCap },
      { to: "/documents", label: "Documents", icon: FileText },
    ],
  },
  {
    group: "Direction",
    items: [
      { to: "/budget", label: "Budget", icon: Wallet, roles: ["admin", "labhead"] },
      { to: "/rapports", label: "Rapports d'activité", icon: BarChart3, roles: ["admin", "labhead"] },
      { to: "/parametres", label: "Paramètres", icon: Settings, roles: ["admin", "labhead"] },
    ],
  },
];

export function useLab() {
  return useQuery({ queryKey: ["lab"], queryFn: () => api.get<LabInfo>("/lab").then((r) => r.data), staleTime: 5 * 60_000 });
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const me = useMe();
  const { logout } = useAuth();
  const { data: lab } = useLab();

  return (
    <div className="flex h-full flex-col bg-ink text-[#C9D0DB]">
      <div className="flex items-center gap-3 px-5 pb-6 pt-6">
        <OrionMark className="h-9 w-9 shrink-0 text-white" />
        <div className="min-w-0">
          <p className="truncate font-serif text-[19px] leading-tight text-white">{lab?.name ?? "Laboratoire"}</p>
          <p className="truncate text-[12px] text-ink-muted">Année {lab?.academic_year ?? ""}</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 pb-4" aria-label="Navigation principale">
        {NAV.map((section) => {
          const items = section.items.filter((i) => !i.roles || i.roles.includes(me.role));
          if (!items.length) return null;
          return (
            <div key={section.group} className="mb-5">
              <p className="px-2 pb-1.5 text-[12px] text-ink-muted">{section.group}</p>
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    cn(
                      "group flex items-center gap-2.5 rounded px-2 py-[7px] text-[14px] transition-colors",
                      isActive ? "bg-white/[0.09] text-white" : "hover:bg-white/[0.05] hover:text-white",
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      <item.icon className={cn("h-4 w-4", isActive ? "text-[#7FD1BE]" : "text-ink-muted group-hover:text-[#C9D0DB]")} aria-hidden />
                      {item.label}
                    </>
                  )}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>

      <div className="border-t border-white/[0.08] p-3">
        <NavLink
          to="/profil"
          onClick={onNavigate}
          className={({ isActive }) =>
            cn("flex items-center gap-3 rounded p-2 transition-colors hover:bg-white/[0.05]", isActive && "bg-white/[0.09]")
          }
        >
          <Avatar first={me.first_name} last={me.last_name} size={34} />
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium text-white">{me.name}</p>
            <p className="truncate text-[12px] text-ink-muted">{ROLE_LABELS[me.role]}</p>
          </div>
        </NavLink>
        <button
          onClick={logout}
          className="mt-1 flex w-full items-center gap-2.5 rounded px-2 py-2 text-[14px] hover:bg-white/[0.05] hover:text-white"
        >
          <LogOut className="h-4 w-4 text-ink-muted" aria-hidden />
          Se déconnecter
        </button>
      </div>
    </div>
  );
}

export function Layout() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { data: lab } = useLab();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {/* Navigation mobile */}
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <OrionMark className="h-7 w-7 text-ink" />
          <span className="font-serif text-[18px]">{lab?.name ?? "Laboratoire"}</span>
        </div>
        <button onClick={() => setOpen(true)} className="rounded p-1.5 hover:bg-ink/5" aria-label="Ouvrir le menu">
          <Menu className="h-5 w-5" />
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-ink/50" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-72 animate-in slide-in-from-left">
            <Sidebar onNavigate={() => setOpen(false)} />
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-6 rounded p-1 text-ink-muted hover:text-white"
              aria-label="Fermer le menu"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto max-w-[1180px] px-4 py-7 sm:px-8 lg:py-10">
        <Outlet />
      </main>
    </div>
  );
}
