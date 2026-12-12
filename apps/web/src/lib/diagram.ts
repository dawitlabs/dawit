/**
 * A flow diagram: up to six steps joined by arrows, each with a drawing, a
 * label and a sentence the reader gets by choosing it.
 *
 * In a note or an article it is a fenced block of plain lines, so it stays
 * readable in the source and can be fixed without the builder:
 *
 *     ```diagram
 *     title: The journey of a frame
 *     video | Video | The original file, one long stream.
 *     grid | Segments | Cut into pieces a few seconds long.
 *     ```
 *
 * One function turns it into HTML for the published page and for the
 * builder's preview, so the two cannot differ.
 */

export const SHAPES = {
  video: "Video",
  grid: "Pieces",
  phone: "Phone",
  browser: "Browser",
  server: "Server",
  database: "Database",
  cloud: "Cloud",
  code: "Code",
  file: "File",
  person: "Person",
  box: "Box",
} as const;

export type Shape = keyof typeof SHAPES;

export type DiagramStep = { shape: Shape; label: string; note: string };
export type Diagram = { title: string; steps: DiagramStep[] };

export const MIN_STEPS = 2;
export const MAX_STEPS = 6;

const isShape = (value: string): value is Shape => Object.hasOwn(SHAPES, value);

/** Null when it is not a diagram, so the block is shown as the text it is. */
export function parseDiagram(source: string): Diagram | null {
  let title = "";
  const steps: DiagramStep[] = [];

  for (const line of source.split("\n").map((text) => text.trim())) {
    if (line === "") continue;
    const heading = /^title:(.*)$/i.exec(line);
    if (heading) {
      title = (heading[1] ?? "").trim();
      continue;
    }
    const [shape = "", label = "", ...rest] = line.split("|").map((part) => part.trim());
    if (label === "") return null;
    steps.push({ shape: isShape(shape) ? shape : "box", label, note: rest.join(" | ") });
  }

  return steps.length >= MIN_STEPS && steps.length <= MAX_STEPS ? { title, steps } : null;
}

