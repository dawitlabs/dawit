/**
 * What the composer's slash menu can insert.
 *
 * Each entry owns its own markdown, because the alternative is a switch in the
 * component that has to be edited in two places every time a block is added.
 * `insert` returns the text to splice in and where the caret should land in
 * it, so a heading puts the caret after the hashes and a link puts it inside
 * the brackets without the component knowing anything about either.
 */
export type Block = {
  id: string;
  label: string;
  /** What to type instead, shown on the right the way Notion shows it. */
  hint: string;
  group: "Basic blocks" | "Media";
  /** Extra words that should match this block when filtering. */
  keywords?: string[];
  insert: () => { text: string; caret: number };
};

const plain =
  (text: string, caret = text.length) =>
  () => ({ text, caret });

/**
 * Caret placed just past the first `marker` in the text.
 *
 * Counting these by hand is how a caret lands one character off and nobody
 * notices until they type into the middle of an attribute name; deriving it
 * means editing the markup cannot leave the offset behind.
 */
const afterFirst = (text: string, marker: string) => () => {
  const index = text.indexOf(marker);
  if (index === -1) throw new Error(`block markup is missing ${marker}`);
  return { text, caret: index + marker.length };
};

export const BLOCKS: Block[] = [
  { id: "h1", label: "Heading 1", hint: "#", group: "Basic blocks", insert: plain("# ") },
  { id: "h2", label: "Heading 2", hint: "##", group: "Basic blocks", insert: plain("## ") },
  { id: "h3", label: "Heading 3", hint: "###", group: "Basic blocks", insert: plain("### ") },
  {
    id: "bulleted",
    label: "Bulleted list",
    hint: "-",
    group: "Basic blocks",
    keywords: ["ul", "unordered"],
    insert: plain("- "),
  },
  {
    id: "numbered",
    label: "Numbered list",
    hint: "1.",
    group: "Basic blocks",
    keywords: ["ol", "ordered"],
    insert: plain("1. "),
  },
  { id: "quote", label: "Quote", hint: ">", group: "Basic blocks", insert: plain("> ") },
  {
    id: "divider",
    label: "Divider",
    hint: "---",
    group: "Basic blocks",
    keywords: ["rule", "hr", "separator"],
    insert: plain("\n---\n\n"),
  },
  {
    id: "code",
    label: "Code block",
    hint: "```",
    group: "Basic blocks",
    keywords: ["snippet", "fence", "syntax"],
    /* The caret lands on the language, which is the first thing to decide. */
    insert: afterFirst("```ts\n\n```\n", "```"),
  },
  {
    id: "link",
    label: "Link",
    hint: "[]()",
    group: "Basic blocks",
    keywords: ["url", "href", "anchor"],
    insert: afterFirst("[](https://)", "["),
  },

  {
    id: "image",
    label: "Image",
    hint: "![]()",
    group: "Media",
    keywords: ["picture", "photo", "png", "jpg", "upload"],
    insert: afterFirst("![](https://)", "!["),
  },
  {
    id: "video",
    label: "Video",
    hint: "<video>",
    group: "Media",
    keywords: ["mp4", "clip", "movie"],
    insert: afterFirst('<video controls muted loop playsinline src="https://"></video>\n', 'src="'),
  },
  {
    id: "carousel",
    label: "Carousel",
    hint: "scroller",
    group: "Media",
    keywords: ["gallery", "slider", "swipe", "images"],
    /*
     * The public side already styles and lightboxes `figure.MediaScroller`,
     * and the note schema already allows it, so a carousel is this markup and
     * nothing more. The caret lands on the first image's URL.
     */
    insert: afterFirst(
      '<figure class="MediaScroller">\n' +
        '  <img src="https://" alt="" />\n' +
        '  <img src="https://" alt="" />\n' +
        "</figure>\n",
      'src="',
    ),
  },
  {
    id: "bookmark",
    label: "Web bookmark",
    hint: "link card",
    group: "Media",
    keywords: ["embed", "preview", "card"],
    insert: afterFirst("> [](https://)\n", "> ["),
  },
];

/** Blocks whose label or keywords contain every word of the query. */
export function filterBlocks(query: string): Block[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return BLOCKS;
  return BLOCKS.filter((block) => {
    const haystack = [block.label, block.id, ...(block.keywords ?? [])].join(" ").toLowerCase();
    return words.every((word) => haystack.includes(word));
  });
}
