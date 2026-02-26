import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Return initials from a full name */
export function getInitials(name: string, max = 2): string {
  return name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, max)
    .toUpperCase();
}

/** Compute theme colors object based on dark/light mode */
export function buildThemeColors(dark: boolean) {
  const t = dark;
  return {
    sb:      t ? "#0d0d1a"   : "#ffffff",
    sbB:     t ? "#181830"   : "#eaeaf4",
    sbHov:   t ? "#14142a"   : "#f0f0fa",
    sbAct:   t ? "#1c1c38"   : "#ede9fe",
    main:    t ? "#080810"   : "#f4f4f8",
    head:    t ? "#0d0d1a"   : "#ffffff",
    headB:   t ? "#181830"   : "#eaeaf4",
    card:    t ? "#0f0f1e"   : "#ffffff",
    cardB:   t ? "#1a1a30"   : "#e4e4f0",
    text:    t ? "#eeeeff"   : "#0c0c20",
    muted:   t ? "#5c5c80"   : "#6868a0",
    accent:  "#6366f1",
    accentL: "#818cf8",
  };
}
