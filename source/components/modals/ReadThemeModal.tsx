"use client";
/**
 * Reading settings (ui.modal type "set-theme"). A side panel on desktop with
 * no scrim, a short bottom sheet on phones, so the text behind stays visible
 * and every change previews live. Changes save to the `read-theme` cookie on
 * their own (300 ms after the last one); there is no Save button.
 */
import {
  CheckIcon,
  TextAlignCenterIcon,
  TextAlignJustifyIcon,
  TextAlignLeftIcon,
  TextAlignRightIcon,
  WarningIcon,
} from "@phosphor-icons/react";
import { useId, useRef, useState } from "react";
import { getReaderSettings, updateReaderSettings, useReaderSettings } from "@/source/components/read/settingsStore";
import ReaderSheet from "@/source/components/read/ReaderSheet";
import { Accordion, AccordionItem, Button, Input, SegmentedControl, Slider, useModalSlot } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { useTheme } from "@/source/lib/theme";
import {
  contrastRatio,
  DEFAULT_SETTINGS,
  FONTS,
  LIMITS,
  normaliseHex,
  PRESET_ORDER,
  PRESETS,
  resolveColours,
  type ReaderAlign,
  type ReaderFont,
  type ThemePreset,
} from "@/source/helpers/read";

const SHORTCUTS: [string, string][] = [
  ["← or [", "Previous chapter"],
  ["→ or ]", "Next chapter"],
  ["C", "Contents"],
  ["S", "Reading settings"],
  ["B", "Bookmark this chapter"],
  ["F", "Full screen"],
  ["Esc", "Close a panel"],
  ["Space", "Next screen"],
];

/** Roving-tabindex radio group: arrow keys move and select. */
function useRoving<V extends string>(values: V[], value: V, onChange: (v: V) => void) {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const i = Math.max(0, values.indexOf(value));
    const next = (i + dir + values.length) % values.length;
    onChange(values[next]);
    refs.current[next]?.focus();
  };
  const props = (v: V, i: number) => ({
    ref: (el: HTMLElement | null) => {
      refs.current[i] = el;
    },
    role: "radio" as const,
    "aria-checked": v === value,
    tabIndex: v === value ? 0 : -1,
    onKeyDown,
    onClick: () => onChange(v),
  });
  return props;
}

function Group({ label, value, children, id }: { label: string; value?: React.ReactNode; children: React.ReactNode; id: string }) {
  return (
    <section aria-labelledby={id} className="border-t border-line py-5 first:border-t-0 first:pt-1">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 id={id} className="text-sm font-semibold text-ink">
          {label}
        </h3>
        {value !== undefined && <span className="text-sm text-ink-2 tabular-nums">{value}</span>}
      </div>
      {children}
    </section>
  );
}

function ColourField({ label, value, onValid }: { label: string; value: string; onValid: (hex: string) => void }) {
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    // The colour changed elsewhere (picker or preset): show it.
    setLastValue(value);
    setText(value);
    setError(null);
  }
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={`${id}-hex`} className="text-xs text-ink-2">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={`${label} colour picker`}
          value={value}
          onChange={(e) => {
            const hex = normaliseHex(e.target.value);
            if (hex) onValid(hex);
          }}
          className="size-11 shrink-0 cursor-pointer rounded-control border border-line bg-card p-1 [&::-webkit-color-swatch]:rounded-[6px] [&::-webkit-color-swatch]:border-0 [&::-webkit-color-swatch-wrapper]:p-0 [&::-moz-color-swatch]:rounded-[6px] [&::-moz-color-swatch]:border-0"
        />
        <Input
          id={`${id}-hex`}
          value={text}
          inputSize="sm"
          spellCheck={false}
          autoComplete="off"
          maxLength={7}
          invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          className="font-mono uppercase"
          onChange={(e) => {
            const v = e.target.value;
            setText(v);
            const hex = normaliseHex(v.startsWith("#") ? v : `#${v}`);
            if (hex) {
              setError(null);
              onValid(hex);
            }
          }}
          onBlur={() => {
            const hex = normaliseHex(text.startsWith("#") ? text : `#${text}`);
            setError(hex ? null : "Enter a colour like #F1E4CC.");
          }}
        />
      </div>
      {error && (
        <p id={`${id}-err`} role="alert" className="text-xs text-stamp">
          {error}
        </p>
      )}
    </div>
  );
}

