"use client";
/**
 * The reader. One DOM tree: the title page, every chapter as
 * `<section id="chapter-n">` (loaded lazily, placeholders reserve their
 * estimated height), and the end page. The window is the scroller.
 *
 * - Scroll position drives a small store (active chapter, percent, bars), so
 *   scrolling never re-renders the text.
 * - Chapters load through one IntersectionObserver two viewports ahead;
 *   requests are de-duplicated and retryable.
 * - Content inserted above the viewport keeps the text still: CSS scroll
 *   anchoring where supported, a measured correction elsewhere.
 * - Progress is saved 1.5 s after scrolling stops and when the page is hidden.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { getApiJson, postApiJson } from "@/source/api";
import routes from "@/source/api/routes";
import { Dialog } from "@/source/components/ui";
import { notify } from "@/source/lib/notify";
import { useAppDispatch, useAppSelector } from "@/source/store/hooks";
import { setModal } from "@/source/store/slice/UIslice";
import { bookNumbersItself, chapterHeading, chapterToHtml, type ChapterHeading } from "./chapterHtml";
import ChapterSection from "./ChapterSection";
import ContentsDrawer from "./ContentsDrawer";
import EndPage from "./EndPage";
import { createPositionStore } from "./positionStore";
import { ProgressSaver, readLocalPosition, type Position } from "./progress";
import ReaderChrome from "./ReaderChrome";
import { NoAccessState, SignedOutState } from "./ReaderStates";
import { registerPlaceKeeper, useReaderSettings, getReaderSettings } from "./settingsStore";
import TitlePage from "./TitlePage";
import { authorName, type ChapterState, type ReaderInitialData } from "./types";

const WPM = 230;
/** The reading line: 30 % from the top of the viewport. */
const LINE = 0.3;

type Gate = null | "signed-out" | "access";

function classify(message: string | undefined): "auth" | "access" | "other" {
  const m = message ?? "";
  if (/not authenticated|authentication failed|session/i.test(m)) return "auth";
  if (/do not have access|forbidden/i.test(m)) return "access";
  return "other";
}

const instant = (top: number) => window.scrollTo({ top, behavior: "instant" as ScrollBehavior });

