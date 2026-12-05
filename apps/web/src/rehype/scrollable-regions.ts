/**
 * Makes horizontally scrollable article content reachable by keyboard.
 *
 * A region that scrolls but contains nothing focusable cannot be scrolled
 * without a pointer, which fails WCAG 2.1.1. Wide tables get a focusable
 * wrapper and code blocks get a tabindex, so both can be scrolled with the
 * keyboard alone.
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

function visit(node: Node): void {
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
      visit(child);
      continue;
    }

    if (child.tagName === "pre") {
      child.properties = { ...child.properties, tabindex: 0 };
    }

    visit(child);
  }
}

export function rehypeScrollableRegions() {
  return (tree: Node): void => {
    visit(tree);
  };
}
