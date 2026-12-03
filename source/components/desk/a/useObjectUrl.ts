"use client";
import { useEffect, useState } from "react";

/** A blob URL for a chosen file, revoked when the file changes or on unmount. */
export function useObjectUrl(file: File | null) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const u = URL.createObjectURL(file);
    setUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [file]);
  return url;
}

export type ImageSpec = { ratio: number; minW: number; minH: number; kind: "cover" | "banner" };

/** A soft (non-blocking) note about an image's shape and size, or null. */
export function useImageNote(file: File | null, spec: ImageSpec) {
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setNote(null);
    if (!file || typeof createImageBitmap !== "function") return;
    createImageBitmap(file)
      .then((bmp) => {
        const { width: w, height: h } = bmp;
        bmp.close?.();
        if (!alive) return;
        const r = w / h;
        const label = spec.kind === "cover" ? "Covers work best at 2:3" : "Banners work best at 16:9";
        if (Math.abs(r / spec.ratio - 1) > 0.15) {
          if (spec.kind === "cover" && r > 1) setNote(`This looks landscape. ${label}.`);
          else if (spec.kind === "banner" && r < 1) setNote(`This looks portrait. ${label}.`);
          else setNote(`This is ${w} by ${h}. ${label}, so the edges will be cropped.`);
        } else if (w < spec.minW || h < spec.minH) {
          setNote(`This is ${w} by ${h}. It looks sharper at ${spec.minW} by ${spec.minH} or larger.`);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [file, spec.ratio, spec.minW, spec.minH, spec.kind]);
  return note;
}
