import { createMarkdownProcessor } from "@astrojs/markdown-remark";

import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

import {
  rehypePlugins,
  remarkPlugins,
  shikiConfig,
  smartypants,
  syntaxHighlight,
} from "../../markdown";

/**
 * What a note may contain.
 *
 * Wider than a comment's allowlist, because a note is written by the site's
 * own author rather than by a stranger: it may carry images, figures and the
 * lower headings. Still an allowlist, and still narrowed from the default
 * rather than built up from nothing, so anything added to HTML in future
 * arrives excluded instead of permitted.
 *
 * Sanitizing the author's own writing is not distrust of the author. It is
 * the one place where pasted markup from somewhere else becomes stored HTML
 * that every reader is served, and the cost of the check is nothing.
 *
 * `h1` is absent: the page supplies its own, and a note that can emit a
 * second one breaks the document outline a screen reader walks.
 */
const NOTE_SCHEMA = {
  ...defaultSchema,
  tagNames: [
    "p",
    "span",
    "br",
    "strong",
    "em",
    "del",
    "code",
    "pre",
    "blockquote",
    "ul",
    "ol",
    "li",
    "a",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "img",
    "figure",
    "figcaption",
    "hr",
    "video",
    "source",
    "table",
    "thead",
    "tbody",
    "tr",
    "th",
    "td",
    "details",
    "summary",
    "kbd",
    "sub",
    "sup",
    "input",
  ],
  attributes: {
    a: ["href", "title"],
    img: ["src", "alt", "title", "width", "height", "loading", "decoding"],
    video: ["src", "controls", "poster", "width", "height", "muted", "loop", "playsinline"],
    source: ["src", "type"],
    /*
     * Shiki with `defaultColor: false` paints by writing custom properties
     * into a style attribute, so highlighting only survives sanitization if
     * that attribute does. The pattern allows those properties and nothing
     * else: a note cannot smuggle a position, a background image or a
     * transform through the one attribute that would otherwise accept them.
     */
    span: [
      ["className", /^(?:line|is-marked|\s)+$/],
      ["style", /^(?:--shiki-[a-z-]+:\s*[#\w(),.%\s-]+;?\s*)+$/i],
    ],
    pre: [
      "dataLanguage",
      "dataTitle",
      "dataCompare",
      "dataMarked",
      ["className", /^(?:astro-code(?:-themes)?|syntax-(?:light|dark)|language-[a-z0-9+#-]+|\s)+$/],
      ["style", /^(?:(?:--shiki-[a-z-]+:\s*[#\w(),.%\s-]+|overflow-x:\s*auto);?\s*)+$/i],
    ],
    code: [["className", /^(?:language-[a-z0-9+#-]+|math-inline|math-display)$/]],
    figure: [["className", /^MediaScroller$/]],
    th: ["align"],
    td: ["align"],
    details: ["open"],
    ul: [["className", "contains-task-list"]],
    li: [["className", "task-list-item"]],
    /* Only the tick boxes of a checklist, which nobody can press. */
    input: [["type", "checkbox"], ["disabled", true], "checked"],
  },
  required: { input: { type: "checkbox", disabled: true } },
  protocols: { href: ["http", "https", "mailto"], src: ["http", "https"] },
  /* No `id`: an id from a note can collide with the page's own anchors. */
  clobber: [],
  clobberPrefix: "note-",
} satisfies typeof defaultSchema;

/**
 * Raw first, then sanitize, then everything `markdown.ts` adds.
 *
 * `rehype-sanitize` drops raw nodes rather than inspecting them, so without
 * `rehype-raw` the HTML the composer inserts for a carousel or a video
 * disappears. Raw turns those nodes into real elements, and sanitize then
 * holds them to the schema. The shared plugins come after it because what
 * they emit is this site's markup around the author's escaped words.
 */
const processors = {
  note: () =>
    createMarkdownProcessor({
      smartypants,
      syntaxHighlight,
      shikiConfig,
      remarkPlugins,
      rehypePlugins: [rehypeRaw, [rehypeSanitize, NOTE_SCHEMA], ...rehypePlugins],
    }),
  /* An article may hold any HTML: it is a file in the repository, written by its owner. */
  article: () =>
    createMarkdownProcessor({
      smartypants,
      syntaxHighlight,
      shikiConfig,
      remarkPlugins,
      rehypePlugins,
    }),
};

type MarkdownKind = keyof typeof processors;

/* Kept, so Shiki loads once per server instance rather than once per note. */
const ready: Partial<Record<MarkdownKind, ReturnType<typeof createMarkdownProcessor>>> = {};

async function render(kind: MarkdownKind, body: string): Promise<string> {
  ready[kind] ??= processors[kind]();
  const { code } = await (await ready[kind]).render(body);
  return code;
}

/**
 * Renders a note's source to the HTML that will be stored.
 *
 * Sanitization happens inside the pipeline that produced the tree, not on a
 * serialized string afterwards, so there is no point at which unsanitized
 * HTML exists as text that something could decide to send.
 */
export const renderNoteBody = (body: string): Promise<string> => render("note", body);

/** Renders an article the way the build will, for the studio's preview. */
export const renderArticleBody = (body: string): Promise<string> => render("article", body);