export default function ReaderPage({ data }: { data: ReaderInitialData }) {
  const { book } = data;
  const dispatch = useAppDispatch();
  const settings = useReaderSettings(getReaderSettings());
  const settingsOpen = useAppSelector((s) => s.ui.modal.active && s.ui.modal.type === "set-theme");

  // --- Static book data ----------------------------------------------------
  const chapters = useMemo(
    () => [...data.chapters].sort((a, b) => a.chapterNumber - b.chapterNumber),
    [data.chapters],
  );
  const author = authorName(book.author);
  const { headings, wordsOf, wordsBefore, totalWords } = useMemo(() => {
    const numbered = bookNumbersItself(chapters.map((c) => c.title));
    const headings = new Map<number, ChapterHeading>();
    const words = new Map<number, number>();
    const before = new Map<number, number>();
    let sum = 0;
    for (const c of chapters) {
      headings.set(c.chapterNumber, chapterHeading(c.title, c.chapterNumber, numbered));
      const w = Math.max(1, c.wordCount || 0);
      words.set(c.chapterNumber, w);
      before.set(c.chapterNumber, sum);
      sum += w;
    }
    return {
      headings,
      wordsOf: (n: number) => words.get(n) ?? 0,
      wordsBefore: (n: number) => before.get(n) ?? 0,
      totalWords: Math.max(1, sum),
    };
  }, [chapters]);
  const firstChapter = chapters[0]?.chapterNumber ?? 1;
  const lastChapter = chapters[chapters.length - 1]?.chapterNumber ?? 0;
  const numbers = useMemo(() => chapters.map((c) => c.chapterNumber), [chapters]);

  const bookPercentAt = useCallback(
    (active: number, percent: number) => {
      if (active === 0) return 0;
      if (active === -1) return 100;
      return ((wordsBefore(active) + (wordsOf(active) * percent) / 100) / totalWords) * 100;
    },
    [wordsBefore, wordsOf, totalWords],
  );

  // --- Saved place -----------------------------------------------------------
  const serverSaved = useMemo<Position & { at: number; lastReadAt?: string }>(() => {
    const s = data.session;
    const valid = numbers.includes(s.currentChapter) ? s.currentChapter : firstChapter;
    return {
      chapter: valid,
      percent: Math.min(100, Math.max(0, s.chapterProgressPercent ?? 0)),
      at: Date.parse(s.lastReadAt ?? s.updatedAt ?? "") || 0,
      lastReadAt: s.lastReadAt,
    };
  }, [data.session, numbers, firstChapter]);
  const [saved, setSaved] = useState(serverSaved);
  useEffect(() => {
    const local = readLocalPosition(book._id);
    if (local && local.at > serverSaved.at && numbers.includes(local.chapter)) {
      setSaved({ chapter: local.chapter, percent: local.percent, at: local.at, lastReadAt: new Date(local.at).toISOString() });
    }
  }, [book._id, serverSaved.at, numbers]);
  const isNewReader = saved.chapter <= firstChapter && saved.percent < 1;

  // --- Chapter text ---------------------------------------------------------
  const [states, setStates] = useState<Record<number, ChapterState>>(() => {
    const init: Record<number, ChapterState> = {};
    for (const c of chapters) init[c.chapterNumber] = { status: "idle" };
    for (const p of data.preChapters) {
      const meta = chapters.find((c) => c.chapterNumber === p.chapterNumber);
      if (meta && typeof p.text === "string") init[p.chapterNumber] = { status: "loaded", html: chapterToHtml(p.text, meta.title) };
    }
    return init;
  });
  const statesRef = useRef(states);
  statesRef.current = states;
  const inflight = useRef(new Map<number, Promise<boolean>>());
  const [gate, setGate] = useState<Gate>(null);
  const [loanEnded, setLoanEnded] = useState(false);

  const mainRef = useRef<HTMLElement>(null);
  const articleRef = useRef<HTMLDivElement>(null);
  const sectionsRef = useRef<HTMLElement[]>([]);
  /** Until this time, scrolling is ours (a jump), not the reader's: the bars stay as they are. */
  const jumpUntil = useRef(0);
  const manualAnchoring = useRef(false);
  const insertAnchor = useRef<{ el: Element; top: number } | null>(null);

  const setChapter = useCallback((n: number, s: ChapterState) => {
    setStates((prev) => {
      const next = { ...prev, [n]: s };
      statesRef.current = next;
      return next;
    });
  }, []);

  /** The element under the reading line: a paragraph if possible. */
  const findAnchor = useCallback((): { el: Element; ratio: number; top: number } | null => {
    const secs = sectionsRef.current;
    if (!secs.length) return null;
    const line = window.innerHeight * LINE;
    let lo = 0;
    let hi = secs.length - 1;
    let idx = 0;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (secs[mid].getBoundingClientRect().top <= line) {
        idx = mid;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    const sec = secs[idx];
    const parts = Array.from(sec.querySelectorAll(":scope > header, :scope > .r-text > *, :scope > .r-placeholder"));
    let el: Element = sec;
    for (const p of parts) {
      const r = p.getBoundingClientRect();
      if (r.height === 0) continue;
      if (r.bottom > line) {
        el = p;
        break;
      }
    }
    const r = el.getBoundingClientRect();
    return { el, ratio: r.height ? (line - r.top) / r.height : 0, top: r.top };
  }, []);

  const ensureChapter = useCallback(
    (n: number): Promise<boolean> => {
      const s = statesRef.current[n];
      if (!s) return Promise.resolve(false);
      if (s.status === "loaded") return Promise.resolve(true);
      const existing = inflight.current.get(n);
      if (existing) return existing;
      const meta = chapters.find((c) => c.chapterNumber === n);
      const p = (async () => {
        setChapter(n, { status: "loading" });
        const res = await getApiJson<{ text: string; chapter: { title: string } }>(routes.book.chapter(book._id, n));
        if (res.error || typeof res.text !== "string") {
          const kind = classify(res.errorMessage);
          if (kind === "auth") setGate("signed-out");
          else if (kind === "access") {
            setLoanEnded(data.access === "borrowed");
            setGate("access");
          } else {
            setChapter(n, {
              status: "error",
              error: res.errorMessage || "We could not reach the library. Check your connection and try again.",
            });
          }
          return false;
        }
        const html = chapterToHtml(res.text, meta?.title ?? res.chapter?.title ?? "");
        if (manualAnchoring.current && !insertAnchor.current) {
          const a = findAnchor();
          if (a) insertAnchor.current = { el: a.el, top: a.top };
        }
        setChapter(n, { status: "loaded", html });
        return true;
      })().finally(() => inflight.current.delete(n));
      inflight.current.set(n, p);
      return p;
    },
    [book._id, chapters, data.access, findAnchor, setChapter],
  );

  const retry = useCallback(
    (n: number) => {
      if (statesRef.current[n]?.status !== "error") return;
      setChapter(n, { status: "idle" });
      void ensureChapter(n);
    },
    [ensureChapter, setChapter],
  );

  // Measured fallback for browsers without scroll anchoring (Safari).
  useLayoutEffect(() => {
    const a = insertAnchor.current;
    insertAnchor.current = null;
    if (!a || !manualAnchoring.current || !a.el.isConnected) return;
    const delta = a.el.getBoundingClientRect().top - a.top;
    if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
  }, [states]);

  // --- Height estimates for chapters not loaded yet --------------------------
  const calibrate = useCallback(() => {
    const article = articleRef.current;
    if (!article) return;
    let h = 0;
    let w = 0;
    article.querySelectorAll<HTMLElement>("section[data-chapter] > .r-text").forEach((el) => {
      const n = Number(el.parentElement?.dataset.chapter);
      h += el.offsetHeight;
      w += wordsOf(n);
    });
    let ppw: number;
    if (w >= 400 && h > 0) ppw = h / w;
    else {
      const cs = getComputedStyle(article);
      const font = parseFloat(cs.fontSize) || 18;
      const lh = (parseFloat(cs.lineHeight) || font * 1.7) / font;
      const width = article.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const perLine = Math.max(20, width / (font * 0.5));
      ppw = (6.1 / perLine) * font * lh * 1.3;
    }
    article.style.setProperty("--r-ppw", ppw.toFixed(3));
  }, [wordsOf]);

  // --- Position store -------------------------------------------------------
  const store = useMemo(
    () => createPositionStore({ active: 0, percent: 0, bookPercent: 0, barsShown: true }),
    [],
  );
  // Whole-book progress shown while the title page is on screen: where the reader left off.
  const titlePercentRef = useRef(0);
  titlePercentRef.current = isNewReader ? 0 : bookPercentAt(saved.chapter, saved.percent);
  useEffect(() => {
    const cur = store.get();
    if (cur.active === 0 && cur.bookPercent !== titlePercentRef.current) store.set({ bookPercent: titlePercentRef.current });
  });
  const saverRef = useRef<ProgressSaver | null>(null);
  const [nearEnd, setNearEnd] = useState(false);

  useEffect(() => {
    const saver = new ProgressSaver(book._id, { chapter: serverSaved.chapter, percent: serverSaved.percent }, (f) => {
      if (f.kind === "auth") setGate("signed-out");
      else {
        setLoanEnded(data.access === "borrowed");
        setGate("access");
      }
    });
    saverRef.current = saver;
    const onHide = () => {
      if (document.visibilityState === "hidden") saver.flush();
    };
    const onPageHide = () => saver.flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
      saver.stop();
      saverRef.current = null;
    };
  }, [book._id, serverSaved.chapter, serverSaved.percent, data.access]);

  // Late-loading images: the chapter HTML carries no image sizes, so an image
  // that is still loading holds a placeholder box (`img[data-pending]`, see
  // globals.css). Browsers with scroll anchoring (Chrome, Firefox) keep the
  // reading place steady on their own; Safari does not, so when an image above
  // the reading line settles we move the scroll by the height it gained.
  useEffect(() => {
    if (gate) return;
    const root = mainRef.current;
    if (!root) return;
    const needsFix = typeof CSS !== "undefined" && !CSS.supports("overflow-anchor", "auto");
    const reserved = new WeakMap<HTMLImageElement, number>();
    const tag = (img: HTMLImageElement) => {
      if (img.complete) return;
      img.setAttribute("data-pending", "");
      reserved.set(img, img.getBoundingClientRect().height);
    };
    const scan = (node: HTMLElement | Element) => node.querySelectorAll<HTMLImageElement>(".r-text img").forEach(tag);
    scan(root);
    const mo = new MutationObserver((records) => {
      for (const r of records)
        r.addedNodes.forEach((n) => {
          if (n.nodeType !== 1) return;
          const el = n as Element;
          if (el instanceof HTMLImageElement && el.closest(".r-text")) tag(el);
          else scan(el);
        });
    });
    mo.observe(root, { childList: true, subtree: true });
    const settle = (e: Event) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || !img.hasAttribute("data-pending")) return;
      const above = img.getBoundingClientRect().bottom < window.innerHeight * LINE;
      const was = reserved.get(img) ?? 0;
      img.removeAttribute("data-pending");
      if (needsFix && above) {
        const delta = img.getBoundingClientRect().height - was;
        if (delta) window.scrollBy(0, delta);
      }
    };
    document.addEventListener("load", settle, true);
    document.addEventListener("error", settle, true);
    return () => {
      mo.disconnect();
      document.removeEventListener("load", settle, true);
      document.removeEventListener("error", settle, true);
    };
  }, [gate]);

  // Scroll: active chapter, percent, bars, hash, progress.
  useEffect(() => {
    if (gate) return;
    sectionsRef.current = Array.from(mainRef.current?.querySelectorAll<HTMLElement>("section[data-chapter]") ?? []);
    let raf = 0;
    let lastY = window.scrollY;
    let dir = 0;
    let dirStart = lastY;
    let lastActive = store.get().active;
    let lastReported: Position | null = null;

    const locate = () => {
      const secs = sectionsRef.current;
      const line = window.innerHeight * LINE;
      let lo = 0;
      let hi = secs.length - 1;
      let idx = 0;
      while (lo <= hi) {
        const mid = (lo + hi) >> 1;
        if (secs[mid].getBoundingClientRect().top <= line) {
          idx = mid;
          lo = mid + 1;
        } else hi = mid - 1;
      }
      const el = secs[idx];
      if (!el) return { active: 0, percent: 0 };
      const n = Number(el.dataset.chapter);
      if (n <= 0) return { active: n, percent: 0 };
      const r = el.getBoundingClientRect();
      return { active: n, percent: Math.min(100, Math.max(0, ((line - r.top) / Math.max(1, r.height)) * 100)) };
    };

    const tick = () => {
      raf = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      const docH = document.documentElement.scrollHeight;
      const { active, percent } = locate();

      let shown = store.get().barsShown;
      if (performance.now() < jumpUntil.current) {
        // Our own jumps (Continue, contents, next/previous) leave the bars as they were.
        dir = 0;
        dirStart = y;
      } else {
        const d = y > lastY ? 1 : y < lastY ? -1 : 0;
        if (d !== 0 && d !== dir) {
          dir = d;
          dirStart = lastY;
        }
        if (dir === 1 && y - dirStart > 24) shown = false;
        if (dir === -1 && dirStart - y > 12) shown = true;
      }
      if (y < 40 || active === -1 || y + vh >= docH - 4) shown = true;
      lastY = y;

      store.set({ active, percent, bookPercent: active === 0 ? titlePercentRef.current : bookPercentAt(active, percent), barsShown: shown });

      if (active > 0) {
        const pos = { chapter: active, percent };
        if (!lastReported || lastReported.chapter !== active || Math.abs(lastReported.percent - percent) >= 0.5) {
          lastReported = pos;
          saverRef.current?.report(pos);
        }
      }
      if (active !== lastActive) {
        lastActive = active;
        const url = window.location.pathname + window.location.search + (active > 0 ? `#chapter-${active}` : "");
        window.history.replaceState(null, "", url);
      }
      const end = document.getElementById("the-end");
      if (end && end.getBoundingClientRect().top < vh * 3) setNearEnd(true);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [gate, store, bookPercentAt]);

  // Lazy loading: one observer, two viewports ahead and behind.
  useEffect(() => {
    if (gate) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const n = Number((e.target as HTMLElement).dataset.chapter);
          io.unobserve(e.target);
          if (n > 0 && statesRef.current[n]?.status === "idle") void ensureChapter(n);
        }
      },
      { rootMargin: "200% 0px 200% 0px" },
    );
    articleRef.current?.querySelectorAll<HTMLElement>("section[data-chapter]").forEach((el) => {
      const n = Number(el.dataset.chapter);
      if (statesRef.current[n]?.status === "idle") io.observe(el);
    });
    return () => io.disconnect();
  }, [gate, ensureChapter]);

  // --- Navigation -----------------------------------------------------------
  const sectionOf = (n: number) =>
    document.getElementById(n === 0 ? "title-page" : n === -1 ? "the-end" : `chapter-${n}`);

  const goTo = useCallback(
    async (n: number, opts: { percent?: number; smooth?: boolean; focus?: boolean } = {}) => {
      const { percent = 0, smooth = true, focus = false } = opts;
      if (n > 0) {
        if (percent > 0) await ensureChapter(n);
        else void ensureChapter(n);
      }
      const el = sectionOf(n);
      const article = mainRef.current;
      if (!el || !article) return;
      const targetOf = () => {
        const r = el.getBoundingClientRect();
        const top = r.top + window.scrollY;
        return percent > 0 ? top + (r.height * percent) / 100 - window.innerHeight * LINE : top;
      };
      const distance = Math.abs(targetOf() - window.scrollY);
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      jumpUntil.current = performance.now() + 1200;
      if (smooth && distance <= window.innerHeight * 3 && !reduce) {
        window.scrollTo({ top: targetOf(), behavior: "smooth" });
      } else {
        const fadeOut = article.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-in", fill: "forwards" });
        await fadeOut.finished.catch(() => {});
        instant(targetOf());
        // Images or fonts may settle in the next frame; aim once more.
        await new Promise((r) => requestAnimationFrame(r));
        instant(targetOf());
        article.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "ease-out" });
        fadeOut.cancel();
        jumpUntil.current = performance.now() + 300;
      }
      if (focus) {
        const target = n > 0 ? el.querySelector<HTMLElement>("h2") : el.querySelector<HTMLElement>("h1, h2");
        target?.focus({ preventScroll: true });
      }
    },
    [ensureChapter],
  );

  const neighbour = (dir: 1 | -1) => {
    const a = store.get().active;
    if (dir === 1) {
      if (a === 0) return firstChapter;
      if (a === -1) return null;
      const i = numbers.indexOf(a);
      return i >= 0 && i < numbers.length - 1 ? numbers[i + 1] : -1;
    }
    if (a === 0) return null;
    if (a === -1) return lastChapter || 0;
    const i = numbers.indexOf(a);
    // Mid-chapter, "previous" first goes back to this chapter's start.
    if (store.get().percent > 8) return a;
    return i > 0 ? numbers[i - 1] : 0;
  };
  const goNext = () => {
    const n = neighbour(1);
    if (n !== null) void goTo(n, { smooth: true });
  };
  const goPrev = () => {
    const n = neighbour(-1);
    if (n !== null) void goTo(n, { smooth: true });
  };

  const continueReading = () => {
    if (isNewReader) void goTo(firstChapter, { smooth: true, focus: true });
    else void goTo(saved.chapter, { percent: saved.percent, smooth: false, focus: true });
  };

  // --- Initial position: #chapter-n deep link, else the title page. ---------
  useEffect(() => {
    if (gate) return;
    const prevRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    const html = document.documentElement;
    manualAnchoring.current =
      localStorage.getItem("teacat-reader-anchoring") === "manual" ||
      (typeof CSS !== "undefined" && !CSS.supports("overflow-anchor", "auto"));
    if (manualAnchoring.current) html.setAttribute("data-reader-anchoring", "manual");

    calibrate();
    const m = /^#chapter-(\d+)$/.exec(window.location.hash);
    const n = m ? Number(m[1]) : NaN;
    const done = () => html.removeAttribute("data-reader-positioning");
    const failsafe = setTimeout(done, 5000);
    if (numbers.includes(n)) {
      const percent = n === saved.chapter ? saved.percent : 0;
      void goTo(n, { percent, smooth: false }).finally(() => {
        clearTimeout(failsafe);
        done();
      });
    } else {
      instant(0);
      clearTimeout(failsafe);
      done();
    }
    return () => {
      clearTimeout(failsafe);
      done();
      window.history.scrollRestoration = prevRestoration;
      html.removeAttribute("data-reader-anchoring");
    };
    // Runs once per book; `saved` from localStorage arrives in the same commit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gate]);

  // Keep the reader's line when settings reflow the text.
  useEffect(() => {
    let anchor: { el: Element; ratio: number } | null = null;
    const restore = () => {
      if (!anchor || !anchor.el.isConnected) return;
      const r = anchor.el.getBoundingClientRect();
      const delta = r.top + anchor.ratio * r.height - window.innerHeight * LINE;
      if (Math.abs(delta) > 0.5) window.scrollBy({ top: delta, behavior: "instant" as ScrollBehavior });
    };
    registerPlaceKeeper({
      capture: () => {
        const a = findAnchor();
        anchor = a ? { el: a.el, ratio: a.ratio } : null;
      },
      restore: () => {
        calibrate();
        restore();
        // A new typeface may still be loading: restore again once it is in.
        const kept = anchor;
        document.fonts?.ready.then(() => {
          if (anchor === kept) {
            calibrate();
            restore();
          }
        });
      },
    });
    return () => registerPlaceKeeper(null);
  }, [findAnchor, calibrate]);

  // --- Bookmarks (optimistic) ----------------------------------------------
  const [bookmarks, setBookmarks] = useState<number[]>(() => data.bookmarks.filter((b) => numbers.includes(b)));
  const bookmarking = useRef(new Set<number>());
  const toggleBookmark = useCallback(async () => {
    const n = store.get().active;
    if (n <= 0 || bookmarking.current.has(n)) return;
    const was = bookmarks.includes(n);
    const h = headings.get(n);
    const name = h?.label ? h.label.replace(/^Chapter/, "chapter") : `“${h?.title ?? `Chapter ${n}`}”`;
    bookmarking.current.add(n);
    setBookmarks((b) => (was ? b.filter((x) => x !== n) : [...b, n].sort((x, y) => x - y)));
    const res = await postApiJson<{ bookmark: boolean }>(routes.book.bookmark, {
      bookID: book._id,
      chapterNumber: n,
      bookmark: !was,
    });
    bookmarking.current.delete(n);
    if (res.error || typeof res.bookmark !== "boolean") {
      setBookmarks((b) => (was ? [...b, n].sort((x, y) => x - y) : b.filter((x) => x !== n)));
      if (classify(res.errorMessage) === "auth") setGate("signed-out");
      else notify.error(res.errorMessage || "We could not save the bookmark. Try again.");
      return;
    }
    notify.success(was ? "Bookmark removed" : `Bookmarked ${name}`);
  }, [book._id, bookmarks, headings, store]);

  // --- Panels -----------------------------------------------------------------
  const [contentsOpen, setContentsOpen] = useState(false);
  const focusAfterJump = useRef(false);
  const toggleSettings = useCallback(() => {
    dispatch(settingsOpen ? setModal({ active: false }) : setModal({ active: true, type: "set-theme" }));
  }, [dispatch, settingsOpen]);
  const openContents = useCallback(() => {
    if (settingsOpen) dispatch(setModal({ active: false }));
    setContentsOpen(true);
  }, [dispatch, settingsOpen]);
  const chooseChapter = useCallback(
    (n: number) => {
      focusAfterJump.current = true;
      setContentsOpen(false);
      void goTo(n, { smooth: true, focus: true });
    },
    [goTo],
  );
  // Close the settings panel when leaving the reader.
  useEffect(
    () => () => {
      dispatch(setModal({ active: false }));
    },
    [dispatch],
  );

  // --- Keyboard ---------------------------------------------------------------
  const fullscreenToggle = useCallback(() => {
    if (!document.fullscreenEnabled) return;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  }, []);
  const keyRef = useRef<(e: KeyboardEvent) => void>(() => {});
  keyRef.current = (e: KeyboardEvent) => {
    if (gate || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest?.("input, textarea, select, [contenteditable='true'], [role='slider'], [role='dialog'], [role='radiogroup'], [role='tablist']")) return;
    store.set({ barsShown: true });
    const k = e.key;
    if (k === "ArrowLeft" || k === "[") {
      e.preventDefault();
      goPrev();
    } else if (k === "ArrowRight" || k === "]") {
      e.preventDefault();
      goNext();
    } else if (k === "c" || k === "C") {
      e.preventDefault();
      if (contentsOpen) setContentsOpen(false);
      else openContents();
    } else if (k === "s" || k === "S") {
      e.preventDefault();
      if (contentsOpen) setContentsOpen(false);
      toggleSettings();
    } else if (k === "b" || k === "B") {
      e.preventDefault();
      void toggleBookmark();
    } else if (k === "f" || k === "F") {
      e.preventDefault();
      fullscreenToggle();
    }
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => keyRef.current(e);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Pointer near the top brings the bars back (mouse only).
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.clientY < 80 && !store.get().barsShown) store.set({ barsShown: true });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [store]);

  // --- Lightbox and taps --------------------------------------------------------
  const [lightbox, setLightbox] = useState<{ src: string; alt: string } | null>(null);
  const onMainClick = (e: React.MouseEvent) => {
    const t = e.target as HTMLElement;
    if (t.tagName === "IMG" && t.closest(".r-text")) {
      const img = t as HTMLImageElement;
      setLightbox({ src: img.dataset.full || img.currentSrc || img.src, alt: img.alt || "Illustration" });
      return;
    }
    if (t.closest("a, button, input, label, summary, [role='button'], [data-reader-chrome]")) return;
    if (window.getSelection()?.toString()) return;
    const vh = window.innerHeight;
    if (e.clientY > vh / 3 && e.clientY < (vh * 2) / 3) store.set({ barsShown: !store.get().barsShown });
  };

  const onReturned = useCallback(() => saverRef.current?.stop(), []);

  // --- Render -------------------------------------------------------------------
  if (gate === "signed-out") return <SignedOutState />;
  if (gate === "access")
    return (
      <NoAccessState
        bookID={book._id}
        title={book.title}
        mainImage={book.mainImage}
        loanEnded={loanEnded}
        canBuy={!book.withdrawn && typeof book.price === "number"}
        price={book.price}
        helioPayLinkID={book.helioPayLinkID}
      />
    );

  const savedHeading = headings.get(saved.chapter);
  const resume = isNewReader
    ? null
    : {
        label: savedHeading?.label
          ? `${savedHeading.label.replace(/^Chapter/, "chapter")}: ${savedHeading.title}`
          : /^chapter\s+\d+$/i.test(savedHeading?.title ?? "")
            ? savedHeading!.title.replace(/^chapter/i, "chapter")
            : `“${savedHeading?.title ?? `Chapter ${saved.chapter}`}”`,
        bookPercent: bookPercentAt(saved.chapter, saved.percent),
        lastReadAt: saved.lastReadAt,
      };

  const minutesOf = (n: number) => Math.max(1, Math.round(wordsOf(n) / WPM));
  const minutesLeft = (n: number, percent: number) => Math.round((wordsOf(n) * (1 - percent / 100)) / WPM);

  return (
    <>
      <ReaderChrome
        title={book.title}
        headings={headings}
        position={store}
        pinned={contentsOpen || settingsOpen}
        bookmarks={bookmarks}
        onToggleBookmark={toggleBookmark}
        onOpenContents={openContents}
        onToggleSettings={toggleSettings}
        settingsOpen={settingsOpen}
        onPrev={goPrev}
        onNext={goNext}
        minutesLeft={minutesLeft}
      />
      <main id="main" ref={mainRef} onClick={onMainClick} className="flex-1">
        <TitlePage
          book={book}
          author={author}
          chapterCount={chapters.length}
          totalMinutes={totalWords / WPM}
          resume={resume}
          loan={data.loan}
          focusContinue={!isNewReader}
          onContinue={continueReading}
          onContents={openContents}
          onSettings={toggleSettings}
        />
        <div
          id="reader-article"
          ref={articleRef}
          className="r-article r-column"
          style={{ "--r-ppw": "0.45" } as React.CSSProperties}
        >
          {chapters.map((c) => (
            <ChapterSection
              key={c.chapterNumber}
              meta={c}
              heading={headings.get(c.chapterNumber) as ChapterHeading}
              state={states[c.chapterNumber] ?? { status: "idle" }}
              align={settings.textAlignment}
              retrying={states[c.chapterNumber]?.status === "loading"}
              onRetry={retry}
            />
          ))}
        </div>
        <EndPage
          book={book}
          author={author}
          access={data.access}
          loan={data.loan}
          canReview={data.canReview}
          near={nearEnd}
          onReturned={onReturned}
        />
      </main>

      <ContentsDrawer
        open={contentsOpen}
        onOpenChange={setContentsOpen}
        book={book}
        author={author}
        chapters={chapters}
        headings={headings}
        bookmarks={bookmarks}
        furthest={saved.chapter}
        position={store}
        minutesOf={minutesOf}
        onChoose={chooseChapter}
        shouldRestoreFocus={() => {
          const restore = !focusAfterJump.current;
          focusAfterJump.current = false;
          return restore;
        }}
      />

      <Dialog
        open={!!lightbox}
        onOpenChange={(v) => !v && setLightbox(null)}
        title="Illustration"
        hideTitle
        size="lg"
        bodyClassName="p-0 md:p-0"
      >
        {lightbox && (
           
          <img src={lightbox.src} alt={lightbox.alt} className="mx-auto block h-auto max-h-[80dvh] w-auto max-w-full" />
        )}
      </Dialog>
    </>
  );
}

