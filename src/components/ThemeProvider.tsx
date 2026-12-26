"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export type ThemePreference = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  theme: ResolvedTheme;
  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  themePreference: "system",
  setThemePreference: () => {},
  toggleTheme: () => {},
});

function resolveTheme(pref: ThemePreference): ResolvedTheme {
  if (pref === "light" || pref === "dark") return pref;
  if (typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches) {
    return "dark";
  }
  return "light";
}

function applyResolvedTheme(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  document.documentElement.classList.toggle("dark", resolved === "dark");
  document.documentElement.style.colorScheme = resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>("system");
  const [theme, setTheme] = useState<ResolvedTheme>("light");

  const syncFromPreference = useCallback((pref: ThemePreference) => {
    const resolved = resolveTheme(pref);
    setTheme(resolved);
    applyResolvedTheme(resolved);
  }, []);

  useEffect(() => {
    const raw = window.localStorage.getItem("pixsendra_theme");
    const initial: ThemePreference =
      raw === "light" || raw === "dark" || raw === "system" ? raw : "system";
    setThemePreferenceState(initial);
    syncFromPreference(initial);
  }, [syncFromPreference]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (themePreference === "system") {
        syncFromPreference("system");
      }
    };
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [themePreference, syncFromPreference]);

  const setThemePreference = useCallback(
    (pref: ThemePreference) => {
      setThemePreferenceState(pref);
      if (pref === "system") {
        window.localStorage.removeItem("pixsendra_theme");
      } else {
        window.localStorage.setItem("pixsendra_theme", pref);
      }
      syncFromPreference(pref);
    },
    [syncFromPreference]
  );

  const toggleTheme = useCallback(() => {
    const order: ThemePreference[] = ["system", "light", "dark"];
    const next = order[(order.indexOf(themePreference) + 1) % order.length];
    setThemePreference(next);
  }, [themePreference, setThemePreference]);

  return (
    <ThemeContext.Provider value={{ theme, themePreference, setThemePreference, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
