import Link from "next/link";
import { usePathname } from "next/navigation";

const exploreLinks = [
  { href: "/", label: "Home" },
  { href: "/books", label: "Browse Books" },
  { href: "/my-books", label: "My Books" },
  { href: "/profile", label: "Profile" },
];

const legalLinks = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
];

const Footer = () => {
  const path = usePathname();
  if (path.startsWith("/signin")) return <></>;
  if (path.startsWith("/read")) return <></>;

  const year = new Date().getFullYear();

  return (
    <footer className="bg-sub-bg w-full">
      <div className="py-12 px-6 md:px-10 xl:px-16 max-w-[1920px] mx-auto">
        <div className="flex flex-col slg:flex-row gap-10 slg:gap-6 slg:justify-between">
          <div className="max-w-[360px]">
            <h2 className="font-proxima font-bold text-2xl sm:text-3xl">
              Teacat Books
            </h2>
            <p className="pt-2 opacity-90">
              Support new authors and find the next great novel.
            </p>
            {/* TODO: replace with a real support address before launch */}
            {/* <a
              href="mailto:hello@teacatbooks.example"
              className="inline-block pt-3 text-highlight hover:underline"
            >
              hello@teacatbooks.example
            </a> */}
          </div>

          <div className="flex gap-12 sm:gap-20">
            <nav>
              <h3 className="font-proxima font-bold text-lg">Explore</h3>
              <ul className="pt-3 flex flex-col gap-2">
                {exploreLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-blue-300">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <nav>
              <h3 className="font-proxima font-bold text-lg">Legal</h3>
              <ul className="pt-3 flex flex-col gap-2">
                {legalLinks.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-blue-300">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </div>

        <div className="border-t border-white/10 mt-10 pt-6 flex flex-col sm:flex-row gap-3 sm:items-center sm:justify-between">
          <p className="opacity-80">
            © {year}, Teacat Books. All rights reserved.
          </p>
          <div className="flex gap-6">
            {legalLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="opacity-80 hover:text-blue-300"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
};
export default Footer;
