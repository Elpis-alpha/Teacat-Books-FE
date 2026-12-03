"use client";
/**
 * Cover morph between pages (design system 6.6), progressive enhancement.
 *
 * Flow: `TransitionLink` names the clicked cover (`[data-vt-name]` inside the
 * link) and calls `startNavigationTransition(href, push)`. The browser
 * snapshots the old page, we push the route, and `ViewTransitionSync` (mounted
 * once in AppProvider) resolves the transition once the new pathname has
 * rendered the element with the same name (or after a short cap). Without API
 * support or with reduced motion, it is a plain navigation.
 */

type Pending = {
  resolve: () => void;
  name: string | null;
  fromPath: string;
};

let pending: Pending | null = null;

/** Longest we keep the old snapshot frozen while the next page renders. */
const MAX_WAIT_MS = 700;

type DocWithVT = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => {
    finished: Promise<void>;
    ready: Promise<void>;
    skipTransition: () => void;
  };
};

export function supportsViewTransitions(): boolean {
  if (typeof document === "undefined") return false;
  if (!(document as DocWithVT).startViewTransition) return false;
  return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** True while a cover morph is running; `app/template.tsx` skips its fade. */
export function isViewTransitionActive(): boolean {
  return (
    typeof document !== "undefined" &&
    document.documentElement.dataset.vt === "active"
  );
}

function findNamed(name: string): HTMLElement | null {
  const nodes = document.querySelectorAll<HTMLElement>("[data-vt-name]");
  for (const n of nodes) {
    if (n.dataset.vtName === name && n.style.viewTransitionName === name) return n;
  }
  return null;
}

/**
 * Navigate with a view transition. `source` is the element (usually the cover)
 * that should morph; it receives `view-transition-name` only for this navigation.
 */
export function startNavigationTransition(
  push: () => void,
  source: HTMLElement | null,
): boolean {
  if (!supportsViewTransitions()) return false;
  const doc = document as DocWithVT;
  const name = source?.dataset.vtName || null;
  if (source && name) {
    source.style.viewTransitionName = name;
    source.style.setProperty("view-transition-class", "book");
  }

  const root = document.documentElement;
  root.dataset.vt = "active";

  const transition = doc.startViewTransition!(
    () =>
      new Promise<void>((resolve) => {
        // The old snapshot is taken; drop the name from the source so the new
        // page's static name is the only one.
        if (source && name) source.style.viewTransitionName = "";
        const timer = setTimeout(() => finish(), MAX_WAIT_MS);
        const finish = () => {
          clearTimeout(timer);
          if (pending?.resolve === finish) pending = null;
          resolve();
        };
        pending = { resolve: finish, name, fromPath: window.location.pathname };
        push();
      }),
  );

  transition.finished.finally(() => {
    delete root.dataset.vt;
    if (source && name) source.style.viewTransitionName = "";
  });
  return true;
}

/**
 * Called by `ViewTransitionSync` on every pathname change.
 * Resolves the pending transition when the target is in the DOM.
 */
export function notifyRouteRendered(pathname: string) {
  const p = pending;
  if (!p || pathname === p.fromPath) return;
  const start = performance.now();
  const done = () => {
    // Two frames so React has committed the cover's loaded state.
    requestAnimationFrame(() => requestAnimationFrame(() => p.resolve()));
  };
  const tick = () => {
    if (pending !== p) return;
    const target = p.name ? findNamedStatic(p.name) : null;
    if (!p.name || target) {
      // Wait for the destination cover to decode, or the morph flies a blank
      // book. The cap in startNavigationTransition still bounds the wait.
      const img = target?.querySelector("img");
      if (img && !(img.complete && img.naturalWidth > 0)) {
        img.decode().catch(() => {}).finally(done);
      } else {
        done();
      }
      return;
    }
    if (performance.now() - start > MAX_WAIT_MS) {
      p.resolve();
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function findNamedStatic(name: string): HTMLElement | null {
  // The destination sets the name statically (style attribute from React).
  const nodes = document.querySelectorAll<HTMLElement>("[data-vt-name]");
  for (const n of nodes) {
    if (n.dataset.vtName === name && n.dataset.vtMode === "static") return n;
  }
  return findNamed(name);
}
