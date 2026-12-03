/**
 * Which app chrome a route gets.
 *
 * - "none": the reader (/read) draws its own.
 * - "minimal": sign-in, forgot-password and password reset; a top bar with the
 *   logo and theme toggle only (no nav, search, account or tab bar, no footer),
 *   so nothing pulls the reader away mid-flow.
 * - "full": everything else.
 */
export type ChromeMode = "none" | "minimal" | "full";

const MINIMAL = ["/signin", "/forgot-password", "/reset-password"];

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export function chromeFor(pathname: string | null | undefined): ChromeMode {
  const p = pathname || "/";
  if (under(p, "/read")) return "none";
  if (MINIMAL.some((b) => under(p, b))) return "minimal";
  return "full";
}
