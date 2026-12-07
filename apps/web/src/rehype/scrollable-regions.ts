/**
 * Prepares rendered article content for keyboard use and for translation.
 *
 * A region that scrolls but contains nothing focusable cannot be scrolled
 * without a pointer, which fails WCAG 2.1.1. Wide tables get a focusable
 * wrapper so they can be scrolled with the keyboard alone. Code blocks do not
 * scroll: they wrap.
 *
 * Code is also marked `translate="no"`. Browser auto-translate otherwise
 * rewrites identifiers and commands inside a sample, so a reader on a
 * translated page is given code that no longer runs. The attribute inherits,
 * so a `<pre>` covers everything inside it and only inline code needs its own.
 *
 * Each code block is also set as a numbered exhibit, a figure whose caption
 * names its language ("Exhibit 2 · TypeScript"). Done here rather than in the
 * browser so the caption is in the HTML a reader gets with scripting off.
 *
 * Written locally rather than pulled from a package: the transform is small
 * and avoids adding a dependency to the public rendering path.
 */

const LANGUAGE: Readonly<Record<string, string>> = {
  ts: "TypeScript",
  typescript: "TypeScript",
  tsx: "TSX",
  js: "JavaScript",
  javascript: "JavaScript",
  json: "JSON",
  sh: "Shell",
  bash: "Shell",
  shell: "Shell",
  fish: "Shell",
  css: "CSS",
  html: "HTML",
  astro: "Astro",
  svelte: "Svelte",
  md: "Markdown",
  diff: "Diff",
  yaml: "YAML",
  yml: "YAML",
  sql: "SQL",
  rust: "Rust",
  go: "Go",
  python: "Python",
  py: "Python",
};

function languageOf(pre: Element): string {
  const raw = pre.properties?.["dataLanguage"];
  const key = typeof raw === "string" ? raw.toLowerCase() : "";
  return LANGUAGE[key] ?? "Text";
}

type Properties = Record<string, unknown>;

type Element = {
  type: "element";
  tagName: string;
  properties?: Properties;
  children: Node[];
};

type Text = { type: "text"; value: string };

type Node = Element | Text | { type: string; children?: Node[] };

function isElement(node: Node): node is Element {
  return node.type === "element" && typeof (node as Element).tagName === "string";
}

function visit(node: Node, insideCode: boolean, exhibits: { count: number }): void {
  const children = "children" in node ? node.children : undefined;
  if (!children) return;

  for (let i = 0; i < children.length; i += 1) {
    const child = children[i];
    if (!child || !isElement(child)) continue;

    if (child.tagName === "table") {
      children[i] = {
        type: "element",
        tagName: "div",
        properties: { className: ["table-scroll"], tabindex: 0 },
        children: [child],
      };
      // The table itself needs no further work; descend for nested content.
      visit(child, insideCode, exhibits);
      continue;
    }

    if (child.tagName === "pre") {
      // No tabindex: code wraps (prose.css), so a block never scrolls and a
      // tab stop on it would be a stop with nothing to do.
      child.properties = { ...child.properties, translate: "no" };
      visit(child, true, exhibits);
      exhibits.count += 1;
      children[i] = {
        type: "element",
        tagName: "figure",
        properties: { className: ["exhibit"] },
        children: [
          {
            type: "element",
            tagName: "figcaption",
            properties: { className: ["exhibit__caption"] },
            children: [
              {
                type: "element",
                tagName: "span",
                properties: { className: ["exhibit__no"] },
                children: [{ type: "text", value: `Exhibit ${exhibits.count}` }],
              },
              { type: "text", value: ` · ${languageOf(child)}` },
            ],
          },
          child,
        ],
      };
      continue;
    }

    if (child.tagName === "code" && !insideCode) {
      child.properties = { ...child.properties, translate: "no" };
      visit(child, true, exhibits);
      continue;
    }

    visit(child, insideCode, exhibits);
  }
}

export function rehypeScrollableRegions() {
  return (tree: Node): void => {
    visit(tree, false, { count: 0 });
  };
}
