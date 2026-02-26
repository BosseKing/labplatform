import { createContext, useContext, useState, type ReactNode } from "react";

interface ThemeContextValue {
  dark: boolean;
  setDark: (v: boolean) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Default to light mode unless user has a preference
  const getInitialTheme = () => {
    const stored = localStorage.getItem("theme_dark");
    if (stored !== null) return stored === "true";
    return false; // light mode by default
  };
  const [dark, setDarkState] = useState<boolean>(getInitialTheme);

  const setDark = (v: boolean) => {
    setDarkState(v);
    localStorage.setItem("theme_dark", v ? "true" : "false");
  };
  const toggle = () => setDark(!dark);

  return (
    <ThemeContext.Provider value={{ dark, setDark, toggle }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within ThemeProvider");
  return ctx;
}
