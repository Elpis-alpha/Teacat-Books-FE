"use client";
import { CaretDownIcon } from "@phosphor-icons/react";
import * as RA from "@radix-ui/react-accordion";
import { cn } from "@/source/lib/cn";

/**
 * Disclosure list (FAQ, filter groups).
 *
 *   <Accordion type="single" collapsible>
 *     <AccordionItem value="a" title="How long is a loan?">Fourteen days…</AccordionItem>
 *   </Accordion>
 */
export function Accordion({ className, ...props }: React.ComponentPropsWithoutRef<typeof RA.Root>) {
  return <RA.Root className={cn("divide-y divide-line border-y border-line", className)} {...(props as any)} />;
}

export type AccordionItemProps = Omit<React.ComponentPropsWithoutRef<typeof RA.Item>, "title"> & {
  title: React.ReactNode;
  /** Heading level for the trigger. Default 3. */
  level?: 2 | 3 | 4;
};

export function AccordionItem({ title, children, className, level = 3, ...props }: AccordionItemProps) {
  const Heading = (`h${level}` as "h2" | "h3" | "h4");
  return (
    <RA.Item className={cn("group", className)} {...props}>
      <RA.Header asChild>
        <Heading className="m-0">
          <RA.Trigger className="flex min-h-14 w-full items-center justify-between gap-4 py-3 text-left text-body font-semibold text-ink transition-colors duration-(--dur-1) hover:text-leaf">
            {title}
            <CaretDownIcon
              aria-hidden
              className="size-[18px] shrink-0 text-ink-3 transition-transform duration-(--dur-2) ease-out group-data-[state=open]:rotate-180"
            />
          </RA.Trigger>
        </Heading>
      </RA.Header>
      <RA.Content className="overflow-hidden text-ink-2 data-[state=open]:animate-[fade-in_var(--dur-3)_var(--ease-out)]">
        <div className="pb-5">{children}</div>
      </RA.Content>
    </RA.Item>
  );
}

export default Accordion;
