import { useState } from "react";
import { Icon } from "@/components/icons/Icons";
import type { NavItem, ThemeColors } from "@/types";

interface Props {
  item: NavItem;
  active: boolean;
  collapsed: boolean;
  C: ThemeColors;
  onClick: () => void;
}

export function SidebarItem({ item, active, collapsed, C, onClick }: Props) {
  const [hov, setHov] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      title={collapsed ? item.label : undefined}
      style={{
        width: "100%",
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: collapsed ? "10px" : "9px 12px",
        borderRadius: 10,
        border: "none",
        cursor: "pointer",
        justifyContent: collapsed ? "center" : "flex-start",
        marginBottom: 2,
        position: "relative",
        background: active ? C.sbAct : hov ? C.sbHov : "none",
        color: active ? C.accent : hov ? C.text : C.muted,
        transition: "background .14s, color .14s",
        fontWeight: active ? 700 : 500,
        fontSize: 13.5,
      }}
    >
      {/* Active indicator bar */}
      {active && (
        <div
          style={{
            position: "absolute",
            left: 0,
            top: "50%",
            transform: "translateY(-50%)",
            width: 3,
            height: 22,
            borderRadius: "0 4px 4px 0",
            background: C.accent,
          }}
        />
      )}

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 18,
          height: 18,
          flexShrink: 0,
          color: active ? C.accent : "currentColor",
        }}
      >
        <Icon name={item.icon} size={17} />
      </div>

      {!collapsed && (
        <span
          style={{
            flex: 1,
            textAlign: "left",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
          }}
        >
          {item.label}
        </span>
      )}

      {active && !collapsed && (
        <div
          style={{
            width: 6,
            height: 6,
            borderRadius: "50%",
            background: C.accent,
            flexShrink: 0,
            opacity: 0.7,
          }}
        />
      )}
    </button>
  );
}
