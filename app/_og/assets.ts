/**
 * Fonts and the cat mark for the Open Graph cards. They are committed under
 * `app/_og/` and embedded as base64 by `fonts/embed.mjs` (see the note there
 * for why not `fetch(new URL(..., import.meta.url))`). No Node-only APIs, so
 * the routes run on the Cloudflare (OpenNext) target.
 */
import { cat, sans400, sans500, sans600, youngSerif } from "./embedded";

type Weight = 400 | 500 | 600 | 700;
type OgFont = { name: string; data: ArrayBuffer; weight: Weight; style: "normal" };

function decode(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}

let fonts: OgFont[] | null = null;

/** Young Serif (display) and Instrument Sans 400/500/600, decoded once per isolate. */
export function ogFonts(): OgFont[] {
  fonts ??= [
    { name: "Young Serif", data: decode(youngSerif), weight: 400, style: "normal" },
    { name: "Instrument Sans", data: decode(sans400), weight: 400, style: "normal" },
    { name: "Instrument Sans", data: decode(sans500), weight: 500, style: "normal" },
    { name: "Instrument Sans", data: decode(sans600), weight: 600, style: "normal" },
  ];
  return fonts;
}

/** The cat mark (transparent PNG) as a data URI. */
export const ogCat = `data:image/png;base64,${cat}`;

/** ArrayBuffer to `data:` URI without Node's Buffer. */
export function toDataUri(buf: ArrayBuffer, type: string) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${type};base64,${btoa(bin)}`;
}

/**
 * Hosts the card may fetch images from. Image URLs come from the database, so
 * this is an SSRF guard, kept to what the back end actually stores: Cloudinary
 * (book covers, uploaded avatars, the default avatar) and Google profile photos
 * (set at Google sign-up, `back-end/src/oauth/verify.ts`). Twitter and Discord
 * links never set an avatar. Anything else falls back to the typeset cover or
 * initials.
 */
const IMAGE_HOSTS = new Set(["res.cloudinary.com", "lh3.googleusercontent.com"]);

/** Largest image body accepted, in bytes. */
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

/** `https:` on an allowed host, else null. */
function allowedImageUrl(raw: string): URL | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
    return IMAGE_HOSTS.has(url.hostname) ? url : null;
  } catch {
    return null;
  }
}

/** Read a body up to `limit` bytes; null if it is larger. */
async function readCapped(res: Response, limit: number): Promise<ArrayBuffer | null> {
  if (!res.body) return null;
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.byteLength;
  }
  return out.buffer;
}

/**
 * Fetch a remote image for the card as a data URI, or `null` if the host is not
 * allowed, it redirects, fails, is not a JPEG/PNG/GIF, is over 5 MB, or takes
 * too long. Satori cannot decode WebP/AVIF, so callers ask Cloudinary for JPEG
 * (see `ogImageUrl`). This is the only place the OG routes fetch an image URL.
 */
export async function remoteImage(raw: string | null | undefined, timeoutMs = 6000): Promise<string | null> {
  if (!raw) return null;
  const url = allowedImageUrl(raw);
  if (!url) return null;
  try {
    const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(timeoutMs) });
    // 3xx (redirect: "manual") and every other non-2xx count as failures.
    if (res.status < 200 || res.status > 299) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    const type = res.headers.get("content-type")?.split(";")[0].trim().toLowerCase() ?? "";
    const length = Number(res.headers.get("content-length") ?? 0);
    if (!/^image\/(jpeg|png|gif)$/.test(type) || length > MAX_IMAGE_BYTES) {
      await res.body?.cancel().catch(() => {});
      return null;
    }
    const buf = await readCapped(res, MAX_IMAGE_BYTES);
    return buf ? toDataUri(buf, type) : null;
  } catch {
    return null;
  }
}

const UPLOAD = "/upload/";

/**
 * Cloudinary transform for a card image (JPEG, so Satori can read it). Other
 * URLs pass through unchanged; only `remoteImage` (with its allow-list) may
 * fetch the result.
 */
export function ogImageUrl(src: string | null | undefined, w: number, ar: string) {
  if (!src) return null;
  if (!/^https:\/\/res\.cloudinary\.com\//.test(src) || !src.includes(UPLOAD)) return src;
  const idx = src.indexOf(UPLOAD) + UPLOAD.length;
  return `${src.slice(0, idx)}f_jpg,q_85,c_fill,g_auto,ar_${ar},w_${w}/${src.slice(idx)}`;
}
