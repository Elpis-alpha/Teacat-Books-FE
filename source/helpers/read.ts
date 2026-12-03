/**
 * Reading settings: the `read-theme` cookie (path `/read`).
 *
 * The cookie keeps its old name and field names so cookies written by the old
 * reader still load: backgroundColor, textColor, fontFamily, textAlignment,
 * lineHeight, fontPercentage, paddingPercentage. New: `preset`, plus wider
 * allowed values. Everything is validated strictly (hex by regex, enums by
 * allow-list, numbers clamped); parsed input is never mutated.
 *
 * Shared by the server (first paint is themed from the cookie) and the client.
 */

export const READ_THEME_COOKIE = "read-theme";
export const READ_THEME_PATH = "/read";

export type ThemePreset = "paper" | "celadon" | "sepia" | "dusk" | "night";
/** "auto" = no choice made yet: Paper in Daylight, Night in Lamplight. */
export type ThemeChoice = ThemePreset | "custom" | "auto";
export type ReaderFont = "Literata" | "Instrument Sans" | "Miller" | "Proxima" | "Atkinson Hyperlegible";
export type ReaderAlign = "left" | "justify" | "center" | "right";
export type Tone = "light" | "dark";

export interface ReaderSettings {
  preset: ThemeChoice;
  /** Used when preset is "custom" (kept in sync with the preset otherwise). */
  backgroundColor: string;
  textColor: string;
  fontFamily: ReaderFont;
  textAlignment: ReaderAlign;
  /** 1.2 to 2.4. */
  lineHeight: number;
  /** Text size, 80 to 200 (%). */
  fontPercentage: number;
  /** Margins, 0 (narrow) to 100 (wide). */
  paddingPercentage: number;
}

/** Kept for old imports. */
export type ThemeInterface = ReaderSettings;

export type PresetDef = { name: string; bg: string; fg: string; accent: string; tone: Tone };

export const PRESETS: Record<ThemePreset, PresetDef> = {
  paper: { name: "Paper", bg: "#FBF8EF", fg: "#22261F", accent: "#1E5C46", tone: "light" },
  celadon: { name: "Celadon", bg: "#E6EEE2", fg: "#17251D", accent: "#1E5C46", tone: "light" },
  sepia: { name: "Sepia", bg: "#F1E4CC", fg: "#3B2C1A", accent: "#4D5A24", tone: "light" },
  dusk: { name: "Dusk", bg: "#2A2F3A", fg: "#D9DCE3", accent: "#9DCBB3", tone: "dark" },
  night: { name: "Night", bg: "#0E1512", fg: "#C9D3CA", accent: "#86C9A6", tone: "dark" },
};
export const PRESET_ORDER: ThemePreset[] = ["paper", "celadon", "sepia", "dusk", "night"];

export const FONTS: { value: ReaderFont; label: string; stack: string; /** optical size match */ scale: number }[] = [
  { value: "Literata", label: "Literata", stack: "var(--font-reading)", scale: 1 },
  { value: "Instrument Sans", label: "Instrument Sans", stack: "var(--font-sans)", scale: 1.03 },
  { value: "Miller", label: "Miller", stack: "var(--font-miller)", scale: 1.06 },
  { value: "Proxima", label: "Proxima", stack: "var(--font-proxima)", scale: 1.02 },
  {
    value: "Atkinson Hyperlegible",
    label: "Atkinson Hyperlegible",
    stack: "var(--ff-atkinson, var(--font-sans)), ui-sans-serif, system-ui, sans-serif",
    scale: 0.99,
  },
];

export const LIMITS = {
  fontPercentage: { min: 80, max: 200, step: 5 },
  lineHeight: { min: 1.2, max: 2.4, step: 0.1 },
  paddingPercentage: { min: 0, max: 100, step: 5 },
} as const;

export const DEFAULT_SETTINGS: ReaderSettings = {
  preset: "auto",
  backgroundColor: PRESETS.paper.bg,
  textColor: PRESETS.paper.fg,
  fontFamily: "Literata",
  textAlignment: "left",
  lineHeight: 1.7,
  fontPercentage: 100,
  paddingPercentage: 50,
};

