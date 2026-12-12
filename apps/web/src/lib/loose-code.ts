/**
 * Finds what was almost certainly code or a table and is not marked as such.
 *
 * Pasted as plain text, a command is only a sentence to Markdown: its lines
 * run together and a reader cannot run it. Nothing is changed on a guess. The
 * editor shows what was found, and the author decides.
 */
export type LooseBlock = { start: number; end: number; preview: string; replacement: string };

const COMMAND =
  /^\s*(?:\$ |(?:sudo|npm|pnpm|npx|yarn|bun|git|curl|docker|python3?|pip|node|deno|go|cargo|ffmpeg|ffprobe|ffplay|cat|mkdir|cd|ls|rm|cp|mv|chmod|ssh|brew|apt|psql)\s+\S)/;
/* What a sentence that happens to begin with "go" or "cat" does not have. */
const SHELLISH =
  /\s--?[a-z]|[/\\~]\S|\S\.\w{1,5}(?:\s|$)|^\s*\$ |^\s*(?:npm|pnpm|yarn|bun|git|docker) [a-z-]+(?:\s\S+)?$/i;
const SENTENCE = /[.!?:]$/;
const TREE = /[├└]/;
const CONTINUED = /\S \\$/;
const DIRECTIVE = /^#[A-Z][A-Z0-9-]{2,}/;
const TABLE_ROW = /\S\t\S/;

const isCode = (line: string): boolean =>
  TREE.test(line) ||
  CONTINUED.test(line) ||
  DIRECTIVE.test(line) ||
  (COMMAND.test(line) && SHELLISH.test(line) && !SENTENCE.test(line));

const row = (cells: readonly string[]): string => `| ${cells.join(" | ")} |`;

function tableOf(lines: readonly string[]): string {
  const rows = lines.map((line) =>
    line.split("\t").map((cell) => cell.trim().replace(/\|/g, "\\|")),
  );
  const [head = [], ...body] = rows;
  return [row(head), row(head.map(() => "---")), ...body.map(row)].join("\n");
}

function fenceOf(lines: readonly string[]): string {
  const language = lines.some((line) => TREE.test(line))
    ? "tree"
    : lines.some((line) => COMMAND.test(line))
      ? "bash"
      : "text";
  return ["```" + language, ...lines, "```"].join("\n");
}

export function findLooseCode(markdown: string): LooseBlock[] {
  const found: LooseBlock[] = [];
  let at = 0;
  let fence: string | null = null;
  let run: { start: number; lines: string[] } | null = null;

  const close = (): void => {
    if (!run) return;
    const { start, lines } = run;
    run = null;
    const isTable = lines.length > 1 && lines.every((line) => TABLE_ROW.test(line));
    if (!isTable && !lines.some(isCode)) return;
    found.push({
      start,
      end: start + lines.join("\n").length,
      preview: (lines.find((line) => line.trim() !== "") ?? "").trim().slice(0, 60),
      replacement: isTable ? tableOf(lines) : fenceOf(lines),
    });
  };

  for (const line of markdown.split("\n")) {
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1];
    if (fence !== null) {
      if (marker?.startsWith(fence)) fence = null;
    } else if (marker) {
      close();
      fence = marker;
    } else if (line.trim() === "" || /^\s*(?:<|\||>|[-*] |\d+\. )/.test(line)) {
      close();
    } else {
      run ??= { start: at, lines: [] };
      run.lines.push(line);
    }
    at += line.length + 1;
  }
  close();
  return found;
}

/** The text with each of them put right. */
export const fixLooseCode = (markdown: string, blocks: readonly LooseBlock[]): string =>
  blocks.reduceRight(
    (text, { start, end, replacement }) => text.slice(0, start) + replacement + text.slice(end),
    markdown,
  );
