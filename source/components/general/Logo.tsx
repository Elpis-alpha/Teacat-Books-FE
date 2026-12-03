import Link from "next/link";
import { cn } from "@/source/lib/cn";

export type LogoProps = {
  /** Mark size in px (28–32 in the nav). */
  size?: number;
  /** Render as a link to "/". Default true. */
  link?: boolean;
  className?: string;
  /** Wordmark text classes (size). */
  wordClassName?: string;
};

/** The cat mark beside "Teacat" in Young Serif. */
export function Logo({ size = 30, link = true, className, wordClassName }: LogoProps) {
  const inner = (
    <>
      <img
        src="/favicon-96x96.png"
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-[7px]"
        style={{ width: size, height: size }}
      />
      <span className={cn("font-display text-[1.375rem] leading-none tracking-[-0.01em] text-ink", wordClassName)}>
        Teacat
      </span>
    </>
  );
  if (!link) return <span className={cn("inline-flex items-center gap-2.5", className)}>{inner}</span>;
  return (
    <Link
      href="/"
      aria-label="Teacat Books, home"
      className={cn("inline-flex items-center gap-2.5 rounded-[8px] outline-offset-4", className)}
    >
      {inner}
    </Link>
  );
}

export default Logo;
