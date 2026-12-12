import { parseDiagram, renderDiagram } from "../lib/diagram";

type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

const textOf = (node: Node): string => node.value ?? (node.children ?? []).map(textOf).join("");

function sourceOf(node: Node): string | null {
  const code = node.tagName === "pre" ? node.children?.[0] : undefined;
  const classes = code?.tagName === "code" ? code.properties?.["className"] : undefined;
  return code && Array.isArray(classes) && classes.includes("language-diagram")
    ? textOf(code)
    : null;
}

/**
 * Draws every ```diagram block.
 *
 * It must run after anything that sanitizes: what it emits is this site's own
 * markup around escaped text, and an allowlist for authors would strip it. A
 * block that does not parse is left alone, so its author sees their lines.
 */
export function rehypeDiagrams() {
  return (tree: Node): void => {
    const walk = (parent: Node): void => {
      if (!parent.children) return;
      parent.children = parent.children.map((node) => {
        const source = sourceOf(node);
        const diagram = source === null ? null : parseDiagram(source);
        if (diagram) return { type: "raw", value: renderDiagram(diagram) };
        walk(node);
        return node;
      });
    };
    walk(tree);
  };
}
