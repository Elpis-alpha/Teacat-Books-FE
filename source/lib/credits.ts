/**
 * Photo credits for images bundled in `public/images/` (shown on /colophon).
 * Unsplash licence: free to use; credit is a courtesy we keep.
 * Each photo's download was registered with the Unsplash API once.
 */
export type PhotoCredit = {
  /** Path under /public. */
  src: string;
  /** What the photo shows (also usable as alt text when it is not decorative). */
  alt: string;
  /** Where it is used. */
  usedOn: string;
  photographer: string;
  photographerUrl: string;
  photoUrl: string;
  /** Natural size of the bundled file. */
  width: number;
  height: number;
};

const utm = "?utm_source=teacat_books&utm_medium=referral";

export const PHOTO_CREDITS: PhotoCredit[] = [
  {
    src: "/images/signin.jpg",
    alt: "A long library aisle between lit wooden shelves",
    usedOn: "Sign in",
    photographer: "Omair Parvez",
    photographerUrl: `https://unsplash.com/@omair_parvez${utm}`,
    photoUrl: `https://unsplash.com/photos/o6ka1Lpk81U${utm}`,
    width: 1500,
    height: 2000,
  },
  {
    src: "/images/authors.jpg",
    alt: "An open notebook with a pen on a wooden desk",
    usedOn: "Publish with Teacat",
    photographer: "Gabriel Cox",
    photographerUrl: `https://unsplash.com/@pendulumphotographs${utm}`,
    photoUrl: `https://unsplash.com/photos/6e7F96dBlAA${utm}`,
    width: 2000,
    height: 1333,
  },
];

/** Credit for one bundled image, by its `src`. */
export function creditFor(src: string): PhotoCredit | undefined {
  return PHOTO_CREDITS.find((c) => c.src === src);
}
