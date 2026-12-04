"use client";
import { cn } from "@/source/lib/cn";
import Link from "next/link";
import { Button, Skeleton } from "@/source/components/ui";
import { signInHref, useUser } from "@/source/lib/auth";

/** The publish button by state: signed out, signed-in reader, approved author. */
function PublishAction() {
  const { status, isAuthor } = useUser();
  if (status === "loading") return <Skeleton shape="control" className="h-12 w-52" />;
  const [href, label] =
    status === "signed-out"
      ? [signInHref("/profile#author"), "Sign in to publish"]
      : isAuthor
        ? ["/author", "Go to the author desk"]
        : ["/profile#author", "Apply to publish"];
  return (
    <Button asChild size="lg" variant="secondary" className="self-start">
      <Link href={href}>{label}</Link>
    </Button>
  );
}

/** "For authors": a band with the desk photo on the right. */
export function ForAuthors() {
  return (
    <section aria-labelledby="authors-title" className="relative isolate overflow-hidden border-t border-line">
      {/* Photo: right half on desktop, fading into the paper; a banner above the text on mobile. */}
      <div aria-hidden className="relative h-56 sm:h-72 lg:absolute lg:inset-y-0 lg:right-0 lg:h-auto lg:w-[58%]">
        <img
          src="/images/authors.jpg"
          alt=""
          width={2000}
          height={1333}
          loading="lazy"
          decoding="async"
          className={cn(
            "size-full object-cover object-[center_75%] lg:object-center lg:[mask-composite:intersect]",
            // Daylight: longer fades from the top and the left, so the photo's
            // dark top-left corner does not smudge the pale paper.
            "[mask-image:linear-gradient(to_bottom,transparent,black_40%,black_60%,transparent)]",
            "lg:[mask-image:linear-gradient(to_right,transparent,transparent_6%,black_60%),linear-gradient(to_bottom,transparent,transparent_4%,black_42%,black_78%,transparent)]",
            // Lamplight: the dark corner sits on dark paper, the original fades are enough.
            "dark:[mask-image:linear-gradient(to_bottom,black_55%,transparent)]",
            "dark:lg:[mask-image:linear-gradient(to_right,transparent,black_42%),linear-gradient(to_bottom,transparent,black_22%,black_78%,transparent)]",
          )}
        />
      </div>
      <div className="container-page relative pb-16 pt-6 md:pb-24 lg:py-28">
        <div className="flex max-w-[30rem] flex-col">
          <h2 id="authors-title" className="font-display text-h2 text-ink">
            Written something? Put it on the shelf.
          </h2>
          <p className="mt-4 text-lead text-ink-2">
            Apply to become an author, upload your EPUB, and set how many copies readers can borrow. Sales go
            straight to your wallet.
          </p>
          <div className="mt-8 min-h-12">
            <PublishAction />
          </div>
        </div>
      </div>
    </section>
  );
}

export default ForAuthors;
