"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { forwardRef } from "react";
import { startNavigationTransition } from "@/source/lib/viewTransition";

export type TransitionLinkProps = React.ComponentProps<typeof Link>;

/**
 * `next/link` with the cover morph. On a plain left click, if the browser
 * supports view transitions and motion is allowed, the cover inside the
 * nearest `[data-vt-scope]` (or inside the link) that carries `data-vt-name`
 * morphs into the element with the same name on the next page. Otherwise it is
 * an ordinary Link. Same props as `Link`.
 *
 *   <TransitionLink href={`/book/${id}`}>…</TransitionLink>
 */
export const TransitionLink = forwardRef<HTMLAnchorElement, TransitionLinkProps>(
  function TransitionLink({ onClick, href, replace, scroll, ...props }, ref) {
    const router = useRouter();
    return (
      <Link
        ref={ref}
        href={href}
        replace={replace}
        scroll={scroll}
        {...props}
        onClick={(e) => {
          onClick?.(e);
          if (e.defaultPrevented) return;
          if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          const anchor = e.currentTarget;
          if (anchor.target && anchor.target !== "_self") return;
          const url = typeof href === "string" ? href : anchor.getAttribute("href");
          if (!url || /^https?:\/\//.test(url)) return;
          const scope = (anchor.closest("[data-vt-scope]") as HTMLElement | null) ?? anchor;
          const source = scope.querySelector<HTMLElement>("[data-vt-name]");
          if (!source) return;
          const started = startNavigationTransition(
            () => (replace ? router.replace(url, { scroll }) : router.push(url, { scroll })),
            source,
          );
          if (started) e.preventDefault();
        }}
      />
    );
  },
);

export default TransitionLink;
