import type * as GlassSweep from "../components/liquid-glass/glass-sweep";
import type {
  TransitionBeforePreparationEvent,
  TransitionBeforeSwapEvent,
} from "astro:transitions/client";

import { sweepColors } from "./sweep-colors";

type Sweep = typeof GlassSweep;

/** Null until the engine has loaded; a navigation before then is a plain one. */
let sweep: Sweep | null = null;

/**
 * What the client router needs on this site beyond what Astro does itself:
 * the Liquid Glass sweep over every page change, and a Content-Security-Policy
 * that keeps working when pages are swapped instead of loaded.
 *
 * The public layout calls `initPageTransitions` once, so everything here is
 * bound once for the life of the document.
 */

const PERSIST = "data-astro-transition-persist";
const POLICY = 'meta[http-equiv="content-security-policy"]';

/*
 * CSP. Astro puts each page's policy in a <meta>, and a policy, once read, is
 * enforced until the document goes away: removing the <meta> does not lift
 * it, and a second one adds a second policy that everything must also pass.
 * So the first page's policy is the one in force for the whole visit, and an
 * inline <style> of a later page that it does not list would be blocked. That
 * is why Astro calls its CSP unsupported with the router.
 *
 * Scripts need nothing: Astro lists every inline script of the build on every
 * page. Inline styles are per page, so a later page's are checked against the
 * hashes in that page's own policy, and the ones the first policy does not
 * cover are applied as constructed stylesheets, which style-src does not
 * govern. A style its own page did not list is dropped, as the browser would.
 */

const styleHashes = (doc: Document): Set<string> => {
  const policy = doc.querySelector<HTMLMetaElement>(POLICY)?.content ?? "";
  const directive = /(?:^|;)\s*style-src\s([^;]*)/.exec(policy)?.[1] ?? "";
  return new Set(directive.match(/sha256-[A-Za-z0-9+/=]+/g));
};

const isPoliced = document.querySelector(POLICY) !== null;
const enforced = styleHashes(document);

async function hashOf(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return `sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}`;
}

let carried: CSSStyleSheet[] = [];
let arriving: CSSStyleSheet[] = [];

async function admitStyles(doc: Document): Promise<void> {
  arriving = [];
  if (!isPoliced) return;

  const allowed = styleHashes(doc);
  doc.querySelector(POLICY)?.remove();

  const styles = [...doc.querySelectorAll("style")];
  const hashes = await Promise.all(styles.map((style) => hashOf(style.textContent ?? "")));
  styles.forEach((style, index) => {
    const hash = hashes[index] ?? "";
    if (enforced.has(hash)) return;
    style.remove();
    if (!allowed.has(hash)) return;
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(style.textContent ?? "");
    arriving.push(sheet);
  });
}

/** Swaps the last page's carried sheets for this page's, leaving everyone else's adopted sheets alone. */
function adoptStyles(): void {
  document.adoptedStyleSheets = [
    ...document.adoptedStyleSheets.filter((sheet) => !carried.includes(sheet)),
    ...arriving,
  ];
  carried = arriving;
  arriving = [];
}

/**
 * Keeps an element through the swap, the way `transition:persist` does: the
 * same id on it and on an empty twin in the incoming page.
 */
function keep(element: Element, into: Element, id: string): void {
  element.setAttribute(PERSIST, id);
  const twin = into.ownerDocument.createElement(element.localName);
  twin.setAttribute(PERSIST, id);
  into.append(twin);
}

/*
 * The sweep. Astro's router starts a view transition for every navigation, and
 * the sweep starts one of its own to reveal the new page behind its band. Two
 * cannot run at once (the second skips the first), so while a sweep turns the
 * page, the router's next call is run in place, inside the sweep's transition.
 */
function runNextTransitionInPlace(): () => void {
  const inPlace: Document["startViewTransition"] = (update) => {
    restore();
    const callback = typeof update === "function" ? update : update?.update;
    const done = Promise.resolve().then(() => callback?.());
    const settled = done.then(() => undefined);
    // Astro reads only these members of the transition it gets back.
    return {
      updateCallbackDone: settled,
      ready: settled,
      finished: settled,
      skipTransition: () => {},
      types: new Set<string>(),
    } as unknown as ViewTransition;
  };
  const restore = (): void => {
    if (
      Object.hasOwn(document, "startViewTransition") &&
      document.startViewTransition === inPlace
    ) {
      Reflect.deleteProperty(document, "startViewTransition");
    }
  };
  document.startViewTransition = inPlace;
  return restore;
}

