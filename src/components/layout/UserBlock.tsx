import { useState, useRef, useEffect } from "react";
import { Icon, ICON_PATHS } from "@/components/icons/Icons";
import type { User, ThemeColors } from "@/types";
import { ROLES } from "@/constants/roles";

interface Props {
  user: User;
  collapsed: boolean;
  C: ThemeColors;
  logout: () => void;
}

export function UserBlock({ user, collapsed, C, logout }: Props) {
  const [open, setOpen] = useState(false);
  const [hov, setHov] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const role = ROLES[user.role];

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);

  const avatarGrad = `linear-gradient(135deg, ${role?.g1 ?? "#6366f1"}, ${role?.g2 ?? "#4f46e5"})`;

  const menuItems = [
    { icon: "profile", label: "Mon Profil" },
    { icon: "lock",    label: "Sécurité & Accès" },
    { icon: "pref",    label: "Préférences" },
  ];

  return (
    <div ref={ref} style={{ borderTop: `1px solid ${C.sbB}`, padding: "8px", flexShrink: 0, position: "relative" }}>

      {/* ── Dropdown (pops UP) ── */}
      {open && (
        <div style={{
          position: "absolute", bottom: "calc(100% + 6px)", left: 8, right: 8,
          background: C.card, border: `1px solid ${C.cardB}`, borderRadius: 16,
          boxShadow: `0 -16px 48px rgba(0,0,0,.4)`,
          overflow: "hidden", zIndex: 200, animation: "fade-up .15s ease"
        }}>
          {/* Header */}
          <div style={{ padding: "14px 16px", borderBottom: `1px solid ${C.cardB}`, display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: avatarGrad, display: "flex", alignItems: "center", justifyContent: "center", color: "white", fontWeight: 800, fontSize: 13, flexShrink: 0 }}>
              {role?.init}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 800, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
              <div style={{ fontSize: 11.5, color: C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 1 }}>{user.email}</div>
            </div>
          </div>

          {/* Role badge */}
          <div style={{ padding: "10px 16px 8px", borderBottom: `1px solid ${C.cardB}` }}>
            <span style={{ display: "inline-block", padding: "4px 12px", borderRadius: 20, fontSize: 11.5, fontWeight: 800, color: role?.g1, background: `${role?.g1}18`, letterSpacing: "0.01em" }}>
              {role?.label}
            </span>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 5 }}>{user.dept}</div>
          </div>

          {/* Menu items */}
          {menuItems.map((m) => (
            <DropItem key={m.label} iconName={m.icon} label={m.label} C={C} onClick={() => setOpen(false)} />
          ))}

          <div style={{ borderTop: `1px solid ${C.cardB}` }}>
            <DropItem iconName="logout" label="Déconnexion" C={C} danger onClick={logout} />
          </div>
        </div>
      )}

      {/* ── Trigger ── */}
      <button
        onClick={() => setOpen(!open)}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        title={collapsed ? `${user.name}\n${user.email}` : undefined}
        style={{
          width: "100%", display: "flex", alignItems: "center",
          gap: 10, padding: collapsed ? "8px 0" : "8px 10px",
          borderRadius: 12, border: "none", cursor: "pointer",
          justifyContent: collapsed ? "center" : "flex-start",
          background: open || hov ? C.sbHov : "none",
          transition: "background .15s", textAlign: "left",
        }}
      >
        <div style={{
          width: 36, height: 36, borderRadius: 10, flexShrink: 0,
          background: avatarGrad, display: "flex", alignItems: "center",
          justifyContent: "center", color: "white", fontWeight: 800, fontSize: 12,
          boxShadow: `0 2px 10px ${role?.g1 ?? "#6366f1"}40`,
        }}>
          {role?.init}
        </div>

        {!collapsed && (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 800, color: C.text, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", lineHeight: 1.3 }}>
                {user.name}
              </div>
              <div style={{ fontSize: 11.5, color: C.muted, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", marginTop: 1 }}>
                {user.email}
              </div>
            </div>
            <div style={{ flexShrink: 0, color: C.muted, transition: "transform .2s", transform: open ? "rotate(180deg)" : "rotate(0deg)" }}>
              <Icon name="chevDown" size={14} />
            </div>
          </>
        )}
      </button>
    </div>
  );
}

// ─── Drop Item ────────────────────────────────────────────────────────────────

interface DropItemProps {
  iconName: string;
  label: string;
  C: ThemeColors;
  danger?: boolean;
  onClick?: () => void;
}

function DropItem({ iconName, label, C, danger, onClick }: DropItemProps) {
  const [hov, setHov] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        width: "100%", display: "flex", alignItems: "center", gap: 10,
        padding: "10px 16px", border: "none", cursor: "pointer",
        background: hov ? (danger ? "#f43f5e0f" : C.sbHov) : "none",
        color: danger ? "#f43f5e" : C.text,
        fontSize: 13.5, fontWeight: 600, transition: "background .15s", textAlign: "left",
      }}
    >
      <Icon name={iconName} size={15} />
      {label}
    </button>
  );
}
