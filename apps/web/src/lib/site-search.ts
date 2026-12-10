import type { SearchDocument } from "./search-index";

/**
 * The search palette's behaviour.
 *
 * The corpus is fetched once, on first open, and searched in memory from then
 * on. Nothing is downloaded for a reader who never opens it, and no keystroke
 * ever waits on the network.
 */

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

/** What the status line calls "the top N". */
const MAX_RESULTS = 40;

const EXCERPT_RADIUS = 110;

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

function tokenise(query: string): string[] {
  return query.toLowerCase().split(/\s+/).filter(Boolean);
}

function scoreField(value: string, token: string, weight: number): number {
  const at = value.toLowerCase().indexOf(token);
  if (at === -1) return 0;
  return weight * (at === 0 ? PREFIX_BONUS : 1);
}

function scoreDocument(doc: SearchDocument, tokens: readonly string[]): number {
  let total = 0;
  for (const token of tokens) {
    let best = 0;
    best = Math.max(best, scoreField(doc.title, token, FIELD_WEIGHT.title));
    best = Math.max(best, scoreField(doc.description, token, FIELD_WEIGHT.description));
    best = Math.max(best, scoreField(doc.category, token, FIELD_WEIGHT.category));
    for (const tag of doc.tags) best = Math.max(best, scoreField(tag, token, FIELD_WEIGHT.tags));
    best = Math.max(best, scoreField(doc.text, token, FIELD_WEIGHT.text));
    /* Every token must appear somewhere, so a document missing one scores nothing. */
    if (best === 0) return 0;
    total += best;
  }
  return total;
}

function rank(documents: readonly SearchDocument[], tokens: readonly string[]): Hit[] {
  return documents
    .map((doc) => ({ doc, score: scoreDocument(doc, tokens) }))
    .filter((hit) => hit.score > 0)
    .toSorted((a, b) => b.score - a.score);
}