/** A promise and the function that settles it, for steps settled by another event. */
function signal(): { promise: Promise<void>; settle: () => void } {
  const box: { settle?: () => void } = {};
  const promise = new Promise<void>((resolve) => {
    box.settle = resolve;
  });
  return { promise, settle: () => box.settle?.() };
}

/*
 * The kit's defaults are paced for a showcase: every turn leaned for at least
 * `gather` (1.5 s) even when the next page had already loaded, then took 2.3 s
 * to cross. A reader changing pages wants the new one as soon as it is in.
 * `wave` paces the WebGL2 look; `run`, `release` and `rippleRun` pace the band
 * it falls back to.
 */
const PAGE_TURN = {
  gather: 200,
  snap: 220,
  letGo: 160,
  wave: { travel: 1.2, rimFade: 1.6, hairlineLinger: 0.25, hairlineFade: 1.6, particleLife: 1.2 },
  run: 850,
  release: 600,
  rippleRun: 450,
};

function sweepNavigations(event: TransitionBeforePreparationEvent): void {
  const loaded = signal();
  const turning = signal();
  const changed = signal();
  let restore: (() => void) | undefined;
  let isAbandoned = false;

  /* The page leans in while the next one loads, and turns once it is in. */
  const source = event.sourceElement instanceof Element ? event.sourceElement : null;
  const isSweeping =
    sweep?.sweepPage({
      ...(source ? sweep.sweepFrom(source) : { at: { x: innerWidth / 2, y: 0 } }),
      colors: sweepColors(),
      tune: PAGE_TURN,
      work: loaded.promise,
      change: () => {
        if (!isAbandoned) restore = runNextTransitionInPlace();
        turning.settle();
        return changed.promise;
      },
    }) ?? false;

  /* A navigation that is cancelled or handed to the browser lets the sweep finish over this page. */
  const abandon = (): void => {
    isAbandoned = true;
    restore?.();
    changed.settle();
  };
  event.signal.addEventListener("abort", abandon, { once: true });
  if (isSweeping) {
    document.addEventListener("astro:after-swap", changed.settle, {
      once: true,
      signal: event.signal,
    });
  }

  const load = event.loader;
  event.loader = async () => {
    try {
      await load();
      if (!event.defaultPrevented && event.newDocument !== document) {
        await admitStyles(event.newDocument);
      }
    } finally {
      loaded.settle();
    }
    if (!isSweeping) return;
    if (event.defaultPrevented || event.signal.aborted) {
      abandon();
      return;
    }
    await turning.promise;
  };
}

function carryAcrossSwap(event: TransitionBeforeSwapEvent): void {
  const incoming = event.newDocument;

  /*
   * React adds the glass components' CSS to <head> once and remembers it did,
   * so a removed copy would never come back on the next page that needs it.
   */
  for (const style of document.head.querySelectorAll("style[data-href]")) {
    keep(style, incoming.head, `react-style-${style.getAttribute("data-href") ?? ""}`);
  }

  /* Mid-sweep, its canvases, its CSS and its mark on <html> belong to the turn, not to the old page. */
  if (!document.documentElement.hasAttribute("data-sweep")) return;
  incoming.documentElement.setAttribute("data-sweep", "");
  for (const style of document.head.querySelectorAll(
    "style[data-sweep-css], style[data-sweep-cut]",
  )) {
    keep(style, incoming.head, style.hasAttribute("data-sweep-css") ? "sweep-css" : "sweep-cut");
  }
  [...document.body.children]
    .filter((child) => child instanceof HTMLCanvasElement)
    .forEach((canvas, index) => keep(canvas, incoming.body, `sweep-canvas-${index}`));
}

/*
 * The engine is some 60 kB compressed, so it is fetched once the page is
 * idle rather than with the page: it never delays the first paint or the
 * first input, and every navigation after that point sweeps.
 */
const loadSweep = (): void => {
  import("../components/liquid-glass/glass-sweep").then(
    (module) => {
      sweep = module;
    },
    () => {
      /* Offline or blocked: navigation stays plain, which is the fallback anyway. */
    },
  );
};

/** Binds the router hooks. Called once per document, by the public layout. */
export function initPageTransitions(): void {
  document.addEventListener("astro:before-preparation", sweepNavigations);
  document.addEventListener("astro:before-swap", carryAcrossSwap);
  document.addEventListener("astro:after-swap", adoptStyles);

  if ("requestIdleCallback" in window) requestIdleCallback(loadSweep);
  else setTimeout(loadSweep, 2000);
}
