import Link from "next/link";
import { creditFor } from "@/source/lib/credits";

const SRC = "/images/signin.jpg";

/**
 * Split layout for sign-in and forgot password: the form on paper, a library
 * photograph beside it (a strip above it on small screens).
 */
export function AuthLayout({ children }: { children: React.ReactNode }) {
  const credit = creditFor(SRC);
  return (
    <main
      id="main"
      tabIndex={-1}
      className="grid min-h-[calc(100dvh-var(--topbar-h))] flex-1 grid-rows-[auto_1fr] focus:outline-none lg:grid-cols-2 lg:grid-rows-1"
    >
      <div className="relative h-40 overflow-hidden bg-paper-sunk lg:order-2 lg:h-auto">
        <img
          src={SRC}
          alt=""
          width={credit?.width ?? 1500}
          height={credit?.height ?? 2000}
          className="absolute inset-0 size-full object-cover"
          fetchPriority="high"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-scrim via-scrim/30 to-transparent lg:via-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-5 text-white lg:p-10">
          <p className="hidden font-display text-h2 text-balance lg:block">Fourteen days. One copy. Yours.</p>
          {credit && (
            <p className="text-xs text-white/80">
              Photo by{" "}
              <a href={credit.photographerUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
                {credit.photographer}
              </a>{" "}
              on{" "}
              <a href={credit.photoUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-white">
                Unsplash
              </a>
            </p>
          )}
        </div>
      </div>
      <div className="flex items-start justify-center px-5 py-10 md:px-10 lg:items-center lg:order-1 lg:py-16">
        <div className="w-full max-w-[400px]">{children}</div>
      </div>
    </main>
  );
}

export function AuthLegalLine() {
  return (
    <p className="text-xs text-ink-3">
      By continuing you agree to the{" "}
      <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
        Terms
      </Link>{" "}
      and{" "}
      <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
        Privacy Policy
      </Link>
      .
    </p>
  );
}
