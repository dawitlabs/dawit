import { rehypeHeadingIds, type RehypePlugins, type RemarkPlugins } from "@astrojs/markdown-remark";
import { parseMetaHighlightString, transformerMetaHighlight } from "@shikijs/transformers";
import rehypeCallouts from "rehype-callouts";
import rehypeKatex from "rehype-katex";
import remarkMath from "remark-math";

import { rehypeCaptions } from "./rehype/captions";
import { rehypeCodeBlocks } from "./rehype/code-blocks";
import { rehypeDiagrams } from "./rehype/diagrams";
import { rehypeFileTrees } from "./rehype/file-trees";
import { rehypeHeadingLinks } from "./rehype/heading-links";
import { rehypeLinkIcons } from "./rehype/link-icons";
import { rehypeMermaid } from "./rehype/mermaid";
import { rehypeScrollableRegions } from "./rehype/scrollable-regions";
import { rehypeTaskLists } from "./rehype/task-lists";
import { syntaxDark, syntaxLight } from "./shiki-theme.js";

/**
 * How Markdown becomes a page, once, for everything that does it: articles at
 * build time, notes when they are saved, and the studio's preview of both.
 *
 * The rule under all of it is that code comes out as it went in. So nothing
 * rewrites punctuation: smart typography turned `--bind` into a dash wherever
 * a command had been pasted without its fence, and no reader could run it.
 */
export const smartypants = false;

/** Blocks the plugins below draw. The rest are code, and Shiki colours them. */
export const syntaxHighlight = {
  type: "shiki" as const,
  excludeLangs: ["math", "diagram", "tree", "mermaid"],
};

type Transformer = ReturnType<typeof transformerMetaHighlight>;

/**
 * Reads what follows the language: `title="server.ts"`, `{2,5-7}` to mark
 * lines, and `compare` to stand beside the next block. All of it is beside the
 * code. Shiki's `// [!code]` comments are not used, because they edit it.
 */
const readMeta: Transformer = {
  name: "read-meta",
  pre(node) {
    // oxlint-disable-next-line no-underscore-dangle -- Shiki's own name for the text after the language
    const meta = this.options.meta?.__raw ?? "";
    const title = /\btitle="([^"]*)"/.exec(meta)?.[1];
    if (title) node.properties["dataTitle"] = title;
    if (/(^|\s)compare(\s|$)/.test(meta)) node.properties["dataCompare"] = "";
    if (parseMetaHighlightString(meta)) node.properties["dataMarked"] = "";
  },
};

export const shikiConfig = {
  themes: { light: syntaxLight, dark: syntaxDark },
  defaultColor: false as const,
  wrap: false,
  transformers: [transformerMetaHighlight({ className: "is-marked" }), readMeta],
};

/* `$5 and $6` is money. Formulas are written `$$a^2$$`, in a line or on their own. */
export const remarkPlugins: RemarkPlugins = [[remarkMath, { singleDollarTextMath: false }]];

/**
 * In order: the blocks that are drawn, then what reads the finished tree. All
 * of it runs after a note has been sanitized, as what these emit is this
 * site's own markup and an allowlist for authors would strip it.
 */
export const rehypePlugins: RehypePlugins = [
  rehypeDiagrams,
  rehypeFileTrees,
  rehypeMermaid,
  [rehypeCallouts, { theme: "github" }],
  /* MathML, which browsers draw themselves: no stylesheet and no fonts to send. */
  [rehypeKatex, { output: "mathml", throwOnError: false, strict: false }],
  rehypeCaptions,
  rehypeTaskLists,
  rehypeCodeBlocks,
  rehypeHeadingIds,
  rehypeHeadingLinks,
  rehypeScrollableRegions,
  rehypeLinkIcons,
];
