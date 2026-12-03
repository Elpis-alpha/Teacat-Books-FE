import Link from "next/link";
import { Button } from "@/source/components/ui";
import { cn } from "@/source/lib/cn";
import { HeroStack } from "./HeroStack";
import type { DemoDates, HeroBook } from "./types";

/**
 * The one load animation on the page: headline lines rise in (fadeRise,
 * 60 ms apart). CSS `@starting-style`, so it plays on the server-rendered
 * first paint without waiting for JavaScript; browsers without it show the
 * text at rest.
 */
const rise =
  "transition-[opacity,translate] duration-(--dur-3) ease-(--ease-out) starting:translate-y-2 starting:opacity-0";

/** The front desk: what Teacat is, and a stack of featured books to borrow. */
export function Hero({
  books,
  dates,
}: {
  books: HeroBook[];
  dates: DemoDates;
}) {
  return (
    <section
      aria-labelledby="hero-title"
      className="container-page pb-16 pt-8 md:pb-20 md:pt-14 lg:pb-24 lg:pt-16 xl:pt-20"
    >
      <div className="grid items-start lg:grid-cols-[minmax(0,1fr)_auto] lg:grid-rows-[auto_1fr] lg:gap-x-12">
        {/*
          Phones: the two sentences flow and balance. md and up: three set lines.
          lg: the headline spans the row above the stack. xl: it sits in the left
          column and its long first line runs out above the books, which start below it.
        */}
        {/* Below xl the wrapper dissolves so its children sit in the grid themselves. */}
        <div className="contents xl:col-start-1 xl:row-start-1 xl:flex xl:flex-col xl:self-center xl:pb-10">
          <h1
            id="hero-title"
            className="font-display text-display text-ink md:text-h1 lg:col-span-2"
          >
            <span className={cn("block md:whitespace-nowrap", rise)}>
              Every copy has a number.
            </span>{" "}
            <span
              className={cn(
                "md:block md:whitespace-nowrap",
                rise,
                "delay-[60ms]",
              )}
            >
              One of them is yours
            </span>{" "}
            <span
              className={cn(
                "md:block md:whitespace-nowrap",
                rise,
                "delay-[120ms]",
              )}
            >
              for fourteen days.
            </span>
          </h1>
          <div
            className={cn(
              "mt-6 flex max-w-[34rem] flex-col md:mt-8 lg:col-start-1 lg:row-start-2",
              rise,
              "delay-[180ms]",
            )}
          >
            <p className="text-lead text-ink-2">
              Teacat is a lending library for independent fiction. Borrow a
              numbered copy free, or buy the book and keep it.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-3 md:mt-10">
              <Button asChild size="lg">
                <Link href="/books">Browse the catalogue</Link>
              </Button>
              <Button
                asChild
                variant="link"
                size="lg"
                className="max-sm:min-h-11"
              >
                <a href="#lending">How lending works</a>
              </Button>
            </div>
          </div>
        </div>
        <div className="mt-14 md:mt-16 lg:col-start-2 lg:row-start-2 lg:mt-8 lg:justify-self-end xl:row-span-1 xl:row-start-1 xl:mt-14">
          <HeroStack books={books} dates={dates} />
        </div>
      </div>
    </section>
  );
}

export default Hero;
