import { parseFileTree, type Entry } from "../lib/file-tree";
import { element, fencedSource, replaceNodes, text, type Node } from "./tree";

function item({ name, note, isFolder, children }: Entry): Node {
  const label = [
    element("span", { className: ["FileTree-name"] }, [text(name)]),
    ...(note ? [element("span", { className: ["FileTree-note"] }, [text(note)])] : []),
  ];
  /* A folder with nothing listed in it has nothing to open. */
  return children.length === 0
    ? element("li", { className: isFolder ? ["is-folder"] : [] }, label)
    : element("li", {}, [
        element("details", { open: true }, [
          element("summary", {}, label),
          element("ul", {}, children.map(item)),
        ]),
      ]);
}

/** Turns a ```tree block into folders that open and close, with no script. */
export function rehypeFileTrees() {
  return (tree: Node): void =>
    replaceNodes(tree, (node) => {
      const source = fencedSource(node, "tree");
      if (source === null) return null;
      return element("figure", { className: ["FileTree"], translate: "no" }, [
        element("ul", {}, parseFileTree(source).map(item)),
      ]);
    });
}
