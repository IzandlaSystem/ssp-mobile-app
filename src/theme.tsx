import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export type Mode = "light" | "dark" | "system";

// SVG props cannot consume NativeWind classes, so keep the exact semantic
// token values here beside theme resolution instead of duplicating palettes.
export const SEMANTIC_COLORS = {
  light: {
    background: "#F8FAFC",
    card: "#FFFFFF",
    foreground: "#111827",
    mutedForeground: "#5B6470",
    primary: "#003399",
    destructive: "#C70000",
    border: "#D7DAE0",
  },
  dark: {
    background: "#071225",
    card: "#0D1B33",
    foreground: "#F8FAFC",
    mutedForeground: "#B2BAC7",
    primary: "#7FA6FF",
    destructive: "#FF6B6B",
    border: "#2E456C",
  },
} as const;

const STORAGE_KEY = "theme-mode";

type ThemeContextValue = {
  mode: Mode;
  setMode: (mode: Mode) => void;
  /** Flip between light and dark (system -> dark on first press). */
  toggle: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>("system");
  const [loaded, setLoaded] = useState(false);

  // Restore persisted preference once on mount.
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (stored === "light" || stored === "dark" || stored === "system") {
          setMode(stored);
        }
      })
      .catch(() => {
        /* ignore read errors */
      })
      .finally(() => setLoaded(true));
  }, []);

  // Persist whenever the mode changes (after the initial restore).
  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, mode).catch(() => {
      /* ignore write errors */
    });
  }, [mode, loaded]);

  const value = useMemo<ThemeContextValue>(
    () => ({
      mode,
      setMode,
      toggle: () => setMode((m) => (m === "dark" ? "light" : "dark")),
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return ctx;
}
