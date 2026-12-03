"use client";
import { XIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/source/components/ui";
import { spring } from "@/source/lib/motion";

export type Chip = { id: string; label: string; remove: () => void };

/** Removable chips for every active filter, plus "Clear all". Chips animate in and out with `layout`. */
export function ActiveFilters({ chips, onClearAll }: { chips: Chip[]; onClearAll: () => void }) {
  return (
    <AnimatePresence initial={false}>
      {chips.length > 0 && (
        <motion.div
          key="chips"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="overflow-hidden"
        >
          <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2 pt-4">
            <AnimatePresence initial={false} mode="popLayout">
              {chips.map((c) => (
                <motion.li
                  key={c.id}
                  layout
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={spring.snappy}
                  className="max-w-full"
                >
                  <button
                    type="button"
                    onClick={c.remove}
                    aria-label={`Remove filter: ${c.label}`}
                    className="group inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-leaf/30 bg-leaf-soft pl-3 pr-2 text-sm font-medium text-ink transition-colors duration-(--dur-1) ease-out hover:border-leaf pointer-coarse:h-10"
                  >
                    <span className="truncate">{c.label}</span>
                    <XIcon aria-hidden weight="bold" className="size-3.5 shrink-0 text-ink-2 group-hover:text-ink" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
            <motion.li layout transition={spring.snappy}>
              <Button variant="link" size="sm" onClick={onClearAll}>
                Clear all
              </Button>
            </motion.li>
          </ul>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
