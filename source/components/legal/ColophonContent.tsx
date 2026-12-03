import { PHOTO_CREDITS } from "@/source/lib/credits";
import { LegalHeading, LegalText } from "./LegalLayout";

const FONTS = [
  { name: "Young Serif", className: "font-display", job: "headlines and book titles", credit: "designed by Bastien Sozeau", href: "https://fonts.google.com/specimen/Young+Serif", sample: "Fourteen days. One copy." },
  { name: "Instrument Sans", className: "font-sans", job: "the interface", credit: "designed by Rodrigo Fuenzalida and Jordan Egstad", href: "https://fonts.google.com/specimen/Instrument+Sans", sample: "Borrow, return, buy, read." },
  { name: "Literata", className: "font-reading", job: "long reading: the reader, descriptions, reviews and these pages", credit: "designed by TypeTogether for Google Play Books", href: "https://fonts.google.com/specimen/Literata", sample: "A lending library for independent fiction." },
];

/** What Teacat is, what it is set in, who took the photographs. */
const ColophonContent = () => (
  <>
    <LegalHeading>What Teacat is</LegalHeading>
    <LegalText>
      Teacat Books is a lending library for independent fiction. Every book has a fixed number of numbered copies, one reader holds a copy at a time, and a loan lasts fourteen days. You can also buy a book and keep it on your shelf for good. Authors publish their own work, and librarians review every change before it goes live.
    </LegalText>

    <LegalHeading>Typefaces</LegalHeading>
    <LegalText>Three families set the site, each with one job, all free to use under the SIL Open Font License.</LegalText>
    <ul className="mt-6 flex flex-col divide-y divide-line border-y border-line font-sans">
      {FONTS.map((f) => (
        <li key={f.name} className="flex flex-col gap-1 py-5">
          <p className={`${f.className} text-h3 text-ink`}>{f.sample}</p>
          <p className="text-sm text-ink-2">
            <a href={f.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              {f.name}
            </a>
            , {f.credit}. Used for {f.job}.
          </p>
        </li>
      ))}
    </ul>

    <LegalText>
      The reader offers two more choices of face, loaded only on the reading page: Atkinson Hyperlegible, designed by the Braille Institute with Applied Design Works for low-vision readers, and Miller and Proxima, bundled with the site.
    </LegalText>

    <LegalHeading>Photography</LegalHeading>
    <LegalText>Photographs come from Unsplash and are used under its licence. Thank you to the photographers.</LegalText>
    <ul className="mt-6 grid gap-6 font-sans sm:grid-cols-2">
      {PHOTO_CREDITS.map((c) => (
        <li key={c.src} className="flex flex-col gap-3">
          <img
            src={c.src}
            alt={c.alt}
            width={c.width}
            height={c.height}
            loading="lazy"
            className="aspect-[4/3] w-full rounded-card border border-line object-cover"
          />
          <p className="text-sm text-ink-2">
            <a href={c.photoUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline decoration-line-strong underline-offset-4 hover:decoration-ink">
              {c.usedOn}
            </a>
            : photo by{" "}
            <a href={c.photographerUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-line-strong underline-offset-4 hover:text-ink">
              {c.photographer}
            </a>{" "}
            on Unsplash.
          </p>
        </li>
      ))}
    </ul>

    <LegalHeading>Built with</LegalHeading>
    <LegalText>
      The site is built with Next.js and React, styled with Tailwind CSS, with icons from Phosphor. Covers and avatars are served by Cloudinary, and payments are handled by Helio.
    </LegalText>
  </>
);

export default ColophonContent;