/** The run of body text around the first match, for the result's second line. */
function excerptFor(doc: SearchDocument, tokens: readonly string[]): string {
  const lower = doc.text.toLowerCase();
  for (const token of tokens) {
    const at = lower.indexOf(token);
    if (at === -1) continue;
    const from = Math.max(0, at - EXCERPT_RADIUS);
    const to = Math.min(doc.text.length, at + token.length + EXCERPT_RADIUS);
    return (from > 0 ? "…" : "") + doc.text.slice(from, to) + (to < doc.text.length ? "…" : "");
  }
  return doc.description;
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

function renderOption(hit: Hit, index: number, tokens: readonly string[]): HTMLAnchorElement {
  const option = document.createElement("a");
  option.className = "SiteSearch-option";
  option.href = hit.doc.href;
  option.id = `site-search-option-${index}`;
  option.setAttribute("role", "option");
  option.setAttribute("aria-selected", "false");
  option.dataset["kind"] = hit.doc.kind;
  /* Not reachable by Tab: the input keeps focus and drives the list. */
  option.tabIndex = -1;

  const badge = element("span", "SiteSearch-badge");
  const avatar = document.createElement("img");
  avatar.src = hit.doc.avatar;
  avatar.alt = "";
  avatar.width = 40;
  avatar.height = 40;
  badge.append(avatar);
  option.append(badge);

  const head = element("span", "SiteSearch-head");
  head.append(element("span", "SiteSearch-title", hit.doc.title));
  head.append(element("span", "SiteSearch-chip", hit.doc.kind));
  option.append(head);

  option.append(element("span", "SiteSearch-excerpt", excerptFor(hit.doc, tokens)));

  const meta = element("span", "SiteSearch-meta");
  const time = document.createElement("time");
  time.dateTime = hit.doc.publishedAt;
  time.textContent = dateFormatter.format(new Date(hit.doc.publishedAt));
  meta.append(time);
  for (const tag of hit.doc.tags.slice(0, 3)) meta.append(element("span", "", tag));
  option.append(meta);

  return option;
}

/**
 * Paints every match inside the results with the Custom Highlight API.
 *
 * Ranges rather than <mark> elements: the title and excerpt stay single text
 * nodes, so a screen reader reads each as one phrase instead of three, and
 * nothing in the DOM has to be rebuilt to change what is highlighted.
 */
function paintMatches(root: HTMLElement, tokens: readonly string[]): void {
  if (!("highlights" in CSS) || typeof Highlight === "undefined") return;
  CSS.highlights.delete("search-hit");
  if (tokens.length === 0) return;

  const ranges: Range[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = node.textContent?.toLowerCase();
    if (!text) continue;
    for (const token of tokens) {
      let at = text.indexOf(token);
      while (at !== -1) {
        const range = new Range();
        range.setStart(node, at);
        range.setEnd(node, at + token.length);
        ranges.push(range);
        at = text.indexOf(token, at + token.length);
      }
    }
  }

  if (ranges.length > 0) CSS.highlights.set("search-hit", new Highlight(...ranges));
}

export function initSearch(): void {
  const dialog = document.querySelector<HTMLDialogElement>("#site-search");
  if (dialog === null) return;

  const input = dialog.querySelector<HTMLInputElement>("#site-search-input");
  const list = dialog.querySelector<HTMLElement>("#site-search-results");
  const status = dialog.querySelector<HTMLElement>("#site-search-status");
  const goButton = dialog.querySelector<HTMLButtonElement>("[data-search-go]");
  if (input === null || list === null || status === null || goButton === null) return;

  let documents: SearchDocument[] | null = null;
  let loading: Promise<void> | null = null;
  let selected = -1;

  const options = (): HTMLAnchorElement[] => [
    ...list.querySelectorAll<HTMLAnchorElement>(".SiteSearch-option"),
  ];

  const select = (next: number): void => {
    const all = options();
    if (all.length === 0) {
      selected = -1;
      input.removeAttribute("aria-activedescendant");
      goButton.setAttribute("disabled", "");
      return;
    }
    selected = (next + all.length) % all.length;
    all.forEach((option, index) => {
      option.setAttribute("aria-selected", String(index === selected));
    });
    const current = all[selected];
    if (current === undefined) return;
    input.setAttribute("aria-activedescendant", current.id);
    goButton.removeAttribute("disabled");
    current.scrollIntoView({ block: "nearest" });
  };

  const render = (): void => {
    if (documents === null) return;
    const tokens = tokenise(input.value);

    if (tokens.length === 0) {
      list.replaceChildren();
      status.textContent = "";
      input.setAttribute("aria-expanded", "false");
      paintMatches(list, []);
      select(-1);
      return;
    }

    const hits = rank(documents, tokens);
    const shown = hits.slice(0, MAX_RESULTS);
    list.replaceChildren(...shown.map((hit, index) => renderOption(hit, index, tokens)));
    input.setAttribute("aria-expanded", String(shown.length > 0));

    if (hits.length === 0) {
      status.textContent = `No results for “${input.value.trim()}”`;
    } else if (hits.length > shown.length) {
      status.textContent = `${hits.length} results, showing the top ${shown.length}`;
    } else {
      status.textContent = `${hits.length} ${hits.length === 1 ? "result" : "results"}`;
    }

    paintMatches(list, tokens);
    select(0);
  };

  const load = async (): Promise<void> => {
    if (documents !== null) return;
    loading ??= fetch("/search-index.json")
      .then((response) => {
        if (!response.ok) throw new Error(`search index: ${response.status}`);
        return response.json() as Promise<SearchDocument[]>;
      })
      .then((data) => {
        documents = data;
        render();
      })
      .catch(() => {
        status.textContent = "Search is unavailable right now.";
      });
    return loading;
  };

  const open = (): void => {
    if (dialog.open) return;
    dialog.showModal();
    void load();
    input.focus();
    input.select();
  };

  /* Delegated, so any trigger anywhere on the page opens it, now or later. */
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (target instanceof Element && target.closest("[data-search-trigger]")) open();
  });

  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      open();
    }
  });

  input.addEventListener("input", render);

  input.addEventListener("keydown", (event) => {
    /*
     * A search input eats the first Escape to clear itself, so the dialog's
     * own cancel never fires and the key appears to do nothing. Closing here
     * is what makes the `esc` cap in the bar tell the truth.
     */
    if (event.key === "Escape") {
      event.preventDefault();
      dialog.close();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      select(selected + 1);
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      select(selected - 1);
      return;
    }
    if (event.key === "Enter") {
      const current = options()[selected];
      if (current === undefined) return;
      event.preventDefault();
      window.location.assign(current.href);
    }
  });

  goButton.addEventListener("click", () => {
    const current = options()[selected];
    if (current !== undefined) window.location.assign(current.href);
  });

  dialog.querySelector("[data-search-close]")?.addEventListener("click", () => dialog.close());

  /* A click on the dialog element itself is a click on its backdrop. */
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener("close", () => {
    CSS.highlights?.delete("search-hit");
  });
}
