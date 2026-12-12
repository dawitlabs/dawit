import { element, replaceNodes, type Node } from "./tree";

/**
 * A link to each section, beside its heading. The sign is drawn by CSS: text
 * in the link would be read as part of the heading, here and in the contents.
 */
export function rehypeHeadingLinks() {
  return (tree: Node): void =>
    replaceNodes(tree, (node) => {
      const id = node.properties?.["id"];
      if (!/^h[2-4]$/.test(node.tagName ?? "") || typeof id !== "string") return null;
      if (id === "footnote-label") return null;
      const link = element("a", {
        href: `#${id}`,
        className: ["HeadingLink"],
        ariaLabel: "Link to this section",
      });
      return { ...node, children: [...(node.children ?? []), link] };
    });
}
