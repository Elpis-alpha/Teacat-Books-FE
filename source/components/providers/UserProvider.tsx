"use client";
import { GateState } from "@/source/components/ui/GateState";
import { PageSkeleton } from "@/source/components/ui/PageShell";
import { useUser } from "@/source/lib/auth";

export type GateSkeleton = "page" | "list" | "form" | "none" | React.ReactNode;

export function renderSkeleton(skeleton: GateSkeleton) {
  if (skeleton === "none") return null;
  if (skeleton === "page") return <PageSkeleton />;
  if (skeleton === "list") return <PageSkeleton variant="list" />;
  if (skeleton === "form") return <PageSkeleton variant="form" />;
  return skeleton;
}

type UserProviderProps = {
  children: React.ReactNode;
  /** What to show while auth resolves: "page" (default), "list", "form", "none" or a node. */
  skeleton?: GateSkeleton;
};

/**
 * Renders children only for a signed-in user. While the session is being
 * restored it shows a page-shaped skeleton; signed out, a "Sign in to see this
 * page" gate whose button returns here (`?next=`).
 */
const UserProvider = ({ children, skeleton = "page" }: UserProviderProps) => {
  const { status } = useUser();
  if (status === "loading") return <>{renderSkeleton(skeleton)}</>;
  if (status === "signed-out") return <GateState kind="signed-out" />;
  return <>{children}</>;
};
export default UserProvider;
