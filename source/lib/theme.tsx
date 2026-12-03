"use client";
/**
 * Theme: <html data-theme="light|dark">, preference in localStorage["teacat-theme"]
 * as "light" | "dark" | "system" (default "system"). See design system 2.
 *
 *   const { theme, resolvedTheme, setTheme, cycleTheme } = useTheme();
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ThemePreference = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "teacat-theme";
export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#EDF1E7",
  dark: "#0F1C17",
};

/**
 * Runs in <head> before first paint (no flash). Keep it tiny and dependency free.
 */
export const themeScript = `(function(){try{var k="${THEME_STORAGE_KEY}",p=localStorage.getItem(k);if(p!=="light"&&p!=="dark")p="system";var d=p==="dark"||(p==="system"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var t=d?"dark":"light";var r=document.documentElement;r.setAttribute("data-theme",t);r.style.colorScheme=t;if(p!=="system"){var c=d?"${THEME_COLORS.dark}":"${THEME_COLORS.light}";document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",c)})}}catch(e){document.documentElement.setAttribute("data-theme","light")}})();`;

type ThemeContextValue = {
  /** The stored preference. */
  theme: ThemePreference;
  /** What is on screen now. */
  resolvedTheme: ResolvedTheme;
  setTheme: (theme: ThemePreference) => void;
  /** light → dark → system → light. */
  cycleTheme: () => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function systemTheme(): ResolvedTheme {
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function readPreference(): ThemePreference {
  try {
    const p = localStorage.getItem(THEME_STORAGE_KEY);
    return p === "light" || p === "dark" ? p : "system";
  } catch {
    return "system";
  }
}

let switchTimer: ReturnType<typeof setTimeout> | undefined;
let flipToken = 0;

/** Theme cross-fade length; matches `html.theme-vt` and `.theme-switching` in globals.css. */
const SWITCH_MS = 300;

type DocWithVT = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

function flip(pref: ThemePreference, resolved: ResolvedTheme) {
  const root = document.documentElement;
  root.setAttribute("data-theme", resolved);
  root.style.colorScheme = resolved;
  const metas = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]');
  metas.forEach((m) => {
    if (pref === "system") {
      const media = m.getAttribute("media") || "";
      m.setAttribute(
        "content",
        media.includes("dark") ? THEME_COLORS.dark : THEME_COLORS.light,
      );
    } else {
      m.setAttribute("content", THEME_COLORS[resolved]);
    }
  });
}

/**
 * Apply a preference and return what ends up on screen. With `animate` the
 * change cross-fades (design system 2): a root view transition where the
 * browser has one, otherwise colour transitions on every element for 300 ms.
 * Under reduced motion the switch is instant.
 */
function apply(pref: ThemePreference, animate: boolean): ResolvedTheme {
  const resolved = pref === "system" ? systemTheme() : pref;
  const root = document.documentElement;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const changes = root.getAttribute("data-theme") !== resolved;
  const token = ++flipToken;
  if (!animate || reduce || !changes) {
    flip(pref, resolved);
    return resolved;
  }

  const doc = document as DocWithVT;
  // A cover morph owns the view transition while it runs; use the fallback then.
  if (doc.startViewTransition && root.dataset.vt !== "active") {
    root.classList.add("theme-vt");
    const vt = doc.startViewTransition(() => flip(pref, resolved));
    vt.finished.finally(() => {
      if (token === flipToken) root.classList.remove("theme-vt");
    });
    return resolved;
  }

  // Fallback: turn the colour transitions on, let that style apply for a frame,
  // then flip, so every colour has a "before" value to transition from.
  root.classList.add("theme-switching");
  clearTimeout(switchTimer);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      if (token !== flipToken) return;
      flip(pref, resolved);
      switchTimer = setTimeout(() => root.classList.remove("theme-switching"), SWITCH_MS + 50);
    }),
  );
  return resolved;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemePreference>("system");
  const [resolvedTheme, setResolved] = useState<ResolvedTheme>("light");

  // Sync with what the head script already applied.
  useEffect(() => {
    const pref = readPreference();
    setThemeState(pref);
    setResolved(apply(pref, false));
  }, []);

  // Follow the OS while on "system".
  useEffect(() => {
    if (theme !== "system") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setResolved(apply("system", true));
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [theme]);

  // Other tabs.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== THEME_STORAGE_KEY) return;
      const pref = readPreference();
      setThemeState(pref);
      setResolved(apply(pref, true));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((pref: ThemePreference) => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, pref);
    } catch {
      /* private mode */
    }
    setThemeState(pref);
    setResolved(apply(pref, true));
  }, []);

  const cycleTheme = useCallback(() => {
    setTheme(theme === "light" ? "dark" : theme === "dark" ? "system" : "light");
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, resolvedTheme, setTheme, cycleTheme }),
    [theme, resolvedTheme, setTheme, cycleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      theme: "system",
      resolvedTheme: "light",
      setTheme: () => {},
      cycleTheme: () => {},
    };
  }
  return ctx;
}
