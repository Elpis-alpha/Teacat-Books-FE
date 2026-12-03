"use client";
import { GateState } from "@/source/components/ui/GateState";
import { useUser } from "@/source/lib/auth";
import { renderSkeleton, type GateSkeleton } from "./UserProvider";

type AdminProviderProps = { children: React.ReactNode; skeleton?: GateSkeleton };

/** Children only for admins. Safe on its own: it also handles loading and signed-out. */
const AdminProvider = ({ children, skeleton = "page" }: AdminProviderProps) => {
  const { status, isAdmin } = useUser();
  if (status === "loading") return <>{renderSkeleton(skeleton)}</>;
  if (status === "signed-out") return <GateState kind="signed-out" />;
  if (!isAdmin) return <GateState kind="not-admin" />;
  return <>{children}</>;
};
export default AdminProvider;