const HEX = /^#[0-9a-f]{6}$/i;
const SHORT_HEX = /^#[0-9a-f]{3}$/i;

/** "#abc" → "#AABBCC"; anything that is not a hex colour → null. */
export function normaliseHex(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (HEX.test(v)) return v.toUpperCase();
  if (SHORT_HEX.test(v)) return ("#" + v[1] + v[1] + v[2] + v[2] + v[3] + v[3]).toUpperCase();
  return null;
}

function clampNumber(value: unknown, min: number, max: number, step: number, fallback: number) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  const clamped = Math.min(max, Math.max(min, value));
  const stepped = Math.round((clamped - min) / step) * step + min;
  return Math.round(stepped * 100) / 100;
}

function pick<T extends string>(value: unknown, allowed: readonly T[]): T | null {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : null;
}

const FONT_VALUES = FONTS.map((f) => f.value);
const ALIGN_VALUES: ReaderAlign[] = ["left", "justify", "center", "right"];
const CHOICES: ThemeChoice[] = [...PRESET_ORDER, "custom", "auto"];

/** Decode the raw cookie value (JSON, possibly URI-encoded) into an object. */
function decode(raw: unknown): Record<string, unknown> | null {
  if (raw && typeof raw === "object") return raw as Record<string, unknown>;
  if (typeof raw !== "string" || !raw) return null;
  for (const candidate of [raw, safeDecodeURIComponent(raw)]) {
    if (!candidate) continue;
    try {
      const parsed: unknown = JSON.parse(candidate);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
    } catch {
      /* try the next form */
    }
  }
  return null;
}

function safeDecodeURIComponent(v: string) {
  try {
    return decodeURIComponent(v);
  } catch {
    return null;
  }
}

/**
 * Parse a `read-theme` cookie value. Never throws, never mutates its input.
 * Old cookies (no `preset`) load too: their colours become a custom theme
 * unless they are the old untouched defaults, which mean "no choice yet".
 */
export function parseReaderSettings(raw: unknown): ReaderSettings {
  const src = decode(raw);
  if (!src) return { ...DEFAULT_SETTINGS };

  const legacy = !("preset" in src);
  const bg = normaliseHex(src.backgroundColor);
  const fg = normaliseHex(src.textColor);

  let preset: ThemeChoice = pick(src.preset, CHOICES) ?? "auto";
  if (legacy) {
    // The old reader saved #f6f6f6 on "black" unless someone changed them.
    const untouched = (bg === null || bg === "#F6F6F6") && (fg === null || src.textColor === "black");
    preset = untouched || !bg || !fg ? "auto" : "custom";
  }
  if (preset === "custom" && (!bg || !fg)) preset = "auto";

  const presetDef = preset !== "custom" && preset !== "auto" ? PRESETS[preset] : null;

  let fontFamily = pick(src.fontFamily, FONT_VALUES) ?? DEFAULT_SETTINGS.fontFamily;
  // The old default face was Miller; an old cookie that never changed it gets the new default.
  if (legacy && fontFamily === "Miller") fontFamily = DEFAULT_SETTINGS.fontFamily;

  // Old alignment values were left/center/right; all still valid.
  const textAlignment = pick(src.textAlignment, ALIGN_VALUES) ?? DEFAULT_SETTINGS.textAlignment;

  const lineHeight = clampNumber(src.lineHeight, LIMITS.lineHeight.min, LIMITS.lineHeight.max, LIMITS.lineHeight.step, DEFAULT_SETTINGS.lineHeight);
  const fontPercentage = clampNumber(
    src.fontPercentage,
    LIMITS.fontPercentage.min,
    LIMITS.fontPercentage.max,
    LIMITS.fontPercentage.step,
    DEFAULT_SETTINGS.fontPercentage,
  );
  // Old padding was a multiplier of a pixel padding (default 120); it has no
  // meaning on the new scale, so old cookies start from the default margins.
  const paddingPercentage = legacy
    ? DEFAULT_SETTINGS.paddingPercentage
    : clampNumber(
        src.paddingPercentage,
        LIMITS.paddingPercentage.min,
        LIMITS.paddingPercentage.max,
        LIMITS.paddingPercentage.step,
        DEFAULT_SETTINGS.paddingPercentage,
      );

  return {
    preset,
    backgroundColor: presetDef?.bg ?? bg ?? DEFAULT_SETTINGS.backgroundColor,
    textColor: presetDef?.fg ?? fg ?? DEFAULT_SETTINGS.textColor,
    fontFamily,
    textAlignment,
    lineHeight,
    fontPercentage,
    paddingPercentage,
  };
}

