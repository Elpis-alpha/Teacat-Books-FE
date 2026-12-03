/**
 * Cloudinary URL builder. Replaces the copies of `makeImageSmaller`.
 *
 *   cloudinaryUrl(book.mainImage, { w: 220 })            // cover at 220 px, 2:3
 *   cloudinaryUrl(user.avatar, { w: 96, ar: "1:1" })
 *   cloudinaryUrl(book.coverImage, { w: 1600, ar: null }) // keep native ratio
 *
 * Non-Cloudinary URLs (Google, Twitter, Discord avatars, local files) pass
 * through unchanged.
 */

export type CloudinaryOptions = {
  /** Target width in CSS pixels times DPR. */
  w: number;
  h?: number;
  /** Aspect ratio such as "2:3" (default) or "1:1". `null` keeps the source ratio. */
  ar?: string | null;
  /** Cloudinary crop mode, default "fill". */
  crop?: "fill" | "fit" | "limit" | "scale" | "thumb" | "pad";
};

const UPLOAD = "/upload/";

export function isCloudinary(src: string) {
  return /^https?:\/\/res\.cloudinary\.com\//.test(src) && src.includes(UPLOAD);
}

export function cloudinaryUrl(
  src: string | null | undefined,
  { w, h, ar = "2:3", crop = "fill" }: CloudinaryOptions,
): string {
  if (!src) return "";
  if (!isCloudinary(src)) return src;
  const parts = ["f_auto", "q_auto", `c_${crop}`];
  if (ar) parts.push(`ar_${ar}`);
  parts.push(`w_${Math.round(w)}`);
  if (h) parts.push(`h_${Math.round(h)}`);
  if (ar && crop === "fill") parts.push("g_auto");
  const idx = src.indexOf(UPLOAD) + UPLOAD.length;
  return `${src.slice(0, idx)}${parts.join(",")}/${src.slice(idx)}`;
}

/** `srcset` with 1x and 2x candidates for a given display width. */
export function cloudinarySrcSet(
  src: string | null | undefined,
  opts: CloudinaryOptions,
): string | undefined {
  if (!src || !isCloudinary(src)) return undefined;
  return [1, 2]
    .map(
      (d) =>
        `${cloudinaryUrl(src, { ...opts, w: opts.w * d, h: opts.h ? opts.h * d : undefined })} ${d}x`,
    )
    .join(", ");
}