export default function ReadThemeModal() {
  const { open, close, onExitComplete } = useModalSlot();
  const settings = useReaderSettings(getReaderSettings());
  const { resolvedTheme } = useTheme();
  const colours = resolveColours(settings, resolvedTheme);
  const uid = useId();

  const themeValues: (ThemePreset | "custom")[] = [...PRESET_ORDER, "custom"];
  const themeProps = useRoving(themeValues, colours.preset, (v) => {
    if (v === "custom") {
      updateReaderSettings({ preset: "custom", backgroundColor: colours.bg, textColor: colours.fg });
    } else {
      updateReaderSettings({ preset: v, backgroundColor: PRESETS[v].bg, textColor: PRESETS[v].fg });
    }
  });
  const fontValues = FONTS.map((f) => f.value);
  const fontProps = useRoving<ReaderFont>(fontValues, settings.fontFamily, (v) => updateReaderSettings({ fontFamily: v }));

  const ratio = contrastRatio(colours.bg, colours.fg);
  const marginsWord =
    settings.paddingPercentage <= 20 ? "Narrow" : settings.paddingPercentage >= 80 ? "Wide" : "Medium";

  return (
    <ReaderSheet
      open={open}
      onOpenChange={(v) => !v && close()}
      onExitComplete={onExitComplete}
      side="right"
      width={380}
      modal={false}
      mobileMaxHeight="60dvh"
      title="Reading settings"
      footer={
        <Button
          variant="ghost"
          size="sm"
          onClick={() => updateReaderSettings({ ...DEFAULT_SETTINGS })}
          className="-ml-3"
        >
          Reset to defaults
        </Button>
      }
    >
      <Group label="Theme" id={`${uid}-theme`}>
        <div role="radiogroup" aria-labelledby={`${uid}-theme`} className="grid grid-cols-3 gap-2">
          {themeValues.map((v, i) => {
            const selected = v === colours.preset;
            const bg = v === "custom" ? (settings.preset === "custom" ? settings.backgroundColor : null) : PRESETS[v].bg;
            const fg = v === "custom" ? (settings.preset === "custom" ? settings.textColor : null) : PRESETS[v].fg;
            return (
              <button
                key={v}
                type="button"
                {...themeProps(v, i)}
                className={cn(
                  "group flex flex-col items-center gap-1.5 rounded-control p-1.5 pb-2 text-xs transition-colors duration-(--dur-1) ease-out",
                  selected ? "bg-leaf-soft text-ink" : "text-ink-2 hover:bg-ink/[.05] hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "relative flex h-12 w-full items-center justify-center rounded-[8px] font-reading text-[1.0625rem]",
                    "outline outline-1 -outline-offset-1 outline-[color-mix(in_oklab,currentColor_18%,transparent)]",
                    selected && "outline-2 outline-leaf",
                  )}
                  style={
                    bg && fg
                      ? { backgroundColor: bg, color: fg }
                      : { background: `linear-gradient(135deg, ${PRESETS.paper.bg} 0 50%, ${PRESETS.night.bg} 50% 100%)`, color: "transparent" }
                  }
                  aria-hidden
                >
                  {bg && fg ? "Aa" : ""}
                  {v === "custom" && !(bg && fg) && (
                    <span className="absolute inset-0 flex items-center justify-center">
                      <span className="rounded-full bg-raised px-1.5 text-[0.6875rem] font-sans font-semibold text-ink">Aa</span>
                    </span>
                  )}
                  {selected && (
                    <CheckIcon
                      weight="bold"
                      className="absolute right-1 top-1 size-3.5 rounded-full bg-leaf p-0.5 text-on-leaf"
                    />
                  )}
                </span>
                {v === "custom" ? "Custom" : PRESETS[v].name}
              </button>
            );
          })}
        </div>
        {settings.preset === "custom" && (
          <div className="mt-4 flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-3">
              <ColourField
                label="Background"
                value={settings.backgroundColor}
                onValid={(hex) => updateReaderSettings({ preset: "custom", backgroundColor: hex })}
              />
              <ColourField
                label="Text"
                value={settings.textColor}
                onValid={(hex) => updateReaderSettings({ preset: "custom", textColor: hex })}
              />
            </div>
            {ratio < 4.5 ? (
              <p className="flex items-start gap-2 text-sm text-tea-ink" role="status">
                <WarningIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                Low contrast: this may be hard to read.
              </p>
            ) : (
              <p className="text-xs text-ink-3 tabular-nums">Contrast {ratio.toFixed(1)} to 1</p>
            )}
          </div>
        )}
      </Group>

      <Group label="Typeface" id={`${uid}-font`}>
        <div role="radiogroup" aria-labelledby={`${uid}-font`} className="flex flex-col gap-1">
          {FONTS.map((f, i) => {
            const selected = f.value === settings.fontFamily;
            return (
              <button
                key={f.value}
                type="button"
                {...fontProps(f.value, i)}
                className={cn(
                  "flex min-h-11 items-center justify-between gap-3 rounded-control px-3 text-left transition-colors duration-(--dur-1) ease-out",
                  selected ? "bg-leaf-soft text-ink" : "text-ink-2 hover:bg-ink/[.05] hover:text-ink",
                )}
              >
                <span style={{ fontFamily: f.stack }} className="text-[1.0625rem] leading-tight">
                  {f.label}
                </span>
                {selected && <CheckIcon weight="bold" className="size-4 text-leaf" aria-hidden />}
              </button>
            );
          })}
        </div>
      </Group>

      <Group label="Size" id={`${uid}-size`} value={`${settings.fontPercentage}%`}>
        <div className="flex items-center gap-3">
          <span aria-hidden className="font-reading text-sm text-ink-2">
            A
          </span>
          <Slider
            aria-label="Text size"
            min={LIMITS.fontPercentage.min}
            max={LIMITS.fontPercentage.max}
            step={LIMITS.fontPercentage.step}
            value={settings.fontPercentage}
            onValueChange={(v) => updateReaderSettings({ fontPercentage: v })}
            getValueText={(v) => `${v}%`}
          />
          <span aria-hidden className="font-reading text-[1.5rem] leading-none text-ink-2">
            A
          </span>
        </div>
      </Group>

      <Group label="Line spacing" id={`${uid}-lh`} value={settings.lineHeight.toFixed(1)}>
        <Slider
          aria-label="Line spacing"
          min={LIMITS.lineHeight.min}
          max={LIMITS.lineHeight.max}
          step={LIMITS.lineHeight.step}
          value={settings.lineHeight}
          onValueChange={(v) => updateReaderSettings({ lineHeight: Math.round(v * 10) / 10 })}
          getValueText={(v) => v.toFixed(1)}
        />
      </Group>

      <Group label="Margins" id={`${uid}-margins`} value={marginsWord}>
        <Slider
          aria-label="Margins"
          min={LIMITS.paddingPercentage.min}
          max={LIMITS.paddingPercentage.max}
          step={LIMITS.paddingPercentage.step}
          value={settings.paddingPercentage}
          onValueChange={(v) => updateReaderSettings({ paddingPercentage: v })}
          getValueText={(v) => (v <= 20 ? "Narrow" : v >= 80 ? "Wide" : "Medium")}
        />
        <div className="mt-1.5 flex justify-between text-xs text-ink-3" aria-hidden>
          <span>Narrow</span>
          <span>Wide</span>
        </div>
      </Group>

      <Group label="Alignment" id={`${uid}-align`}>
        <SegmentedControl<ReaderAlign>
          aria-label="Alignment"
          block
          size="sm"
          value={settings.textAlignment}
          onValueChange={(v) => updateReaderSettings({ textAlignment: v })}
          options={[
            { value: "left", label: "Left", icon: <TextAlignLeftIcon /> },
            { value: "justify", label: "Justified", icon: <TextAlignJustifyIcon /> },
            { value: "center", label: "Centre", icon: <TextAlignCenterIcon /> },
            { value: "right", label: "Right", icon: <TextAlignRightIcon /> },
          ]}
        />
      </Group>

      <Accordion type="single" collapsible className="border-t border-line">
        <AccordionItem value="keys" title="Keyboard shortcuts" level={3}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 pb-2 text-sm">
            {SHORTCUTS.map(([k, what]) => (
              <div key={k} className="contents">
                <dt>
                  <kbd className="rounded-[5px] border border-line bg-card px-1.5 py-0.5 font-sans text-xs text-ink">{k}</kbd>
                </dt>
                <dd className="text-ink-2">{what}</dd>
              </div>
            ))}
          </dl>
        </AccordionItem>
      </Accordion>
    </ReaderSheet>
  );
}
