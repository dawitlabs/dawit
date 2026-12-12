/**
 * A directory listing, read from what `tree` prints or from plain
 * indentation. Where a name starts says how deep it is, so both are the same
 * thing once the drawing characters are stepped over.
 */
export type Entry = { name: string; note: string; isFolder: boolean; children: Entry[] };

const BRANCHES = /^[\s│├└┬─|`+\\-]*(?=[^\s│├└┬─|`+\\-])/;

export function parseFileTree(source: string): Entry[] {
  const root: Entry = { name: "", note: "", isFolder: true, children: [] };
  const open: { column: number; entry: Entry }[] = [{ column: -1, entry: root }];

  for (const line of source.replace(/\t/g, "    ").split("\n")) {
    if (line.trim() === "") continue;
    const column = BRANCHES.exec(line)?.[0].length ?? 0;
    const [name = "", note = ""] = line.slice(column).split(/\s+#\s+/, 2);
    const entry: Entry = {
      name: name.trim(),
      note: note.trim(),
      isFolder: name.trim().endsWith("/"),
      children: [],
    };
    while ((open.at(-1)?.column ?? -1) >= column) open.pop();
    const parent = open.at(-1)?.entry ?? root;
    parent.isFolder = true;
    parent.children.push(entry);
    open.push({ column, entry });
  }
  return root.children;
}
