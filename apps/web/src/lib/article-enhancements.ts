/**
 * Progressive enhancements for the article page: a copy control on each code
 * block, and a permalink on each heading.
 *
 * Everything here is additive. The article is prerendered and complete before
 * this runs, so with JavaScript off a code block is still a code block, still
 * keyboard scrollable through the tabindex the rehype transform gives it, and
 * still selectable by hand. Nothing below removes or replaces content.
 */

/** Long enough to read the confirmation, short enough not to look stuck. */
const CONFIRMATION_MS = 1800;

const COPY_GLYPH =
  '<svg class="code-copy__icon code-copy__icon--copy" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5.75" y="5.75" width="7.5" height="7.5" rx="1.75"/><path d="M10.25 3.5A1.75 1.75 0 0 0 8.5 2.75h-4A1.75 1.75 0 0 0 2.75 4.5v4c0 .78.51 1.44 1.21 1.67"/></svg>';

const DONE_GLYPH =
  '<svg class="code-copy__icon code-copy__icon--done" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3.25 8.5 3 3 6.5-6.5"/></svg>';

function createStatusRegion(): HTMLElement {
  const status = document.createElement("span");
  status.className = "visually-hidden copy-announcer";
  status.setAttribute("role", "status");
  status.setAttribute("aria-live", "polite");
  document.body.append(status);
  return status;
}

function createCopyButton(pre: HTMLElement, status: HTMLElement): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "code-copy";
  button.dataset["state"] = "idle";
  button.setAttribute("aria-label", "Copy code");
  button.innerHTML = COPY_GLYPH + DONE_GLYPH;

  let pending = false;
  let resetTimer = 0;

  const settle = (state: "copied" | "failed", message: string): void => {
    pending = false;
    button.removeAttribute("aria-busy");
    button.dataset["state"] = state;
    button.setAttribute("aria-label", message);
    status.textContent = message;

    resetTimer = window.setTimeout(() => {
      button.dataset["state"] = "idle";
      button.setAttribute("aria-label", "Copy code");
      status.textContent = "";
    }, CONFIRMATION_MS);
  };

  button.addEventListener("click", () => {
    // A second click while the first write is still in flight would race it,
    // and the confirmation shown would belong to whichever settled last.
    if (pending) return;
    pending = true;
    button.setAttribute("aria-busy", "true");
    window.clearTimeout(resetTimer);

    // The confirmation is attached to the promise, never to the click, so it
    // cannot claim a copy that has not happened.
    navigator.clipboard.writeText(pre.textContent ?? "").then(
      () => settle("copied", "Copied"),
      () => settle("failed", "Copy failed"),
    );
  });

  return button;
}

function enhanceCodeBlocks(prose: Element, status: HTMLElement): void {
  // Without a usable clipboard there is nothing to offer, and a control that
  // cannot do its job is worse than no control.
  const canCopy = typeof navigator.clipboard?.writeText === "function";

  for (const pre of prose.querySelectorAll<HTMLElement>("pre")) {
    const frame = document.createElement("div");
    frame.className = "code-block";
    pre.replaceWith(frame);
    frame.append(pre);

    for (const side of ["start", "end"] as const) {
      const edge = document.createElement("span");
      edge.className = `code-block__edge code-block__edge--${side}`;
      edge.setAttribute("aria-hidden", "true");
      frame.append(edge);
    }

    if (canCopy) frame.append(createCopyButton(pre, status));
  }
}

function enhanceHeadings(prose: Element): void {
  const headings = prose.querySelectorAll<HTMLElement>("h2[id], h3[id], h4[id]");
  for (const heading of headings) {
    // The footnotes label is generated, not written, and is not a section
    // anyone links to.
    if (heading.closest(".footnotes") !== null) continue;

    const link = document.createElement("a");
    link.className = "heading-anchor";
    link.href = `#${heading.id}`;
    link.textContent = "#";
    // Short on purpose: this label becomes part of the heading's own
    // accessible name, so a long one is read out on every heading jump.
    link.setAttribute("aria-label", "Permalink");
    heading.append(link);
  }
}

/**
 * Marks the contents entry for the section being read.
 *
 * The decision is "the last heading whose top has passed the reading line",
 * not "whichever heading is intersecting". An intersection test reports
 * nothing at all while a long section fills the viewport, which leaves the
 * rail blank in exactly the places a reader spends longest.
 */
function trackReadingPosition(
  prose: Element,
  links: readonly HTMLAnchorElement[],
  signal: AbortSignal,
): void {
  const targets = links
    .map((link) => {
      const id = decodeURIComponent(link.hash.slice(1));
      const heading = id ? prose.ownerDocument.getElementById(id) : null;
      return heading ? { link, heading } : null;
    })
    .filter((entry): entry is { link: HTMLAnchorElement; heading: HTMLElement } => entry !== null);

  if (targets.length === 0) return;

  let current: HTMLAnchorElement | undefined;

  const update = (): void => {
    // A third of the way down: high enough to change before the heading
    // leaves, low enough not to change while it is still arriving.
    const line = window.innerHeight / 3;
    let active = targets[0]?.link;
    for (const { link, heading } of targets) {
      if (heading.getBoundingClientRect().top <= line) active = link;
    }
    if (active === current) return;
    current?.removeAttribute("aria-current");
    active?.setAttribute("aria-current", "true");
    current = active;
  };

  let queued = false;
  const onScroll = (): void => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };

  update();
  window.addEventListener("scroll", onScroll, { passive: true, signal });
  window.addEventListener("resize", onScroll, { passive: true, signal });
}

/**
 * Fills a rule across the top of the window as the article is read.
 *
 * Driven by CSS where the browser can do it on the compositor, and by this
 * only where it cannot, so the common case costs no scroll handler at all.
 */
function showReadingProgress(article: Element, signal: AbortSignal): void {
  if (CSS.supports("animation-timeline: view()")) return;

  const bar = article.ownerDocument.querySelector<HTMLElement>(".reading-progress");
  if (!bar) return;

  let queued = false;
  const update = (): void => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? window.scrollY / scrollable : 0;
    bar.style.scale = `${Math.min(1, Math.max(0, ratio))} 1`;
  };

  update();
  window.addEventListener(
    "scroll",
    () => {
      if (queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        update();
      });
    },
    { passive: true, signal },
  );
}

export function enhanceArticle(): void {
  const prose = document.querySelector(".prose");
  if (prose === null) return;

  const status = createStatusRegion();
  enhanceCodeBlocks(prose, status);
  enhanceHeadings(prose);

  /* The window outlives the page under the client router, so its listeners go with the page. */
  const leaving = new AbortController();
  document.addEventListener("astro:before-swap", () => leaving.abort(), { once: true });

  // After the headings, which is what gives them the ids the contents link to.
  trackReadingPosition(
    prose,
    [...document.querySelectorAll<HTMLAnchorElement>(".toc__link")],
    leaving.signal,
  );
  showReadingProgress(prose, leaving.signal);
}
