"use client";
/**
 * Last-resort boundary: replaces the root layout, so it is self-contained
 * (own <html>, global CSS, no providers, system fonts as fallback).
 */
import Link from "next/link";
import { useEffect } from "react";
import { EmptyShelf } from "@/source/components/ui/illustrations";
import { themeScript } from "@/source/lib/theme";
import "./styles/globals.css";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>Something went wrong | Teacat Books</title>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <main id="main" className="container-page flex flex-1 flex-col items-center justify-center gap-5 py-24 text-center">
          <EmptyShelf className="h-auto w-44 text-ink-3" />
          <h1 className="font-display text-h2 text-ink">Something went wrong on our side.</h1>
          <p className="measure text-body text-ink-2">
            The library could not be shown. Trying again usually helps.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex h-12 items-center rounded-control bg-leaf px-6 font-semibold text-on-leaf hover:bg-leaf-hover"
            >
              Try again
            </button>
            <Link
              href="/"
              className="inline-flex h-12 items-center rounded-control border border-line bg-card px-6 font-semibold text-ink hover:border-line-strong"
            >
              Go home
            </Link>
          </div>
        </main>
      </body>
    </html>
  );
}
