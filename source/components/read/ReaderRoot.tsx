"use client";
import { useLayoutEffect, useState } from "react";
import { readerStyleVars, readerTone, type ReaderSettings } from "@/source/helpers/read";
import { restorePlaceAfterLayout, seedReaderSettings, useReaderSettings } from "./settingsStore";

/**
 * The themed surface of every /read page (the reader, its loading state and
 * its gate screens). Server-rendered from the cookie so first paint is right;
 * live settings changes re-theme it without a reload.
 */
export default function ReaderRoot({
  initial,
  fontClassName,
  children,
}: {
  initial: ReaderSettings;
  fontClassName?: string;
  children: React.ReactNode;
}) {
  useState(() => seedReaderSettings(initial));
  const settings = useReaderSettings(initial);
  const tone = readerTone(settings);
  const vars = readerStyleVars(settings);

  // After a settings change is laid out, put the reader's line back.
  useLayoutEffect(() => {
    restorePlaceAfterLayout();
  }, [settings]);

  // The page around the reader (overscroll, browser UI) takes the reading colour.
  useLayoutEffect(() => {
    const root = document.getElementById("reader-root");
    if (!root) return;
    const html = document.documentElement;
    const bg = getComputedStyle(root).backgroundColor;
    const prevBg = html.style.backgroundColor;
    html.style.backgroundColor = bg;
    const metas = Array.from(document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]'));
    const prev = metas.map((m) => m.getAttribute("content"));
    const paint = () => metas.forEach((m) => m.setAttribute("content", bg));
    paint();
    // The app ThemeProvider writes theme-color in its own mount effect, which
    // runs after this one; repaint once that has happened.
    const raf = requestAnimationFrame(paint);
    return () => {
      cancelAnimationFrame(raf);
      html.style.backgroundColor = prevBg;
      metas.forEach((m, i) => {
        const p = prev[i];
        if (p !== null) m.setAttribute("content", p);
      });
    };
  }, [settings]);

  return (
    <div
      id="reader-root"
      className={["reader-scope", fontClassName].filter(Boolean).join(" ")}
      data-reader-tone={tone}
      data-theme={tone === "auto" ? undefined : tone}
      style={vars as React.CSSProperties}
    >
      {children}
    </div>
  );
}
