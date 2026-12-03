import { notFound } from "next/navigation";
import { getBook, isId } from "./data";

/**
 * Decides the status before `loading.tsx` streams: once a skeleton has been
 * sent the status is fixed at 200, so a missing or withdrawn book must 404 here.
 */
export default async function BookLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ bookID: string }>;
}) {
  const { bookID } = await params;
  if (!isId(bookID)) notFound();
  const res = await getBook(bookID);
  if (!res.ok && res.error !== "failed-to-connect") notFound();
  return children;
}
