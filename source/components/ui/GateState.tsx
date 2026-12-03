"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signInHref } from "@/source/lib/auth";
import { Button } from "./Button";
import { EmptyState } from "./EmptyState";
import { BlankSlip, ClosedBook, Ticket } from "./illustrations";
import { PageShell } from "./PageShell";

export type GateKind = "signed-out" | "not-admin" | "not-author";

export type GateStateProps = {
  kind: GateKind;
  /** Override the copy. */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Render without PageShell (inside an existing main). */
  bare?: boolean;
};

/**
 * Why you cannot see a page, and what to do about it.
 *
 *   if (!isSignedIn) return <GateState kind="signed-out" />;
 */
export function GateState({ kind, title, description, bare = false }: GateStateProps) {
  const pathname = usePathname();
  let content: React.ReactNode;
  if (kind === "signed-out") {
    content = (
      <EmptyState
        size="page"
        as="h1"
        illustration={<BlankSlip />}
        title={title ?? "Sign in to see this page"}
        description={description ?? "Your loans, your library and your settings are kept with your account."}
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
    );
  } else if (kind === "not-admin") {
    content = (
      <EmptyState
        size="page"
        as="h1"
        illustration={<Ticket />}
        title={title ?? "This page is for the Admin office"}
        description={description ?? "Only library staff can open it. If you think you should have access, ask an administrator."}
        action={
          <Button asChild size="lg" variant="secondary">
            <Link href="/">Go home</Link>
          </Button>
        }
      />
    );
  } else {
    content = (
      <EmptyState
        size="page"
        as="h1"
        illustration={<ClosedBook />}
        title={title ?? "The Author desk is for approved authors"}
        description={
          description ??
          "Ask to become an author from your profile. Once the library approves your request, you can upload and manage books here."
        }
        action={
          <Button asChild size="lg">
            <Link href="/profile#author">Go to your profile</Link>
          </Button>
        }
      />
    );
  }
  if (bare) return content;
  return <PageShell>{content}</PageShell>;
}

export default GateState;
