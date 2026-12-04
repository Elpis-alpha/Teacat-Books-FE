"use client";
import { ArrowClockwiseIcon, ShoppingBagIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Book, Button, EmptyState, IconButton, Skeleton } from "@/source/components/ui";
import { BlankSlip, ClosedBook, NoResults } from "@/source/components/ui/illustrations";
import { signInHref } from "@/source/lib/auth";
import { formatPrice } from "@/source/lib/format";
import { useAppDispatch } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";

/** Full-page calm states in the reading theme, with a way out. */
function StateFrame({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="fixed inset-x-0 top-0 z-40 flex h-(--r-bar-h) items-center justify-end px-2 md:px-4">
        <IconButton asChild label="Leave the reader" icon={<XIcon />} tooltipSide="bottom">
          <Link href="/my-books">
            <XIcon />
          </Link>
        </IconButton>
      </div>
      <main id="main" className="flex flex-1 items-center font-sans">
        <div className="mx-auto w-full max-w-[46rem] px-(--gutter)">{children}</div>
      </main>
    </>
  );
}

export function SignedOutState() {
  const pathname = usePathname();
  return (
    <StateFrame>
      <EmptyState
        size="page"
        as="h1"
        illustration={<BlankSlip />}
        title="Sign in to read"
        description="Your loans, your library and your place in each book are kept with your account."
        action={
          <Button asChild size="lg">
            <Link href={signInHref(pathname)}>Sign in</Link>
          </Button>
        }
        secondaryAction={
          <Button asChild size="lg" variant="secondary">
            <Link href="/books">Browse the catalogue</Link>
          </Button>
        }
      />
    </StateFrame>
  );
}

export function NoAccessState({
  bookID,
  title,
  mainImage,
  loanEnded = false,
  canBuy = false,
  price,
  helioPayLinkID,
}: {
  bookID: string;
  title?: string;
  mainImage?: string;
  loanEnded?: boolean;
  canBuy?: boolean;
  price?: number | null;
  helioPayLinkID?: string;
}) {
  const dispatch = useAppDispatch();
  return (
    <StateFrame>
      <div className="flex flex-col items-start gap-8 py-16 md:flex-row md:items-center md:gap-12">
        {title && <Book src={mainImage} title={title} size="md" tilt={false} />}
        <EmptyState
          size="inline"
          as="h1"
          className="border-0 p-0 md:p-0"
          illustration={title ? undefined : <ClosedBook />}
          title={loanEnded && title ? <>Your loan for “{title}” has ended.</> : "You need to borrow or buy this book to read it."}
          description={
            loanEnded
              ? "The copy went back on the shelf. Your place and bookmarks are kept if you borrow it again."
              : "Borrow a copy for 14 days, or buy it to keep."
          }
          action={
            <Button asChild size="lg">
              <Link href={`/book/${bookID}`}>{loanEnded ? "Borrow it again" : "View book"}</Link>
            </Button>
          }
          secondaryAction={
            canBuy && typeof price === "number" ? (
              <Button
                size="lg"
                variant="buy"
                leftIcon={<ShoppingBagIcon />}
                onClick={() => dispatch(setModal({ active: true, type: "buy-book", data: `${bookID}:${helioPayLinkID ?? ""}` }))}
              >
                Buy for {formatPrice(price)}
              </Button>
            ) : undefined
          }
        />
      </div>
    </StateFrame>
  );
}

export function NotFoundState() {
  return (
    <StateFrame>
      <EmptyState
        size="page"
        as="h1"
        illustration={<NoResults />}
        title="We could not find this book"
        description="The link may be wrong, or the book is no longer in the library."
        action={
          <Button asChild size="lg">
            <Link href="/my-books">Go to My books</Link>
          </Button>
        }
        secondaryAction={
          <Button asChild size="lg" variant="secondary">
            <Link href="/books">Browse the catalogue</Link>
          </Button>
        }
      />
    </StateFrame>
  );
}

export function LoadErrorState({ message }: { message?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <StateFrame>
      <EmptyState
        size="page"
        as="h1"
        illustration={<ClosedBook />}
        title="This book did not open"
        description={message || "We could not reach the library. Check your connection and try again."}
        action={
          <Button
            size="lg"
            loading={pending}
            loadingText="Trying again…"
            leftIcon={<ArrowClockwiseIcon />}
            onClick={() => start(() => router.refresh())}
          >
            Try again
          </Button>
        }
        secondaryAction={
          <Button asChild size="lg" variant="secondary">
            <Link href="/my-books">Go to My books</Link>
          </Button>
        }
      />
    </StateFrame>
  );
}

/** The title page, as a skeleton (route loading and first paint). */
export function TitlePageSkeleton() {
  return (
    <main id="main" aria-busy="true" className="flex min-h-[100dvh] items-center py-24 font-sans">
      <span className="sr-only">Opening the book…</span>
      <div className="mx-auto grid w-full max-w-[60rem] gap-10 px-(--gutter) md:grid-cols-[auto_1fr] md:items-center md:gap-16">
        <Skeleton className="aspect-[2/3] w-[148px] rounded-cover md:w-[220px]" />
        <div className="flex flex-col items-start">
          <Skeleton className="h-11 w-[min(30rem,90%)] rounded-control md:h-14" />
          <Skeleton className="mt-3 h-11 w-[min(18rem,60%)] rounded-control md:hidden" />
          <Skeleton shape="text" className="mt-4 w-40" />
          <span className="my-8 block h-px w-16 bg-line-strong" aria-hidden />
          <Skeleton className="h-12 w-64 rounded-control" />
          <Skeleton shape="text" className="mt-3 w-44" />
        </div>
      </div>
    </main>
  );
}
