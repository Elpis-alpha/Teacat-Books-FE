"use client";
import { useEffect, useState } from "react";
import { cn } from "@/source/lib/cn";

type Item = { id: string; label: string };

/** "On this page": the h2 headings of the article, highlighted as you read. Wide screens only. */
export default function LegalToc() {
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState("");

  useEffect(() => {
    const heads = Array.from(document.querySelectorAll<HTMLElement>("[data-legal-body] h2[id]"));
    setItems(heads.map((h) => ({ id: h.id, label: h.textContent ?? "" })));
    if (!heads.length) return;
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(vis[0].target.id);
      },
      { rootMargin: "-15% 0px -70% 0px" },
    );
    heads.forEach((h) => io.observe(h));
    return () => io.disconnect();
  }, []);

  if (!items.length) return <div className="hidden xl:block" />;
  return (
    <nav aria-label="On this page" className="hidden xl:block">
      <div className="sticky top-[calc(var(--topbar-h)+2rem)]">
        <p className="mb-3 text-sm font-semibold text-ink">On this page</p>
        <ul className="flex flex-col border-l border-line">
          {items.map((it) => (
            <li key={it.id}>
              <a
                href={`#${it.id}`}
                aria-current={active === it.id ? "location" : undefined}
                className={cn(
                  "-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors duration-(--dur-1)",
                  active === it.id ? "border-leaf font-medium text-ink" : "border-transparent text-ink-2 hover:text-ink",
                )}
              >
                {it.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
