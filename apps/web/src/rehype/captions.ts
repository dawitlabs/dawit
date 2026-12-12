import { element, isBlank, replaceNodes, text, type Node } from "./tree";

/** `![What it shows](photo.png "The caption")`, alone in its paragraph, is a figure with that caption. */
export function rehypeCaptions() {
  return (tree: Node): void =>
    replaceNodes(tree, (node) => {
      if (node.tagName !== "p") return null;
      const [image, ...others] = (node.children ?? []).filter((child) => !isBlank(child));
      const caption = image?.tagName === "img" ? image.properties?.["title"] : undefined;
      if (!image || others.length > 0 || typeof caption !== "string") return null;
      const { title: _title, ...properties } = image.properties ?? {};
      return element("figure", { className: ["Captioned"] }, [
        { ...image, properties },
        element("figcaption", {}, [text(caption)]),
      ]);
    });
}
