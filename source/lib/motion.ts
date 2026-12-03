/**
 * Motion tokens and presets (design system section 6).
 * Use these; do not invent durations or easings.
 *
 *   <motion.div {...fadeRise} />
 *   <AnimatePresence>{open && <motion.div key="x" {...pop} />}</AnimatePresence>
 */
import type { Transition, Variants } from "motion/react";

/** Durations in seconds (CSS: --dur-1..4). */
export const dur = {
  1: 0.12,
  2: 0.2,
  3: 0.32,
  4: 0.52,
} as const;

/** Cubic-bezier easings (CSS: --ease-out, --ease-in, --ease-in-out). */
export const ease = {
  out: [0.22, 1, 0.36, 1],
  in: [0.5, 0, 0.75, 0],
  inOut: [0.65, 0, 0.35, 1],
} as const satisfies Record<string, [number, number, number, number]>;

export const spring = {
  /** Layout shifts, tab indicator, chips. */
  snappy: { type: "spring", stiffness: 420, damping: 34 },
  /** Sheets, the book tilt, hero stack. */
  soft: { type: "spring", stiffness: 220, damping: 26 },
} as const satisfies Record<string, Transition>;

/** Entrances: opacity 0, y 8 to rest. */
export const fadeRise = {
  initial: { opacity: 0, y: 8 },
  animate: {
    opacity: 1,
    y: 0,
    transition: { duration: dur[3], ease: ease.out },
  },
  exit: { opacity: 0, transition: { duration: dur[2], ease: ease.in } },
};

/** Plain cross-fade (200 ms), e.g. skeleton to content. */
export const fade = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: dur[2], ease: ease.out } },
  exit: { opacity: 0, transition: { duration: dur[2], ease: ease.in } },
};

/** Menus, popovers, tooltips. Set transform-origin at the trigger. */
export const pop = {
  initial: { opacity: 0, scale: 0.96 },
  animate: {
    opacity: 1,
    scale: 1,
    transition: { duration: dur[2], ease: ease.out },
  },
  exit: {
    opacity: 0,
    scale: 0.98,
    transition: { duration: dur[1], ease: ease.in },
  },
};

/** Dialog: backdrop and panel. */
export const dialog = {
  backdrop: {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: dur[2], ease: ease.out } },
    exit: { opacity: 0, transition: { duration: dur[2], ease: ease.in } },
  },
  panel: {
    initial: { opacity: 0, y: 16, scale: 0.98 },
    animate: { opacity: 1, y: 0, scale: 1, transition: spring.soft },
    exit: {
      opacity: 0,
      y: 8,
      transition: { duration: dur[2], ease: ease.in },
    },
  },
};

export type SheetSide = "left" | "right" | "bottom" | "top";

/** Sheet sliding from an edge with spring.soft. */
export function sheet(side: SheetSide) {
  const off =
    side === "left"
      ? { x: "-100%" }
      : side === "right"
        ? { x: "100%" }
        : side === "top"
          ? { y: "-100%" }
          : { y: "100%" };
  const rest = side === "left" || side === "right" ? { x: 0 } : { y: 0 };
  return {
    backdrop: dialog.backdrop,
    panel: {
      initial: off,
      animate: { ...rest, transition: spring.soft },
      exit: { ...off, transition: { duration: dur[2], ease: ease.in } },
    },
  };
}

/**
 * List stagger: children fadeRise 40 ms apart, capped at 8 items
 * (later items appear with the 8th).
 *
 *   <motion.ul {...listStagger.container}>
 *     {items.map((it, i) => <motion.li key={it.id} {...listItem(i)} />)}
 */
export const listStagger = {
  container: { initial: "initial", animate: "animate", exit: "exit" },
  item: {
    initial: { opacity: 0, y: 8 },
    animate: (i: number = 0) => ({
      opacity: 1,
      y: 0,
      transition: {
        duration: dur[3],
        ease: ease.out,
        delay: Math.min(i, 7) * 0.04,
      },
    }),
    exit: { opacity: 0, transition: { duration: dur[2], ease: ease.in } },
  } satisfies Variants,
};

/** Props for one staggered list child. */
export function listItem(index: number) {
  return {
    variants: listStagger.item,
    initial: "initial",
    animate: "animate",
    exit: "exit",
    custom: index,
  } as const;
}

/** Layout animation transition for reordering, chips, active pills. */
export const layout = { layout: true, transition: spring.snappy } as const;

/** Stamp landing (design system 7.3). */
export const stampMotion = {
  initial: { scale: 1.9, opacity: 0, rotate: -14 },
  animate: {
    scale: 1,
    opacity: 1,
    rotate: -5,
    transition: { duration: 0.18, ease: ease.in },
  },
};
