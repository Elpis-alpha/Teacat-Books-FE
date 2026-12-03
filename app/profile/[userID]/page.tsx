import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import PublicProfilePage from "@/source/components/profile/PublicProfilePage";
import type { BookCardBook } from "@/source/components/ui";
import { JsonLd } from "@/source/components/seo/JsonLd";
import { abs, excerpt, pageMeta } from "@/source/lib/seo";
import { loadUser } from "./data";

type Params = { params: Promise<{ userID: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { userID } = await params;
  const user = await loadUser(userID);
  if (!user) notFound();
  const title = user.isAuthor ? `${user.name}, author on Teacat Books` : `${user.name} on Teacat Books`;
  const description = excerpt(user.bio, 155) || `${user.name} on Teacat Books.`;
  return pageMeta({
    title,
    description,
    path: `/profile/${userID}`,
    absolute: true,
    siteImage: false,
    og: { type: "profile" },
    // Only authors are worth indexing; readers' pages stay private.
    robots: user.isAuthor ? { index: true, follow: true } : { index: false, follow: true },
  });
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
  const url = abs(`/profile/${userID}`);
  const person = {
    "@type": "Person",
    name: user.name,
    url,
    ...(user.avatar ? { image: user.avatar } : {}),
    ...(user.bio ? { description: user.bio } : {}),
  };
  return (
    <>
      {user.isAuthor && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            url,
            mainEntity: person,
          }}
        />
      )}
      <PublicProfilePage user={user} books={books} bookCount={bookCount} />
    </>
  );
}
