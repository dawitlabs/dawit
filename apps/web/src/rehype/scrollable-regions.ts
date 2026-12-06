/**
 * Prepares rendered article content for keyboard use and for translation.
 *
 * A region that scrolls but contains nothing focusable cannot be scrolled
 * without a pointer, which fails WCAG 2.1.1. Wide tables get a focusable
 * wrapper and code blocks get a tabindex, so both can be scrolled with the
 * keyboard alone.
 *
 * Code is also marked `translate="no"`. Browser auto-translate otherwise
 * rewrites identifiers and commands inside a sample, so a reader on a
 * translated page is given code that no longer runs. The attribute inherits,
 * so a `<pre>` covers everything inside it and only inline code needs its own.
 *
 * Written locally rather than pulled from a package: the transform is small
 * and avoids adding a dependency to the public rendering path.
 */

type Properties = Record<string, unknown>;

type Element = {
  type: "element";
  tagName: string;
  properties?: Properties;
  children: Node[];
};

type Node = Element | { type: string; children?: Node[] };

function isElement(node: Node): node is Element {
  return node.type === "element" && typeof (node as Element).tagName === "string";
}

function visit(node: Node, insideCode: boolean): void {
  const children = node.children;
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
      visit(child, insideCode);
      continue;
    }

    if (child.tagName === "pre") {
      child.properties = { ...child.properties, tabindex: 0, translate: "no" };
      visit(child, true);
      continue;
    }

    if (child.tagName === "code" && !insideCode) {
      child.properties = { ...child.properties, translate: "no" };
      visit(child, true);
      continue;
    }

    visit(child, insideCode);
  }
}

export function rehypeScrollableRegions() {
  return (tree: Node): void => {
    visit(tree, false);
  };
}
