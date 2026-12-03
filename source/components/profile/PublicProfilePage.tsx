import { ArrowRightIcon, DiscordLogoIcon, EnvelopeSimpleIcon, XLogoIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Avatar, BookCard, Button, PageShell, RoleBadge, roleOf, type BookCardBook } from "@/source/components/ui";
import { formatNumber, pluralize } from "@/source/lib/format";
import EditOwnProfileButton from "./EditOwnProfileButton";

export type PublicUser = {
  id: string;
  name: string;
  avatar: string;
  bio: string;
  isAuthor: boolean;
  isAdmin: boolean;
  mail?: string;
  twitter?: { active: boolean; id?: string; username?: string };
  discord?: { active: boolean; id?: string; username?: string };
  createdAt?: string;
  authorStats?: { books: number; reviews: number; averageRating: number };
};

function authorLine(stats: NonNullable<PublicUser["authorStats"]>) {
  const books = pluralize(stats.books, "book");
  if (!stats.reviews) return books;
  return `${books}, ${stats.averageRating.toFixed(1)} average from ${pluralize(stats.reviews, "rating")}`;
}

/** A reader's or author's public page. Server rendered. */
const PublicProfilePage = ({ user, books, bookCount }: { user: PublicUser; books: BookCardBook[]; bookCount: number }) => {
  const since = user.createdAt ? new Date(user.createdAt).getFullYear() : null;
  const links = [
    user.twitter?.active && user.twitter.id
      ? { label: user.twitter.username ? `@${user.twitter.username} on X` : "X", href: `https://twitter.com/intent/user?user_id=${user.twitter.id}`, icon: <XLogoIcon weight="bold" /> }
      : null,
    user.discord?.active && user.discord.id
      ? { label: user.discord.username ? `${user.discord.username} on Discord` : "Discord", href: `https://discordapp.com/users/${user.discord.id}`, icon: <DiscordLogoIcon weight="bold" /> }
      : null,
    user.mail ? { label: "Email", href: `mailto:${user.mail}`, icon: <EnvelopeSimpleIcon weight="bold" /> } : null,
  ].filter(Boolean) as { label: string; href: string; icon: React.ReactNode }[];

  return (
    <PageShell>
      <header className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
        <Avatar src={user.avatar} name={user.name} size={120} decorative={false} />
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="font-display text-h1 text-ink">{user.name}</h1>
            <RoleBadge role={roleOf({ isAdmin: user.isAdmin, isAuthor: user.isAuthor })} size="md" />
          </div>
          <p className="text-ink-2">
            {user.isAuthor && user.authorStats ? authorLine(user.authorStats) : since ? `Reader since ${since}` : null}
            {user.isAuthor && since ? `. Reader since ${since}` : ""}
          </p>
          {user.bio && <p className="measure-read font-reading text-read text-ink">{user.bio}</p>}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {links.map((l) => (
              <Button key={l.label} asChild variant="secondary" size="sm" leftIcon={l.icon}>
                <a href={l.href} target="_blank" rel="noopener noreferrer">
                  {l.label}
                </a>
              </Button>
            ))}
            <EditOwnProfileButton userId={user.id} />
          </div>
        </div>
      </header>

      {user.isAuthor ? (
        books.length > 0 && (
          <section aria-labelledby="their-books" className="mt-14 md:mt-20">
            <div className="mb-8 flex items-end justify-between gap-4">
              <h2 id="their-books" className="font-display text-h2 text-ink">
                Books by {user.name}
              </h2>
              {bookCount > books.length && (
                <Button asChild variant="link" rightIcon={<ArrowRightIcon />}>
                  <Link href={`/books?author=${user.id}`}>See all {formatNumber(bookCount)}</Link>
                </Button>
              )}
            </div>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-10 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
              {books.map((b) => (
                <li key={b._id}>
                  <BookCard book={b} hide={{ author: true }} />
                </li>
              ))}
            </ul>
          </section>
        )
      ) : (
        <p className="mt-14 text-ink-3 md:mt-20">This reader keeps their shelf to themselves.</p>
      )}
    </PageShell>
  );
};

export default PublicProfilePage;
