type Payload = Record<string, string | null>;

const UTM_FIELDS = {
  utm_source: "utmSource",
  utm_medium: "utmMedium",
  utm_campaign: "utmCampaign",
  utm_content: "utmContent",
  utm_term: "utmTerm",
} as const;

/*
 * Attribution belongs to the visit, not the page. Someone arrives on a UTM
 * link, reads, then clicks through to a second article: without carrying the
 * first landing's parameters the second page looks like direct traffic and the
 * campaign gets no credit for the thing it actually caused. sessionStorage
 * scopes that to the tab and forgets it when the tab closes, which is the
 * natural life of a visit and leaves nothing behind to consent to.
 */
const STORE_KEY = "attribution";

function readAttribution(params: URLSearchParams): Payload {
  const fresh: Payload = {};
  let sawOne = false;
  for (const [param, field] of Object.entries(UTM_FIELDS)) {
    const value = params.get(param);
    fresh[field] = value;
    if (value) sawOne = true;
  }

  if (sawOne) {
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify(fresh));
    } catch {
      // Private mode, or storage full. The current page still reports.
    }
    return fresh;
  }

  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "null");
    if (stored && typeof stored === "object") return stored as Payload;
  } catch {
    // Unreadable store is the same as no store.
  }
  return fresh;
}

function send(payload: Payload): void {
  const body = JSON.stringify(payload);
  /*
   * sendBeacon survives the unload that a click to another site causes, which
   * fetch() does not: the outbound measurement is the one most likely to be
   * cancelled by the navigation it is measuring.
   */
  if (typeof navigator.sendBeacon === "function") {
    navigator.sendBeacon("/api/collect", new Blob([body], { type: "application/json" }));
    return;
  }
  void fetch("/api/collect", { method: "POST", body, keepalive: true }).catch(() => {});
}

/** The page being read, for the outbound listener, which is bound once for the whole visit. */
let page: Payload | null = null;
/*
 * After a client-side navigation `document.referrer` still names wherever the
 * visit began, so each later view is referred by the page before it, which is
 * what a full page load would have reported.
 */
let previous: string | null = null;

/** Records one view of the page now on screen. Runs on every page load, client-side ones too. */
export function initAnalytics(articleSlug: string | null): void {
  const url = new URL(location.href);
  const current: Payload = {
    ...readAttribution(url.searchParams),
    path: url.pathname,
    articleSlug,
  };
  page = current;

  send({ ...current, kind: "view", ref: previous ?? (document.referrer || null) });
  previous = url.href;

  if (articleSlug) {
    const article = document.querySelector("article");
    if (article) {
      /*
       * The end of the prose, not a scroll percentage: a short article can be
       * fully read without the page ever scrolling, and a long one reaches 90%
       * of its height while the reader is still in the footer's whitespace.
       */
      const end = document.createElement("div");
      article.append(end);
      const seen = new IntersectionObserver((entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        seen.disconnect();
        send({ ...current, kind: "read" });
      });
      seen.observe(end);
      document.addEventListener("astro:before-swap", () => seen.disconnect(), { once: true });
    }
  }
}

addEventListener(
  "click",
  (event) => {
    if (page === null) return;
    const link = (event.target as Element | null)?.closest?.("a");
    if (!(link instanceof HTMLAnchorElement) || !link.href) return;
    const target = new URL(link.href, location.href);
    if (target.origin === location.origin) return;
    send({ ...page, kind: "outbound", outbound: target.href });
  },
  { capture: true },
);
