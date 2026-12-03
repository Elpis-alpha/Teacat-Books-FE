"use client";
/**
 * Saving the reading position.
 *
 * - `report()` is called while reading; the position is sent 1.5 s after it
 *   stops changing, and at once (with `keepalive`) when the page is hidden or
 *   left (`flush()`).
 * - One request in flight at a time; while one is out, newer positions
 *   replace each other and the latest is sent next (no out-of-order writes).
 * - Nothing is sent when the position did not change.
 * - The position is also kept in localStorage so a reload that beats the
 *   network still resumes in the right place.
 */
import { getToken } from "@/source/api/misc";
import routes from "@/source/api/routes";

export type Position = { chapter: number; percent: number };
type LocalPosition = Position & { at: number };

const DEBOUNCE_MS = 1500;
const localKey = (bookID: string) => `teacat-reader:${bookID}`;

export function readLocalPosition(bookID: string): LocalPosition | null {
  try {
    const raw = localStorage.getItem(localKey(bookID));
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<LocalPosition>;
    if (typeof v.chapter !== "number" || typeof v.percent !== "number" || typeof v.at !== "number") return null;
    if (!Number.isInteger(v.chapter) || v.chapter < 1) return null;
    return { chapter: v.chapter, percent: Math.min(100, Math.max(0, v.percent)), at: v.at };
  } catch {
    return null;
  }
}

function writeLocalPosition(bookID: string, p: Position) {
  try {
    localStorage.setItem(localKey(bookID), JSON.stringify({ ...p, at: Date.now() }));
  } catch {
    /* private mode or full */
  }
}

export type SaveFailure = { kind: "auth" | "access" | "other"; message: string };

export class ProgressSaver {
  private bookID: string;
  private lastSent: Position | null;
  private pending: Position | null = null;
  private inFlight = false;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private stopped = false;
  private onFailure: (f: SaveFailure) => void;

  constructor(bookID: string, saved: Position | null, onFailure: (f: SaveFailure) => void) {
    this.bookID = bookID;
    this.lastSent = saved;
    this.onFailure = onFailure;
  }

  report(p: Position) {
    if (this.stopped || p.chapter < 1) return;
    const pos = { chapter: p.chapter, percent: Math.round(p.percent * 10) / 10 };
    writeLocalPosition(this.bookID, pos);
    this.pending = pos;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.drain(false), DEBOUNCE_MS);
  }

  /** Send now (page hidden or left). */
  flush() {
    clearTimeout(this.timer);
    this.drain(true);
  }

  stop() {
    this.flush();
    this.stopped = true;
  }

  private same(a: Position | null, b: Position | null) {
    return !!a && !!b && a.chapter === b.chapter && Math.abs(a.percent - b.percent) < 0.5;
  }

  private async drain(keepalive: boolean) {
    if (this.inFlight || !this.pending) return;
    const next = this.pending;
    this.pending = null;
    if (this.same(next, this.lastSent)) return;
    this.inFlight = true;
    try {
      const failure = await this.send(next, keepalive);
      if (!failure) this.lastSent = next;
      else if (failure.kind !== "other") {
        this.stopped = true;
        this.onFailure(failure);
      }
    } finally {
      this.inFlight = false;
    }
    // A newer position arrived while this one was out: send it next.
    if (this.pending && !this.stopped) this.drain(keepalive);
  }

  private async send(p: Position, keepalive: boolean): Promise<SaveFailure | null> {
    const token = getToken();
    if (!token) return { kind: "auth", message: "You are not signed in." };
    const post = (url: string, body: unknown) =>
      fetch(url, {
        method: "POST",
        keepalive,
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
    try {
      let res = await post(routes.book.progress, { bookID: this.bookID, chapterNumber: p.chapter, percent: p.percent });
      let body = (await res.json().catch(() => null)) as { error?: string; errorMessage?: string } | null;
      // An API without /book/progress: fall back to the chapter alone.
      if (res.status === 404 && !/chapter/i.test(body?.errorMessage ?? "")) {
        res = await post(routes.book.currentChapter, { bookID: this.bookID, chapterNumber: p.chapter });
        body = (await res.json().catch(() => null)) as typeof body;
      }
      if (res.ok && !body?.error) return null;
      const message = body?.errorMessage || "We could not save your place.";
      if (res.status === 401) return { kind: "auth", message };
      if (res.status === 403) return { kind: "access", message };
      return { kind: "other", message };
    } catch {
      return { kind: "other", message: "We could not reach the library." };
    }
  }
}
