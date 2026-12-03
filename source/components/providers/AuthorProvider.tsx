"use client";
import { GateState } from "@/source/components/ui/GateState";
import { useUser } from "@/source/lib/auth";
import { renderSkeleton, type GateSkeleton } from "./UserProvider";

type AuthorProviderProps = { children: React.ReactNode; skeleton?: GateSkeleton };

/** Children only for approved authors. Safe on its own: it also handles loading and signed-out. */
const AuthorProvider = ({ children, skeleton = "page" }: AuthorProviderProps) => {
  const { status, isAuthor } = useUser();
  if (status === "loading") return <>{renderSkeleton(skeleton)}</>;
  if (status === "signed-out") return <GateState kind="signed-out" />;
  if (!isAuthor) return <GateState kind="not-author" />;
  return <>{children}</>;
};
export default AuthorProvider;
