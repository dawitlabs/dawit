import { replaceNodes, type Node } from "./tree";

/** Says in words what a tick box in a checklist shows, as it has no label of its own. */
export function rehypeTaskLists() {
  return (tree: Node): void =>
    replaceNodes(tree, (node) => {
      if (node.tagName !== "input" || node.properties?.["type"] !== "checkbox") return null;
      const ariaLabel = node.properties["checked"] ? "Done" : "Not done";
      return { ...node, properties: { ...node.properties, ariaLabel } };
    });
}