/** Kept for old call sites: parse a raw cookie value. */
export const getTheme = (raw?: string) => parseReaderSettings(raw);

export function serialiseReaderSettings(s: ReaderSettings): string {
  return JSON.stringify({
    preset: s.preset,
    backgroundColor: s.backgroundColor,
    textColor: s.textColor,
    fontFamily: s.fontFamily,
    textAlignment: s.textAlignment,
    lineHeight: s.lineHeight,
    fontPercentage: s.fontPercentage,
    paddingPercentage: s.paddingPercentage,
  });
}

/** Write the cookie (client only). One year, path /read. */
export function saveReaderSettings(s: ReaderSettings) {
  if (typeof document === "undefined") return;
  const value = encodeURIComponent(serialiseReaderSettings(s));
  document.cookie = `${READ_THEME_COOKIE}=${value}; path=${READ_THEME_PATH}; max-age=31536000; samesite=lax`;
}

// --- Colour maths -----------------------------------------------------------

function channel(c: number) {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string) {
  const h = normaliseHex(hex) ?? "#000000";
  const r = parseInt(h.slice(1, 3), 16);
  const g = parseInt(h.slice(3, 5), 16);
  const b = parseInt(h.slice(5, 7), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG contrast ratio between two hex colours (1 to 21). */
export function contrastRatio(a: string, b: string) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function toneOf(bg: string): Tone {
  return luminance(bg) < 0.22 ? "dark" : "light";
}

/** The colours actually on screen. `appTone` resolves "auto". */
export function resolveColours(s: ReaderSettings, appTone: Tone): { bg: string; fg: string; accent: string; tone: Tone; preset: ThemePreset | "custom" } {
  if (s.preset === "custom") {
    const tone = toneOf(s.backgroundColor);
    return {
      bg: s.backgroundColor,
      fg: s.textColor,
      accent: tone === "dark" ? PRESETS.night.accent : PRESETS.paper.accent,
      tone,
      preset: "custom",
    };
  }
  const key: ThemePreset = s.preset === "auto" ? (appTone === "dark" ? "night" : "paper") : s.preset;
  const p = PRESETS[key];
  return { bg: p.bg, fg: p.fg, accent: p.accent, tone: p.tone, preset: key };
}

export function fontStack(font: ReaderFont) {
  return FONTS.find((f) => f.value === font)?.stack ?? FONTS[0].stack;
}

/**
 * Inline CSS variables for the reader root. Colours are omitted in "auto"
 * mode: the stylesheet picks Paper or Night from the app theme before first
 * paint, so the server never has to guess.
 */
export function readerStyleVars(s: ReaderSettings): Record<string, string> {
  const font = FONTS.find((f) => f.value === s.fontFamily) ?? FONTS[0];
  const vars: Record<string, string> = {
    "--r-font": font.stack,
    "--r-scale": String((s.fontPercentage / 100) * font.scale),
    "--r-leading": String(s.lineHeight),
    // Margins: 0 = narrow margins (72ch lines), 100 = wide margins (36ch lines).
    "--r-measure": `${Math.round(72 - (s.paddingPercentage / 100) * 36)}ch`,
    "--r-pad": `${Math.round(12 + (s.paddingPercentage / 100) * 28)}px`,
  };
  if (s.preset !== "auto") {
    const c = resolveColours(s, "light");
    vars["--r-bg"] = c.bg;
    vars["--r-fg"] = c.fg;
    vars["--r-accent"] = c.accent;
  }
  return vars;
}

/** `data-reader-tone` for the root: light, dark, or auto (follow the app theme). */
export function readerTone(s: ReaderSettings): Tone | "auto" {
  if (s.preset === "auto") return "auto";
  return resolveColours(s, "light").tone;
}
