/**
 * What the composer's slash menu can insert.
 *
 * Each entry owns its own markdown, because the alternative is a switch in the
 * component that has to be edited in two places every time a block is added.
 * `insert` returns the text to splice in and where the caret should land in
 * it, so a heading puts the caret after the hashes and a link puts it inside
 * the brackets without the component knowing anything about either.
 */
type BlockBase = {
  id: string;
  label: string;
  /** What to type instead, shown on the right the way Notion shows it. */
  hint: string;
  group: "Basic blocks" | "Technical" | "Media";
  /** Extra words that should match this block when filtering. */
  keywords?: string[];
};

/** What the file picker is opened with for a media block. */
export type MediaPick = { accept: string; multiple: boolean; carousel: boolean };

/**
 * A block either writes markdown at the caret, opens the diagram builder or asks for files: an image, a
 * video or a carousel is uploaded, never typed in as a URL.
 */
export type Block = BlockBase &
  ({ insert: () => { text: string; caret: number } } | { pick: MediaPick } | { builds: "diagram" });

export const IMAGE_TYPES = "image/png,image/jpeg,image/webp,image/avif,image/gif";
export const VIDEO_TYPES = "video/mp4,video/webm";

/** A file the server stored, as /api/admin/media answers. */
export type Upload = { url: string; type: string };

/**
 * The markdown for uploaded files: one image or video each, or, for a
 * carousel, the images wrapped in the `figure.MediaScroller` the public side
 * already styles and lightboxes. A video cannot sit in a carousel, so it is
 * placed after it.
 */
export function mediaMarkup(uploads: readonly Upload[], options: { carousel: boolean }): string {
  const one = (upload: Upload): string =>
    upload.type.startsWith("video/")
      ? `<video controls muted loop playsinline src="${upload.url}"></video>`
      : `![](${upload.url})`;
  const images = uploads.filter((upload) => upload.type.startsWith("image/"));
  if (!options.carousel || images.length < 2) return `\n${uploads.map(one).join("\n\n")}\n`;
  const videos = uploads.filter((upload) => upload.type.startsWith("video/"));
  const figure = [
    '<figure class="MediaScroller">',
    ...images.map((image) => `  <img src="${image.url}" alt="" />`),
    "</figure>",
  ].join("\n");
  return `\n${[figure, ...videos.map(one)].join("\n\n")}\n`;
}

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
    id: "table",
    label: "Table",
    hint: "| |",
    group: "Basic blocks",
    keywords: ["grid", "columns", "rows"],
    insert: afterFirst("\n| Name | Value |\n| --- | --- |\n|  |  |\n\n", "| "),
  },
  {
    id: "callout",
    label: "Callout",
    hint: "> [!NOTE]",
    group: "Basic blocks",
    keywords: ["note", "tip", "warning", "important", "caution", "alert"],
    insert: afterFirst("\n> [!NOTE]\n> \n\n", "[!NOTE]\n> "),
  },
  {
    id: "collapsible",
    label: "Collapsible section",
    hint: "opens on tap",
    group: "Basic blocks",
    keywords: ["details", "accordion", "toggle", "hide", "spoiler"],
    insert: afterFirst("\n> [!NOTE]- Title\n> Hidden until it is opened.\n\n", "[!NOTE]- "),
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
    id: "tree",
    label: "File tree",
    hint: "folders",
    group: "Technical",
    keywords: ["directory", "folder", "files", "structure"],
    insert: afterFirst(
      "\n```tree\nproject/\n  src/\n    index.ts\n  README.md\n```\n\n",
      "```tree\n",
    ),
  },
  {
    id: "math",
    label: "Formula",
    hint: "$$",
    group: "Technical",
    keywords: ["math", "maths", "equation", "latex", "katex"],
    insert: afterFirst("\n$$\n\n$$\n\n", "$$\n"),
  },
  {
    id: "mermaid",
    label: "Mermaid diagram",
    hint: "flowchart",
    group: "Technical",
    keywords: ["sequence", "graph", "flow", "state"],
    insert: afterFirst(
      "\n```mermaid\nflowchart LR\n  accTitle: What it shows\n  A[Start] --> B[End]\n```\n\n",
      "accTitle: ",
    ),
  },
  {
    id: "compare",
    label: "Compare code",
    hint: "side by side",
    group: "Technical",
    keywords: ["before", "after", "diff", "versus"],
    insert: afterFirst(
      '\n```ts compare title="Before"\n\n```\n\n```ts compare title="After"\n\n```\n\n',
      'title="Before"\n',
    ),
  },
  {
    id: "marked",
    label: "Code with marked lines",
    hint: "{2}",
    group: "Technical",
    keywords: ["highlight", "line", "title", "filename"],
    insert: afterFirst('\n```ts title="file.ts" {2}\n\n```\n\n', "{2}\n"),
  },
  {
    id: "image",
    label: "Image",
    hint: "upload",
    group: "Media",
    keywords: ["picture", "photo", "png", "jpg", "upload"],
    pick: { accept: IMAGE_TYPES, multiple: true, carousel: false },
  },
  {
    id: "video",
    label: "Video",
    hint: "upload",
    group: "Media",
    keywords: ["mp4", "clip", "movie", "upload"],
    pick: { accept: VIDEO_TYPES, multiple: false, carousel: false },
  },
  {
    id: "carousel",
    label: "Carousel",
    hint: "2+ images",
    group: "Media",
    keywords: ["gallery", "slider", "swipe", "images", "upload"],
    pick: { accept: IMAGE_TYPES, multiple: true, carousel: true },
  },
  {
    id: "diagram",
    label: "Diagram",
    hint: "interactive",
    group: "Media",
    keywords: ["flow", "steps", "arrows", "chart", "interactive"],
    builds: "diagram",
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
