import { element, isBlank, replaceNodes, text, type Node } from "./tree";

/** Names a reader knows a language by, where its own is not one. */
const NAMES: Record<string, string> = {
  js: "JavaScript",
  ts: "TypeScript",
  tsx: "TSX",
  jsx: "JSX",
  py: "Python",
  sh: "Bash",
  shell: "Bash",
  yml: "YAML",
  md: "Markdown",
};
const PLAIN = new Set(["", "plaintext", "text", "txt"]);

const attribute = (node: Node, name: string): string => {
  const value = node.properties?.[name];
  return typeof value === "string" ? value : "";
};

const isCompared = (node: Node | undefined): node is Node =>
  node?.properties?.["dataCompare"] !== undefined;

/** Puts blocks marked `compare` that follow one another side by side. */
function pair(parent: Node): void {
  const grouped: Node[] = [];
  for (const node of parent.children ?? []) {
    pair(node);
    const last = grouped.findLast((earlier) => !isBlank(earlier));
    if (isCompared(node) && last?.properties?.["className"]?.toString() === "CodeCompare") {
      last.children?.push(node);
    } else if (isCompared(node)) {
      grouped.push(element("div", { className: ["CodeCompare"] }, [node]));
    } else {
      grouped.push(node);
    }
  }
  if (parent.children) parent.children = grouped;
}

/**
 * Gives each highlighted block a bar with its name and a copy button.
 *
 * The code itself is not touched here or anywhere after Shiki: what a reader
 * copies has to be what the author wrote, to the character.
 */
export function rehypeCodeBlocks() {
  return (tree: Node): void => {
    replaceNodes(tree, (node) => {
      if (node.tagName !== "pre" || node.properties?.["dataLanguage"] === undefined) return null;
      const language = attribute(node, "dataLanguage");
      const title = attribute(node, "dataTitle");
      const name = title || (PLAIN.has(language) ? "" : (NAMES[language] ?? language));
      /* Whether it can be focused is decided in one place, by rehypeScrollableRegions. */
      const {
        dataCompare,
        dataTitle: _title,
        tabIndex: _a,
        tabindex: _b,
        ...properties
      } = node.properties;
      return element(
        "figure",
        {
          className: ["CodeBlock"],
          ...(dataCompare === undefined ? {} : { dataCompare }),
        },
        [
          element("figcaption", {}, [
            element("span", { className: title ? ["is-title"] : [] }, [text(name)]),
            element("button", { type: "button", dataCopyCode: "" }, [text("Copy")]),
          ]),
          { ...node, properties: { ...properties, ariaLabel: name ? `${name} code` : "Code" } },
        ],
      );
    });
    pair(tree);
  };
}
