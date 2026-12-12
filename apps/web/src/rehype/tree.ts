/** The little of hast these plugins use. Local, so the public pipeline gains no type package for it. */
export type Node = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: Node[];
};

const textOf = (node: Node): string =>
  node.value ?? (node.children ?? []).map(textOf).join("");

export const element = (
  tagName: string,
  properties: Record<string, unknown>,
  children: Node[] = [],
): Node => ({ type: "element", tagName, properties, children });

export const text = (value: string): Node => ({ type: "text", value });

export const isBlank = (node: Node): boolean =>
  node.type === "text" && (node.value ?? "").trim() === "";

/** Replaces each node `change` answers for, and looks inside the rest. */
export function replaceNodes(parent: Node, change: (node: Node) => Node | null): void {
  if (!parent.children) return;
  parent.children = parent.children.map((node) => {
    const changed = change(node);
    if (changed) return changed;
    replaceNodes(node, change);
    return node;
  });
}

/** What was written in a fenced block of this language, or null when the node is not one. */
export function fencedSource(node: Node, language: string): string | null {
  const code = node.tagName === "pre" ? node.children?.[0] : undefined;
  const classes = code?.tagName === "code" ? code.properties?.["className"] : undefined;
  return code && Array.isArray(classes) && classes.includes(`language-${language}`)
    ? textOf(code)
    : null;
}
