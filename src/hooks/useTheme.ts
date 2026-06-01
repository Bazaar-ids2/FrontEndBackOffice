import { useEffect, useState, useCallback } from "react";

const STORAGE_KEY = "app-theme";

export type Theme = "light" | "dark";

function getInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Theme | null;
    if (stored === "light" || stored === "dark") return stored;
    return "light"; // default to light explicitly
  } catch (e) {
    return "light";
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  const apply = useCallback((t: Theme) => {
    const root = document.documentElement;
    if (t === "dark") root.classList.add("dark");
    else root.classList.remove("dark");
    try {
      localStorage.setItem(STORAGE_KEY, t);
    } catch {}
  }, []);

  useEffect(() => {
    apply(theme);
  }, [theme, apply]);

  const toggle = useCallback(() => setTheme((s) => (s === "dark" ? "light" : "dark")), []);

  return { theme, setTheme, toggle } as const;
}

export default useTheme;
