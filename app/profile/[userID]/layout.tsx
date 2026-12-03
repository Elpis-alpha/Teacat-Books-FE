import { notFound } from "next/navigation";
import { loadUser } from "./data";

/** Settles the status before `loading.tsx` streams, so an unknown profile is a real 404. */
export default async function ProfileLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ userID: string }>;
}) {
  if (!(await loadUser((await params).userID))) notFound();
  return children;
}
