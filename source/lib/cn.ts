import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/**
 * tailwind-merge needs to know our custom theme names, otherwise it treats
 * `text-h1` and `text-ink` as the same group and drops one of them.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["display", "h1", "h2", "h3", "lead", "body", "read"],
      radius: ["slip", "control", "card", "sheet"],
      shadow: ["rest", "lift", "float"],
      color: [
        "paper",
        "paper-sunk",
        "card",
        "raised",
        "ink",
        "ink-2",
        "ink-3",
        "line",
        "line-strong",
        "leaf",
        "leaf-hover",
        "on-leaf",
        "leaf-soft",
        "tea",
        "tea-ink",
        "on-tea",
        "tea-soft",
        "stamp",
        "on-stamp",
        "stamp-soft",
        "sky",
        "sky-soft",
        "scrim",
      ],
      font: ["display", "sans", "reading", "miller", "proxima"],
    },
    classGroups: {
      rounded: ["rounded-cover"],
    },
  },
});

/** Join class names and resolve Tailwind conflicts (last one wins). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
