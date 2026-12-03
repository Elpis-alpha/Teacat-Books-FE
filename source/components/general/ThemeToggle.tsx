"use client";
import { DesktopIcon, MoonIcon, SunIcon } from "@phosphor-icons/react";
import { AnimatePresence, motion } from "motion/react";
import { IconButton } from "@/source/components/ui/IconButton";
import { useMounted } from "@/source/lib/hooks/useMounted";
import { dur, ease } from "@/source/lib/motion";
import { useTheme } from "@/source/lib/theme";

const names = { light: "Light theme", dark: "Dark theme", system: "System theme" } as const;
const next = { light: "dark", dark: "system", system: "light" } as const;

/** Sun / moon / monitor icon button that cycles light → dark → system. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, cycleTheme } = useTheme();
  const mounted = useMounted();
  const current = mounted ? theme : "system";
  const Icon = current === "light" ? SunIcon : current === "dark" ? MoonIcon : DesktopIcon;
  return (
    <IconButton
      className={className}
      label={`${names[current]}. Switch to ${names[next[current]].toLowerCase()}`}
      tooltip={names[current]}
      tooltipSide="bottom"
      onClick={cycleTheme}
      icon={
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={current}
            initial={{ opacity: 0, rotate: -40, scale: 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1, transition: { duration: dur[2], ease: ease.out } }}
            exit={{ opacity: 0, rotate: 40, scale: 0.8, transition: { duration: dur[1], ease: ease.in } }}
            className="inline-flex"
          >
            <Icon />
          </motion.span>
        </AnimatePresence>
      }
    />
  );
}

export default ThemeToggle;
