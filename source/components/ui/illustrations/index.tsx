/**
 * Small line illustrations for empty and error states. 1.5 px strokes in
 * `currentColor`, 160×120 viewBox; size and colour them with classes:
 *
 *   <EmptyShelf className="h-28 w-auto text-ink-3" />
 */
import { cn } from "@/source/lib/cn";

type IllustrationProps = React.SVGProps<SVGSVGElement> & { className?: string; title?: string };

function Svg({ className, title, children, ...props }: IllustrationProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 160 120"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      className={cn("h-[120px] w-[160px]", className)}
      {...props}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  );
}

const soft = { fill: "currentColor", fillOpacity: 0.08 } as const;

/** A shelf with a bookend and one book lying down. */
export function EmptyShelf(props: IllustrationProps) {
  return (
    <Svg {...props}>
      {/* shelf */}
      <rect x="14" y="84" width="132" height="8" rx="1.5" {...soft} />
      <path d="M30 92v10M130 92v10" />
      <path d="M30 98h7M130 98h-7" />
      {/* bookend */}
      <path d="M26 84V54h3v30" />
      <path d="M29 84h10" />
      {/* leaning book */}
      <g transform="rotate(14 46 84)">
        <rect x="32" y="40" width="13" height="44" rx="1.5" {...soft} />
        <path d="M35 48h7M35 76h7" />
      </g>
      {/* lying book */}
      <rect x="92" y="74" width="40" height="10" rx="1.5" {...soft} />
      <path d="M98 74v10M126 74v10" />
      {/* dust */}
      <path d="M64 80h5M74 81h3M80 80h6" strokeOpacity=".5" />
    </Svg>
  );
}

/** A loan slip with an empty stamp box. */
export function BlankSlip(props: IllustrationProps) {
  return (
    <Svg {...props}>
      <g transform="rotate(-4 80 60)">
        <rect x="30" y="20" width="100" height="80" rx="2" {...soft} />
        <path d="M40 34h44" />
        <path d="M40 42h26" strokeOpacity=".6" />
        <path d="M30 52h100M80 52v32M30 84h100" />
        <path d="M40 62h22M40 70h30" strokeOpacity=".6" />
        <rect x="88" y="60" width="34" height="18" rx="2" strokeDasharray="3 3" />
        <path d="M40 92h50" strokeOpacity=".5" />
      </g>
    </Svg>
  );
}

/** A closed book standing at a slight angle. */
export function ClosedBook(props: IllustrationProps) {
  return (
    <Svg {...props}>
      <path d="M56 22h50a3 3 0 0 1 3 3v74a3 3 0 0 1-3 3H56" {...soft} />
      <path d="M56 22a6 6 0 0 0-6 6v68a6 6 0 0 0 6 6" />
      <path d="M56 22v80" />
      <path d="M109 30h4v66h-4" />
      <path d="M113 34h3v58h-3" strokeOpacity=".6" />
      <path d="M68 44h30M72 52h22" />
      <path d="M68 86h22" strokeOpacity=".5" />
      <path d="M40 108h80" strokeOpacity=".5" />
    </Svg>
  );
}

/** An open book. */
export function OpenBook(props: IllustrationProps) {
  return (
    <Svg {...props}>
      <path d="M80 36c-12-8-30-10-50-8v62c20-2 38 0 50 8" {...soft} />
      <path d="M80 36c12-8 30-10 50-8v62c-20-2-38 0-50 8" {...soft} />
      <path d="M80 36v62" />
      <path d="M40 42c10-1 20 0 30 4M40 52c10-1 20 0 30 4M40 62c10-1 20 0 30 4M40 72c8-1 16 0 22 2" strokeOpacity=".6" />
      <path d="M120 42c-10-1-20 0-30 4M120 52c-10-1-20 0-30 4M120 62c-10-1-20 0-30 4" strokeOpacity=".6" />
      <path d="M26 96c20-2 38 0 54 8 16-8 34-10 54-8" />
    </Svg>
  );
}

/** A magnifier over an empty shelf. */
export function NoResults(props: IllustrationProps) {
  return (
    <Svg {...props}>
      <rect x="14" y="88" width="132" height="7" rx="1.5" {...soft} />
      <path d="M30 95v9M130 95v9" />
      <circle cx="74" cy="50" r="22" {...soft} />
      <path d="M90 66l18 18" strokeWidth={3} />
      <path d="M64 44c2-5 7-8 12-8" strokeOpacity=".6" />
      <path d="M118 84h10M22 84h8" strokeOpacity=".5" />
    </Svg>
  );
}

/** An in-tray with an envelope (empty desk queues). */
export function Mailbox(props: IllustrationProps) {
  return (
    <Svg {...props}>
      <path d="M24 70l14-30h84l14 30v24a3 3 0 0 1-3 3H27a3 3 0 0 1-3-3z" {...soft} />
      <path d="M24 70h34l6 10h32l6-10h34" />
      <rect x="54" y="26" width="52" height="34" rx="2" fill="var(--paper, transparent)" />
      <path d="M54 28l26 18 26-18" />
    </Svg>
  );
}

/** A ticket stub with a perforation. */
export function Ticket(props: IllustrationProps) {
  return (
    <Svg {...props}>
      <g transform="rotate(-6 80 60)">
        <path
          d="M28 34h104v16a8 8 0 0 0 0 20v16H28V70a8 8 0 0 0 0-20z"
          {...soft}
        />
        <path d="M104 36v48" strokeDasharray="3 4" />
        <path d="M40 48h46M40 58h34" />
        <path d="M40 72h24" strokeOpacity=".6" />
        <path d="M114 52v16" strokeOpacity=".6" />
      </g>
    </Svg>
  );
}

export const illustrations = { EmptyShelf, BlankSlip, ClosedBook, OpenBook, NoResults, Mailbox, Ticket };
