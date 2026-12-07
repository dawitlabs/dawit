import type { SearchDocument } from "./search-index";

/**
 * The search dialog's behaviour.
 *
 * The corpus is fetched once, on first open, and searched in memory from then
 * on. Nothing is downloaded for a reader who never opens it, and no keystroke
 * ever waits on the network.
 */

type Snippet = { readonly before: string; readonly match: string; readonly after: string };

type Hit = { readonly doc: SearchDocument; readonly score: number };

/** Where a match is found decides how much it is worth. */
const FIELD_WEIGHT = {
  title: 10,
  description: 4,
  tags: 3,
  category: 2,
  text: 1,
} as const;

/** A match at the start of a field is a better match than one in the middle. */
const PREFIX_BONUS = 1.5;

const SNIPPET_RADIUS = 90;
const MAX_RESULTS = 8;

/**
 * How long the index may take to arrive before the reader is told it is on its
 * way. Under this, a spinner is a flash of noise over a dialog that is about to
 * fill; over it, silence reads as a dialog that has not worked.
 */
const LOADING_NOTICE_DELAY_MS = 200;

/** Where a reader is sent when the palette has nothing to offer them. */
const ARCHIVE_HREF = "/writing/";

/* UTC, like every server-rendered date: in the reader's own zone a morning
   publication date reads as the previous day west of about UTC-9. */
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function tokenise(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

/** Zero means the document is not a match: every token has to appear somewhere. */
function scoreDocument(doc: SearchDocument, tokens: readonly string[]): number {
  const fields: ReadonlyArray<readonly [string, number]> = [
    [doc.title.toLowerCase(), FIELD_WEIGHT.title],
    [doc.description.toLowerCase(), FIELD_WEIGHT.description],
    [doc.tags.join(" ").toLowerCase(), FIELD_WEIGHT.tags],
    [doc.category.toLowerCase(), FIELD_WEIGHT.category],
    [doc.text.toLowerCase(), FIELD_WEIGHT.text],
  ];

  let total = 0;
  for (const token of tokens) {
    let best = 0;
    for (const [value, weight] of fields) {
      if (!value.includes(token)) continue;
      best = Math.max(best, value.startsWith(token) ? weight * PREFIX_BONUS : weight);
    }
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

function rank(documents: readonly SearchDocument[], tokens: readonly string[]): Hit[] {
  if (tokens.length === 0) {
    return documents.slice(0, MAX_RESULTS).map((doc) => ({ doc, score: 0 }));
  }
  return documents
    .map((doc) => ({ doc, score: scoreDocument(doc, tokens) }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, MAX_RESULTS);
}

function snippetFor(doc: SearchDocument, tokens: readonly string[]): Snippet | null {
  const lower = doc.text.toLowerCase();
  for (const token of tokens) {
    const at = lower.indexOf(token);
    if (at === -1) continue;
    const from = Math.max(0, at - SNIPPET_RADIUS);
    const to = Math.min(doc.text.length, at + token.length + SNIPPET_RADIUS);
    return {
      before: (from > 0 ? "… " : "") + doc.text.slice(from, at),
      match: doc.text.slice(at, at + token.length),
      after: doc.text.slice(at + token.length, to) + (to < doc.text.length ? " …" : ""),
    };
  }
  return null;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderHit(hit: Hit, tokens: readonly string[], index: number): HTMLLIElement {
  const item = element("li", "search__result");
  item.id = `search-result-${index}`;
  item.setAttribute("role", "option");
  item.setAttribute("aria-selected", "false");
  item.dataset["href"] = hit.doc.href;

  item.append(element("span", "search__result-title", hit.doc.title));

  const published = dateFormatter.format(new Date(hit.doc.publishedAt));
  item.append(element("span", "search__result-meta", `${hit.doc.category} · ${published}`));

  const snippet = snippetFor(hit.doc, tokens);
  const line = element("span", "search__result-snippet");
  if (snippet === null) {
    line.textContent = hit.doc.description;
  } else {
    // Built from nodes rather than markup: the snippet is article text and a
    // reader's query, neither of which may be parsed as HTML.
    line.append(snippet.before, element("mark", "search__mark", snippet.match), snippet.after);
  }
  item.append(line);

  return item;
}

export function initSearch(): void {
  const dialog = document.querySelector<HTMLDialogElement>("#search-dialog");
  if (!dialog) return;

  // The printed hint names the key this reader has: Command on Apple devices,
  // Control everywhere else. The shortcut itself accepts both.
  if (!/Mac|iPhone|iPad|iPod/.test(navigator.userAgent)) {
    for (const kbd of document.querySelectorAll(".searchbox__kbd")) kbd.textContent = "Ctrl K";
  }

  const input = dialog.querySelector<HTMLInputElement>(".search__input");
  const list = dialog.querySelector<HTMLUListElement>(".search__results");
  const status = dialog.querySelector<HTMLElement>(".search__status");
  const announcer = dialog.querySelector<HTMLElement>(".search__announcer");
  if (!input || !list || !status || !announcer) return;

  let documents: SearchDocument[] | null = null;
  let fetching = false;
  let hits: Hit[] = [];
  let active = -1;

  // Arrow functions rather than declarations: a hoisted `function` could in
  // principle run before the guard above, so the narrowing would not hold
  // inside it.
  const options = (): HTMLLIElement[] => [
    ...list.querySelectorAll<HTMLLIElement>(".search__result"),
  ];

  /**
   * Every state with no results in it ends in a way out. A dead end in a modal
   * leaves the reader to work out for themselves that the archive exists.
   */
  const setStatus = (message: string | null, action?: { text: string; href: string }): void => {
    if (message === null) {
      status.replaceChildren();
      status.hidden = true;
      return;
    }

    status.replaceChildren(message);
    if (action) {
      const link = element("a", "text-link search__status-link", action.text);
      link.href = action.href;
      status.append(" ", link);
    }
    status.hidden = false;
  };

  /**
   * The combobox is only expanded when there is something to expand into. The
   * markup ships `false` and this is the only thing that changes it.
   */
  const setExpanded = (expanded: boolean): void => {
    input.setAttribute("aria-expanded", String(expanded));
  };

  const setActive = (next: number): void => {
    const current = options();
    if (current.length === 0) {
      active = -1;
      input.removeAttribute("aria-activedescendant");
      return;
    }
    active = (next + current.length) % current.length;
    for (const [index, option] of current.entries()) {
      option.setAttribute("aria-selected", String(index === active));
    }
    const selected = current[active];
    if (!selected) return;
    input.setAttribute("aria-activedescendant", selected.id);
    selected.scrollIntoView({ block: "nearest" });
  };

  const render = (): void => {
    const tokens = tokenise(input.value);
    hits = rank(documents ?? [], tokens);
    list.replaceChildren(...hits.map((hit, index) => renderHit(hit, tokens, index)));

    if (hits.length === 0) {
      setStatus(input.value.trim() === "" ? "Nothing published yet." : "No articles match that.", {
        text: "Browse the archive",
        href: ARCHIVE_HREF,
      });
    } else {
      setStatus(null);
    }

    setExpanded(hits.length > 0);

    announcer.textContent = hits.length === 1 ? "1 result" : `${String(hits.length)} results`;
    setActive(0);
  };

  const load = async (): Promise<void> => {
    fetching = true;

    // The notice is scheduled rather than shown. The index is a few kilobytes
    // from the same origin, so on most opens it arrives inside the delay and
    // the reader never sees a loading state at all; announcing one every time
    // would make a fast dialog look slow.
    const notice = window.setTimeout(() => {
      setStatus("Loading…");
    }, LOADING_NOTICE_DELAY_MS);

    try {
      const response = await fetch("/search-index.json");
      if (!response.ok) throw new Error(`index responded ${String(response.status)}`);
      documents = (await response.json()) as SearchDocument[];
      render();
    } catch {
      // Leaving `fetching` false lets the next open try again rather than
      // leaving the reader with a dialog that can never recover.
      setStatus("Search is unavailable.", { text: "Browse the archive", href: ARCHIVE_HREF });
    } finally {
      window.clearTimeout(notice);
      fetching = false;
    }
  };

  const open = (): void => {
    if (dialog.open) return;
    dialog.showModal();
    input.value = "";
    list.replaceChildren();
    setExpanded(false);
    if (documents) render();
    else if (!fetching) void load();
    input.focus();
  };

  const go = (index: number): void => {
    const href = hits[index]?.doc.href;
    if (href === undefined) return;
    dialog.close();
    window.location.assign(href);
  };

  /*
   * Delegated rather than bound per element. There is a trigger in the nav
   * pill and another in the phone tab bar, and the tab bar hydrates after
   * this runs, so any listener attached up front would miss it. Matching on
   * the way up also means a trigger added later needs no registration.
   */
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest("[data-search-trigger]")) open();
  });

  input.addEventListener("input", () => {
    if (documents) render();
  });

  input.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        setActive(active + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        setActive(active - 1);
        break;
      case "Home":
        event.preventDefault();
        setActive(0);
        break;
      case "End":
        event.preventDefault();
        setActive(options().length - 1);
        break;
      case "Enter":
        event.preventDefault();
        go(active);
        break;
      case "Escape":
        // Chrome gives `input[type="search"]` its own Escape handling: the
        // first press clears the field and never reaches the dialog, so a
        // reader pressing Escape to leave just empties the box instead.
        // Measured in Chromium 159. Closing here makes one press enough.
        event.preventDefault();
        dialog.close();
        break;
      default:
        break;
    }
  });

  list.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const option = event.target.closest<HTMLLIElement>(".search__result");
    if (!option) return;
    go(options().indexOf(option));
  });

  // Clicking the backdrop closes it. A click on the dialog's own box reports
  // the dialog as the target, so this cannot be done by checking for an
  // ancestor: the backdrop is not a node.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Esc, the close button and the backdrop all end here, so the combobox stops
  // claiming an open listbox however the palette was dismissed.
  dialog.addEventListener("close", () => {
    setExpanded(false);
  });

  dialog.querySelector("[data-search-close]")?.addEventListener("click", () => {
    dialog.close();
  });

  document.addEventListener("keydown", (event) => {
    const isShortcut = (event.key === "k" || event.key === "K") && (event.metaKey || event.ctrlKey);
    const isSlash = event.key === "/" && !event.metaKey && !event.ctrlKey && !event.altKey;
    if (!isShortcut && !isSlash) return;

    const target = event.target;
    const typing =
      target instanceof HTMLElement &&
      (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
    if (isSlash && typing) return;

    event.preventDefault();
    open();
  });
}
