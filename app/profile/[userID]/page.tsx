import type { Metadata } from "next";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import PublicProfilePage, { type PublicUser } from "@/source/components/profile/PublicProfilePage";
import type { BookCardBook } from "@/source/components/ui";
import { tokenCookieName } from "@/source/config";

type Params = { params: Promise<{ userID: string }> };

const loadUser = cache(async (userID: string) => {
  if (!/^[a-f0-9]{24}$/i.test(userID)) return null;
  const token = (await cookies()).get(tokenCookieName)?.value;
  const res = await getApiJson<{ user: PublicUser }>(routes.user.one(userID), token);
  return res.error || !res.user?.id ? null : res.user;
});

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const user = await loadUser((await params).userID);
  if (!user) return { title: "Reader not found", robots: { index: false } };
  return {
    title: user.name,
    description: user.bio ? user.bio.slice(0, 160) : `${user.name} on Teacat Books.`,
  };
}

export default async function Page({ params }: Params) {
  const { userID } = await params;
  const user = await loadUser(userID);
  if (!user) notFound();

  let books: BookCardBook[] = [];
  let bookCount = 0;
  if (user.isAuthor) {
    const res = await getApiJson<{ books: BookCardBook[]; count: number }>(
      routes.book.list({ limit: 12, skip: 0, sort: "createdAt:desc", author: user.id }),
    );
    if (!res.error) {
      books = res.books ?? [];
      bookCount = res.count ?? books.length;
    }
  }
  return <PublicProfilePage user={user} books={books} bookCount={bookCount} />;
}
