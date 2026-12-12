import { parseDiagram, renderDiagram } from "../lib/diagram";
import { fencedSource, replaceNodes, type Node } from "./tree";

/**
 * Draws every ```diagram block.
 *
 * It must run after anything that sanitizes: what it emits is this site's own
 * markup around escaped text, and an allowlist for authors would strip it. A
 * block that does not parse is left alone, so its author sees their lines.
 */
export function rehypeDiagrams() {
  return (tree: Node): void =>
    replaceNodes(tree, (node) => {
      const source = fencedSource(node, "diagram");
      const diagram = source === null ? null : parseDiagram(source);
      return diagram && { type: "raw", value: renderDiagram(diagram) };
    });
}