/** One line, and nothing in it that would end the field or the block early. */
const field = (value: string): string =>
  value.replace(/`{3,}/g, "").replace(/\|/g, "/").replace(/\s+/g, " ").trim();

export function diagramBlock(diagram: Diagram): string {
  const steps = diagram.steps.map((step) =>
    [step.shape, field(step.label), field(step.note)].filter(Boolean).join(" | "),
  );
  const title = field(diagram.title);
  return ["```diagram", ...(title ? [`title: ${title}`] : []), ...steps, "```"].join("\n");
}

export type DiagramRange = { start: number; end: number; diagram: Diagram };

/** Every diagram in a piece of Markdown, and where it sits, so it can be edited in place. */
export function findDiagrams(markdown: string): DiagramRange[] {
  return [...markdown.matchAll(/^```diagram[ \t]*\n([\s\S]*?)\n```[ \t]*$/gm)].flatMap((match) => {
    const diagram = parseDiagram(match[1] ?? "");
    return diagram ? [{ start: match.index, end: match.index + match[0].length, diagram }] : [];
  });
}

/** The same Markdown with each diagram reduced to its title, for excerpts and addresses. */
export function withoutDiagrams(markdown: string): string {
  return findDiagrams(markdown).reduceRight(
    (text, { start, end, diagram }) => text.slice(0, start) + diagram.title + text.slice(end),
    markdown,
  );
}

const escapeHtml = (value: string): string =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* `frame` is an outline over a tint, `solid` the accent, `soft` a quieter accent. */
const DRAWINGS: Record<Shape, string> = {
  video:
    '<rect class="frame" x="8" y="14" width="104" height="68" rx="8"/><path class="solid" d="M48 32v32l28-16z"/>',
  grid: [0, 1, 2, 3, 4, 5, 6, 7]
    .map((index) => {
      const x = 10 + (index % 4) * 26;
      const y = index < 4 ? 14 : 51;
      return `<rect class="${index < 4 ? "solid" : "soft"}" x="${x}" y="${y}" width="20" height="31" rx="3" opacity="${1 - (index % 4) * 0.18}"/>`;
    })
    .join(""),
  phone:
    '<rect class="frame" x="34" y="3" width="52" height="90" rx="10"/><rect class="tint" x="41" y="14" width="38" height="66" rx="3"/><path class="solid" d="M53 36v22l17-11z"/>',
  browser:
    '<rect class="frame" x="8" y="12" width="104" height="72" rx="8"/><path class="line" d="M8 30h104"/><circle class="solid" cx="18" cy="21" r="2.6"/><circle class="solid" cx="27" cy="21" r="2.6"/><circle class="solid" cx="36" cy="21" r="2.6"/><rect class="soft" x="20" y="42" width="46" height="6" rx="3"/><rect class="tint" x="20" y="55" width="80" height="18" rx="3"/>',
  server: [10, 38, 66]
    .map(
      (y) =>
        `<rect class="frame" x="18" y="${y}" width="84" height="22" rx="5"/><circle class="solid" cx="31" cy="${y + 11}" r="3.2"/><path class="line" d="M62 ${y + 11}h28"/>`,
    )
    .join(""),
  database:
    '<path class="frame" d="M24 22v52c0 7 16 12 36 12s36-5 36-12V22"/><ellipse class="frame" cx="60" cy="22" rx="36" ry="12"/><path class="line" d="M24 40c0 7 16 12 36 12s36-5 36-12M24 58c0 7 16 12 36 12s36-5 36-12"/>',
  cloud:
    '<path class="frame" d="M36 76a20 20 0 0 1-2-40 28 28 0 0 1 53-3 22 22 0 0 1-1 43z"/><path class="line" d="M60 66V46m-9 9 9-9 9 9"/>',
  code: '<rect class="frame" x="8" y="14" width="104" height="68" rx="8"/><path class="line" d="M42 36 28 48l14 12M78 36l14 12-14 12M66 32 54 64"/>',
  file: '<path class="frame" d="M34 6h34l20 20v58a6 6 0 0 1-6 6H34a6 6 0 0 1-6-6V12a6 6 0 0 1 6-6z"/><path class="line" d="M68 6v20h20M40 44h36M40 57h36M40 70h22"/>',
  person:
    '<circle class="frame" cx="60" cy="30" r="17"/><path class="frame" d="M26 88c0-20 15-31 34-31s34 11 34 31z"/>',
  box: '<rect class="frame" x="12" y="16" width="96" height="64" rx="10"/><rect class="soft" x="48" y="36" width="24" height="24" rx="5"/>',
};

const ARROW = '<path pathLength="1" d="M4 12h30"/><path class="Diagram-head" d="m27 4 9 8-9 8"/>';

/** Stable for the same diagram, so a page rebuilt from the same source is the same page. */
function nameOf(diagram: Diagram): string {
  let hash = 5381;
  for (const character of JSON.stringify(diagram)) {
    hash = ((hash * 33) ^ character.charCodeAt(0)) >>> 0;
  }
  return `diagram-${hash.toString(36)}`;
}

/**
 * The steps are radio buttons, so choosing one needs no script: the arrow
 * keys move between them and CSS shows the sentence of the one that is
 * checked. A diagram with nothing to say about its steps has no buttons.
 */
export function renderDiagram(diagram: Diagram): string {
  const name = nameOf(diagram);
  const isInteractive = diagram.steps.some((step) => step.note !== "");
  const title = escapeHtml(diagram.title);
  const last = diagram.steps.length - 1;

  const steps = diagram.steps.map((step, index) => {
    const drawing = `<svg class="Diagram-drawing" viewBox="0 0 120 96" aria-hidden="true">${DRAWINGS[step.shape]}</svg>`;
    const label = `<span class="Diagram-label">${escapeHtml(step.label)}</span>`;
    const place = `style="--i:${index}"`;
    const note = `${name}-${index}`;
    const choice = `<input type="radio" name="${name}"${index === 0 ? " checked" : ""}${step.note ? ` aria-describedby="${note}"` : ""}>`;
    const body = isInteractive
      ? `<label class="Diagram-step" ${place}>${choice}${drawing}${label}</label><p class="Diagram-note" id="${note}">${escapeHtml(step.note)}</p>`
      : `<div class="Diagram-step" ${place}>${drawing}${label}</div>`;
    const arrow =
      index < last
        ? `<svg class="Diagram-arrow" ${place} viewBox="0 0 40 24" aria-hidden="true">${ARROW}</svg>`
        : "";
    return body + arrow;
  });

  return [
    `<figure class="Diagram" data-steps="${diagram.steps.length}">`,
    title && `<figcaption class="Diagram-title">${title}</figcaption>`,
    `<div class="Diagram-steps"${isInteractive ? ` role="radiogroup" aria-label="${title || "Steps"}"` : ""}>`,
    ...steps,
    "</div></figure>",
  ].join("");
}
