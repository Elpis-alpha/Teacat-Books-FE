"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useUser } from "@/source/lib/auth";

const HIDDEN = ["/read", "/signin", "/forgot-password"];

/** Site footer (hidden on the reader and the sign-in pages). */
const Footer = () => {
  const path = usePathname() || "/";
  const { isAuthor } = useUser();
  if (HIDDEN.some((p) => path.startsWith(p))) return null;

  const year = new Date().getFullYear();
  const columns = [
    {
      title: "Library",
      links: [
        { href: "/books", label: "Browse" },
        { href: "/my-books", label: "My books" },
        { href: "/profile", label: "Profile" },
      ],
    },
    {
      title: "For authors",
      links: [{ href: isAuthor ? "/author" : "/profile#author", label: "Publish with Teacat" }],
    },
    {
      title: "About",
      links: [
        { href: "/#lending", label: "How lending works" },
        { href: "/colophon", label: "Colophon" },
        { href: "/privacy", label: "Privacy" },
        { href: "/terms", label: "Terms" },
      ],
    },
  ];

  return (
    <footer className="mt-auto border-t border-line bg-paper-sunk">
      <div className="container-page grid gap-12 py-16 md:grid-cols-[1.3fr_2fr] md:py-20">
        <div className="flex flex-col gap-4">
          <p className="font-display text-h1 leading-none text-ink">Teacat</p>
          <p className="max-w-xs text-body text-ink-2">A lending library for independent fiction.</p>
        </div>
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3">
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-sm font-semibold text-ink">{c.title}</h2>
              <ul className="mt-4 flex flex-col gap-3">
                {c.links.map((l) => (
                  <li key={l.label}>
                    <Link
                      href={l.href}
                      className="rounded-sm text-sm text-ink-2 transition-colors duration-(--dur-1) hover:text-ink hover:underline hover:decoration-line-strong hover:underline-offset-4"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="container-page">
        <p className="border-t border-line py-6 text-xs text-ink-3">© {year} Teacat Books</p>
      </div>
    </footer>
  );
};
export default Footer;
