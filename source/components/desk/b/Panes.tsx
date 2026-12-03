"use client";
import { ArrowDownIcon, ArrowsOutSimpleIcon, DownloadSimpleIcon, FileIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { Book, Dialog } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { cloudinaryUrl } from "@/source/lib/image";
import { formatBytes } from "@/source/components/ui/FileDrop";

/** A labelled before/after pane (tokens match the library's Diff). */
export function Pane({ label, tone, children, className }: { label: string; tone: "before" | "after"; children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-1 flex-col gap-2.5 rounded-[12px] border p-4",
        tone === "before" ? "border-line bg-paper-sunk/60" : "border-leaf/30 bg-leaf-soft/35",
        className,
      )}
    >
      <p className={cn("text-xs", tone === "before" ? "text-ink-3" : "text-leaf")}>{label}</p>
      {children}
    </div>
  );
}

/** Two panes with a small arrow between them. `stack` puts them one above the other. */
export function Panes({ before, after, stack = false, beforeLabel = "Before", afterLabel = "After" }: { before: React.ReactNode; after: React.ReactNode; stack?: boolean; beforeLabel?: string; afterLabel?: string }) {
  return (
    <div className={cn("flex items-stretch gap-2", stack ? "flex-col" : "flex-col sm:flex-row sm:items-center")}>
      <Pane label={beforeLabel} tone="before">
        {before}
      </Pane>
      <ArrowDownIcon aria-hidden className={cn("mx-auto size-4 shrink-0 text-ink-3", !stack && "sm:-rotate-90")} />
      <Pane label={afterLabel} tone="after">
        {after}
      </Pane>
    </div>
  );
}

/** Image preview that opens large in a dialog. `kind` main = portrait book cover, cover = landscape banner. */
export function Enlargeable({ src, kind, title, alt }: { src?: string | null; kind: "main" | "cover"; title: string; alt: string }) {
  const [open, setOpen] = useState(false);
  if (!src) return <p className="text-sm text-ink-3">No image</p>;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Enlarge ${alt}`}
        className={cn(
          "group/zoom relative inline-flex max-w-full cursor-zoom-in rounded-[6px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-leaf",
          kind === "cover" ? "w-full" : "self-start",
        )}
      >
        {kind === "main" ? (
          <Book src={src} title={alt} alt={alt} size="md" tilt={false} />
        ) : (
          <img
            src={cloudinaryUrl(src, { w: 720, ar: "16:9" })}
            alt=""
            loading="lazy"
            className="aspect-video w-full rounded-[6px] bg-paper-sunk object-cover shadow-rest"
          />
        )}
        <span
          aria-hidden
          className="pointer-events-none absolute right-2 top-2 inline-flex size-7 items-center justify-center rounded-full bg-raised/90 text-ink opacity-0 shadow-rest transition-opacity duration-(--dur-1) group-hover/zoom:opacity-100 group-focus-visible/zoom:opacity-100"
        >
          <ArrowsOutSimpleIcon className="size-4" />
        </span>
      </button>
      <Dialog open={open} onOpenChange={setOpen} title={title} size={kind === "main" ? "sm" : "lg"} bodyClassName="flex justify-center pb-6">
        {kind === "main" ? (
          <Book src={src} title={alt} alt={alt} size="xl" tilt={false} />
        ) : (
          <img src={cloudinaryUrl(src, { w: 1600, ar: "16:9" })} alt={alt} className="aspect-video w-full rounded-[8px] bg-paper-sunk object-cover" />
        )}
      </Dialog>
    </>
  );
}

/** Size of a remote file in bytes via HEAD, when the host allows it. */
export function useFileSize(url?: string | null) {
  const [size, setSize] = useState<number | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    fetch(url, { method: "HEAD" })
      .then((r) => {
        const n = Number(r.headers.get("content-length"));
        if (alive && Number.isFinite(n) && n > 0) setSize(n);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [url]);
  return size;
}

/** A manuscript download row: name, size when known, download link. */
export function FileRow({ name, href }: { name: string; href?: string | null }) {
  const size = useFileSize(href);
  if (!href) return <p className="text-sm text-ink-3">No file</p>;
  return (
    <a
      href={href}
      download
      target="_blank"
      rel="noreferrer"
      className="group/file flex items-center gap-3 rounded-control border border-line bg-card px-3 py-2.5 text-sm text-ink transition-colors duration-(--dur-1) hover:border-line-strong"
    >
      <FileIcon aria-hidden className="size-5 shrink-0 text-ink-3" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{name}</span>
        <span className="block text-xs text-ink-3">{size ? `EPUB, ${formatBytes(size)}` : "EPUB"}</span>
      </span>
      <DownloadSimpleIcon aria-hidden className="size-[18px] shrink-0 text-leaf" />
      <span className="sr-only">Download</span>
    </a>
  );
}
