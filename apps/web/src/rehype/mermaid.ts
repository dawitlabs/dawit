import { renderMermaidSVG } from "beautiful-mermaid";

import { fencedSource, replaceNodes, type Node } from "./tree";

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** Mermaid's own line for a diagram's name, which a screen reader is given in place of the drawing. */
const NAME = /^\s*accTitle\s*:\s*(.+)$/m;

/**
 * Draws ```mermaid blocks while the page is built, so a reader downloads an
 * SVG and not the two megabytes that make one.
 *
 * The library puts a `<style>` in each drawing that loads a font from Google.
 * It is taken out: the site makes no third-party requests, its CSP would
 * refuse the style anyway, and the colours are set in timeline-prose.css. A
 * block it cannot draw is left as the text it is.
 */
export function rehypeMermaid() {
  return (tree: Node): void => {
    let count = 0;
    replaceNodes(tree, (node) => {
      const source = fencedSource(node, "mermaid");
      if (source === null) return null;
      const name = NAME.exec(source)?.[1]?.trim() ?? "Diagram";
      let svg: string;
      try {
        svg = renderMermaidSVG(source.replace(NAME, ""));
      } catch {
        return null;
      }
      count += 1;
      /* Arrowheads are found by id, and two diagrams would share them. */
      const prefix = `mermaid-${count}-`;
      const drawing = svg
        .replace(/<style>[\s\S]*?<\/style>/g, "")
        .replace(/^<svg([^>]*?) style="[^"]*"/, "<svg$1")
        .replace(/\bid="/g, `id="${prefix}`)
        .replace(/url\(#/g, `url(#${prefix}`)
        .replace("<svg", `<svg role="img" aria-label="${escapeHtml(name)}"`);
      return {
        type: "raw",
        value: `<figure class="Mermaid" tabindex="0" role="group" aria-label="${escapeHtml(name)}">${drawing}</figure>`,
      };
    });
  };
}
