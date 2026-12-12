import { createMarkdownProcessor } from "@astrojs/markdown-remark";

import { syntaxDark, syntaxLight } from "../../shiki-theme.js";
import rehypeRaw from "rehype-raw";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";

import { rehypeDiagrams } from "../../rehype/diagrams";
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
  ],
  attributes: {
    a: ["href", "title"],
    img: ["src", "alt", "width", "height", "loading", "decoding"],
    video: ["src", "controls", "poster", "width", "height", "muted", "loop", "playsinline"],
    source: ["src", "type"],
    /*
     * Shiki with `defaultColor: false` paints by writing custom properties
     * into a style attribute, so highlighting only survives sanitization if
     * that attribute does. The pattern allows those properties and nothing
     * else: a note cannot smuggle a position, a background image or a
     * transform through the one attribute that would otherwise accept them.
     */
    span: [["style", /^(?:--shiki-[a-z-]+:\s*[#\w(),.%\s-]+;?\s*)+$/i]],
    pre: [
      ["className", /^(?:astro-code|language-[a-z0-9+#-]+|\s)+$/],
      ["style", /^(?:--shiki-[a-z-]+:\s*[#\w(),.%\s-]+;?\s*)+$/i],
    ],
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
     * Notes are highlighted like articles, by the same themes.
     *
     * This was off, on the reasoning that the language class survives
     * sanitization so a fence still says what it is. True, and it still
     * renders every token one colour, which is not what a code block in a
     * note is for. The processor is memoised below, so Shiki loads once per
     * server instance rather than once per note, and `defaultColor: false`
     * emits custom properties instead of inline colours, so the existing
     * code rules keep styling it.
     */
    syntaxHighlight: { type: "shiki", excludeLangs: ["math", "diagram"] },
    shikiConfig: {
      themes: { light: syntaxLight, dark: syntaxDark },
      defaultColor: false,
      wrap: false,
    },
    /*
     * Raw first, then sanitize, then the link marks.
     *
     * `rehype-sanitize` drops raw nodes rather than inspecting them, so
     * without `rehype-raw` the HTML the composer inserts for a carousel or a
     * video disappears and the schema's own `figure`, `video` and `source`
     * entries are unreachable. Raw turns those nodes into real elements, and
     * sanitize then holds them to the schema, which is the point: the
     * allowlist decides, not the author.
     *
     * The diagrams and the marks still come last. They carry their icon as a raw node of
     * their own, and running raw before them would not help, because they do
     * not exist yet at that point in the pipeline. Adding them after
     * sanitize is safe because nothing in a mark comes from the note: the
     * URL's host only selects which icon from a fixed local set, and
     * `data-site` is that set's own slug or the literal "generic".
     */
    rehypePlugins: [rehypeRaw, [rehypeSanitize, NOTE_SCHEMA], rehypeDiagrams, rehypeLinkIcons],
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
