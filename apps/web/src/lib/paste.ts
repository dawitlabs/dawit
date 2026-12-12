/**
 * Turns what was copied from a page or a document into Markdown.
 *
 * The clipboard holds the copy twice, as text and as HTML, and a text box
 * takes the text: headings, links, tables and every code block are gone before
 * the author sees it. This reads the other one.
 */

/* `<b>` and `<span>` alone are how editors wrap plain text; these are structure. */
const STRUCTURE =
  "pre, h1, h2, h3, h4, h5, h6, table, ul, ol, blockquote, a[href], strong, em, code, .katex";

const languageOf = (pre: Element, code: Element): string => {
  const named = /\blang(?:uage)?-([\w+#-]+)/.exec(`${code.className} ${pre.className}`)?.[1];
  if (named) return named.toLowerCase();
  /* ChatGPT and others print the language in a bar above the code. */
  const label = (pre.textContent ?? "").slice(
    0,
    (pre.textContent ?? "").indexOf(code.textContent ?? ""),
  );
  return /^\s*([a-z][\w+#-]{0,14})\s*(?:copy.*)?$/i.exec(label)?.[1]?.toLowerCase() ?? "";
};

/** Replaces each code block with only its language and its text, as whatever drew it added buttons and bars. */
function cleanCode(page: Document): void {
  for (const pre of page.querySelectorAll("pre")) {
    const code = pre.querySelector("code, .cm-content") ?? pre;
    const language = languageOf(pre, code);
    for (const lineBreak of code.querySelectorAll("br")) lineBreak.replaceWith("\n");
    const clean = page.createElement("pre");
    const inner = page.createElement("code");
    inner.textContent = (code.textContent ?? "").replace(/\n+$/, "");
    const isListing = /[├└]── /.test(inner.textContent);
    if (isListing || language) inner.className = `language-${isListing ? "tree" : language}`;
    clean.append(inner);
    pre.replaceWith(clean);
  }
}

function cleanPage(page: Document): void {
  /* A formula is in the page twice, drawn and as it was typed. */
  for (const formula of page.querySelectorAll(".katex")) {
    const source = formula.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
    const isBlock = formula.closest(".katex-display") !== null;
    const code = page.createElement(isBlock ? "pre" : "code");
    code.dataset["math"] = source ?? formula.textContent ?? "";
    code.textContent = code.dataset["math"] ?? "";
    (formula.closest(".katex-display") ?? formula).replaceWith(code);
  }
  for (const part of page.querySelectorAll("button, svg, style, script, [aria-hidden='true']")) {
    part.remove();
  }
  /* A paragraph alone in an item only spreads the list out. */
  for (const paragraph of page.querySelectorAll("li > p:only-child")) {
    paragraph.replaceWith(...paragraph.childNodes);
  }
  /* Google Docs wraps the whole document in a bold that is not bold. */
  for (const bold of page.querySelectorAll<HTMLElement>("b[style*='font-weight']")) {
    if (bold.style.fontWeight === "normal" || bold.style.fontWeight === "400") {
      bold.replaceWith(...bold.childNodes);
    }
  }
  for (const link of page.querySelectorAll<HTMLAnchorElement>("a[href*='utm_source=']")) {
    const url = new URL(link.href);
    const tracking = [...url.searchParams.keys()].filter((key) => key.startsWith("utm_"));
    for (const key of tracking) url.searchParams.delete(key);
    link.setAttribute("href", url.href);
  }
}

/** Null when the HTML says nothing the plain text does not, or the text is Markdown already. */
export async function markdownFromClipboard(html: string, text: string): Promise<string | null> {
  if (html === "" || /^(?:#{1,6} |```|\|.*\|$)/m.test(text)) return null;
  const page = new DOMParser().parseFromString(html, "text/html");
  if (!page.querySelector(STRUCTURE)) return null;

  const [{ default: Turndown }, { gfm }] = await Promise.all([
    import("turndown"),
    import("@joplin/turndown-plugin-gfm"),
  ]);
  cleanPage(page);
  cleanCode(page);

  const turndown = new Turndown({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "_",
    hr: "---",
  });
  turndown.use(gfm);
  turndown.addRule("formula", {
    filter: (node) => node.dataset?.["math"] !== undefined,
    replacement: (_content, node) => {
      const source = (node as HTMLElement).dataset["math"] ?? "";
      return node.nodeName === "PRE" ? `\n\n$$\n${source}\n$$\n\n` : `$$${source}$$`;
    },
  });
  /* The library's own puts three spaces after a bullet. */
  turndown.addRule("item", {
    filter: "li",
    replacement: (content, node) => {
      const list = node.parentElement;
      const first = Number(list?.getAttribute("start") ?? 1);
      const marker =
        list?.nodeName === "OL" ? `${first + [...list.children].indexOf(node as Element)}. ` : "- ";
      const body = content.trim().replace(/\n/g, `\n${" ".repeat(marker.length)}`);
      return `${marker}${body}${node.nextSibling ? "\n" : ""}`;
    },
  });
  /* The page has its title already, so a pasted one is a section. */
  turndown.addRule("title", {
    filter: "h1",
    replacement: (content) => `\n\n## ${content}\n\n`,
  });
  return turndown
    .turndown(page.body)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
