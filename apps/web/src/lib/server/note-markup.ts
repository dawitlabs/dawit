import { createMarkdownProcessor } from "@astrojs/markdown-remark";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

import { rehypeLinkIcons } from "../../rehype/link-icons";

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
  ],
  attributes: {
    a: ["href", "title"],
    img: ["src", "alt", "width", "height", "loading", "decoding"],
    video: ["src", "controls", "poster", "width", "height", "muted", "loop", "playsinline"],
    source: ["src", "type"],
    code: [["className", /^language-[a-z0-9+#-]+$/]],
    figure: [["className", /^MediaScroller$/]],
  },
  protocols: { href: ["http", "https", "mailto"], src: ["http", "https"] },
  /* No `id`: an id from a note can collide with the page's own anchors. */
  clobber: [],
  clobberPrefix: "note-",
} satisfies typeof defaultSchema;

let processor: Awaited<ReturnType<typeof createMarkdownProcessor>> | undefined;

async function getProcessor() {
  processor ??= await createMarkdownProcessor({
    /*
     * Highlighting is off for the same reason comments have it off: Shiki
     * would run per note per render and emit inline colours, and a note's
     * code block is styled by the same rules as an article's. The language
     * class survives sanitization, so a fence still says what it is.
     */
    syntaxHighlight: false,
    /*
     * Sanitize first, then add the link marks.
     *
     * The other order looks safer and does not work: the marks carry their
     * icon as a raw node, and `rehype-sanitize` drops raw nodes, so the mark
     * survived as an empty <svg> with its path gone. Allowing raw SVG through
     * the schema instead would let a pasted note carry arbitrary SVG, which
     * is a far worse trade for an icon.
     *
     * Adding them afterwards is safe because nothing in a mark comes from the
     * note: the URL's host only selects which icon from a fixed local set,
     * and `data-site` is that set's own slug or the literal "generic".
     */
    rehypePlugins: [[rehypeSanitize, NOTE_SCHEMA], rehypeLinkIcons],
  });
  return processor;
}

/**
 * Renders a note's source to the HTML that will be stored.
 *
 * Sanitization happens inside the pipeline that produced the tree, not on a
 * serialized string afterwards, so there is no point at which unsanitized
 * HTML exists as text that something could decide to send.
 */
export async function renderNoteBody(body: string): Promise<string> {
  const { code } = await (await getProcessor()).render(body);
  return code;
}
