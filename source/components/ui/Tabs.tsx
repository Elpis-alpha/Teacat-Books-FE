"use client";
import * as RT from "@radix-ui/react-tabs";
import { motion } from "motion/react";
import { createContext, useContext, useId, useState } from "react";
import { cn } from "@/source/lib/cn";
import { spring } from "@/source/lib/motion";

const TabsCtx = createContext<{ value: string | undefined; layoutId: string }>({
  value: undefined,
  layoutId: "tabs",
});

export type TabsProps = Omit<React.ComponentPropsWithoutRef<typeof RT.Root>, "orientation">;

/**
 * Underline tabs with a sliding indicator.
 *
 *   <Tabs defaultValue="loan">
 *     <TabsList aria-label="My books">
 *       <TabsTrigger value="loan">On loan</TabsTrigger>
 *       <TabsTrigger value="library" count={12}>Your library</TabsTrigger>
 *     </TabsList>
 *     <TabsContent value="loan">…</TabsContent>
 *   </Tabs>
 */
export function Tabs({ value: valueProp, defaultValue, onValueChange, className, ...props }: TabsProps) {
  const [inner, setInner] = useState(defaultValue);
  const value = valueProp ?? inner;
  const layoutId = useId();
  return (
    <TabsCtx.Provider value={{ value, layoutId }}>
      <RT.Root
        value={value}
        onValueChange={(v) => {
          if (valueProp === undefined) setInner(v);
          onValueChange?.(v);
        }}
        className={cn("flex flex-col", className)}
        {...props}
      />
    </TabsCtx.Provider>
  );
}

export function TabsList({ className, ...props }: React.ComponentPropsWithoutRef<typeof RT.List>) {
  return (
    <RT.List
      className={cn(
        "no-scrollbar relative flex gap-6 overflow-x-auto border-b border-line",
        className,
      )}
      {...props}
    />
  );
}

export type TabsTriggerProps = React.ComponentPropsWithoutRef<typeof RT.Trigger> & {
  /** Small count after the label. */
  count?: number;
  icon?: React.ReactNode;
};

export function TabsTrigger({ className, children, value, count, icon, ...props }: TabsTriggerProps) {
  const ctx = useContext(TabsCtx);
  const active = ctx.value === value;
  return (
    <RT.Trigger
      value={value}
      className={cn(
        "group relative -mb-px inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap text-sm font-semibold",
        "text-ink-3 transition-colors duration-(--dur-1) ease-out hover:text-ink data-[state=active]:text-ink",
        "disabled:cursor-not-allowed disabled:opacity-45 [&_svg]:size-[18px]",
        className,
      )}
      {...props}
    >
      {icon}
      {children}
      {typeof count === "number" && (
        <span
          className={cn(
            "rounded-full px-1.5 py-px text-xs tabular-nums",
            active ? "bg-leaf-soft text-leaf" : "bg-paper-sunk text-ink-3",
          )}
        >
          {count}
        </span>
      )}
      {active && (
        <motion.span
          layoutId={ctx.layoutId}
          transition={spring.snappy}
          className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-leaf"
        />
      )}
    </RT.Trigger>
  );
}

export function TabsContent({ className, ...props }: React.ComponentPropsWithoutRef<typeof RT.Content>) {
  return <RT.Content className={cn("pt-6 focus-visible:outline-none", className)} {...props} />;
}

export default Tabs;
