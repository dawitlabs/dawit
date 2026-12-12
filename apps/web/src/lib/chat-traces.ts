/**
 * Finds what a chat assistant leaves in text that was copied from it.
 *
 * Two kinds, and the difference matters. A leftover is certain: no author
 * types `oaicite` or answers "Certainly!" to nobody. A habit is only wording
 * readers have come to associate with these tools, and the author may mean it.
 * This cannot tell who wrote something, and does not claim to.
 */
export type ChatTrace = {
  kind: "leftover" | "habit";
  what: string;
  start: number;
  end: number;
  text: string;
};

type Rule = { kind: ChatTrace["kind"]; what: string; pattern: RegExp };

const RULES: Rule[] = [
  {
    kind: "leftover",
    what: "A citation code readers cannot use",
    pattern:
      /:?contentReference\[[^\]]*\](?:\{[^}]*\})?|\[?oaicite:[^\s\]]*\]?|oai_citation\S*|【[^】\n]{1,60}】|[-]+(?:cite|turn\d)?|\bturn\d+(?:search|view|news|image|file)\d+\b/g,
  },
  {
    kind: "leftover",
    what: "A link that says it came from a chat",
    pattern: /[?&]utm_source=(?:chatgpt\.com|openai|copilot[\w.]*|perplexity|claude[\w.]*)/g,
  },
  {
    kind: "leftover",
    what: "A file only your chat could open",
    pattern: /sandbox:\/mnt\/data\S*/g,
  },
  {
    kind: "leftover",
    what: "The assistant talking about itself",
    pattern:
      /\bas an ai(?: language)?(?: model| assistant)?,|\bas of my (?:last|latest) (?:update|training)\b|\bmy (?:knowledge|training) (?:cutoff|data)\b/gi,
  },
  {
    kind: "leftover",
    what: "The assistant answering you",
    pattern:
      /^(?:certainly|sure|sure thing|of course|absolutely|great question)(?:!|[,.:]? here(?:'|’| i)s).*$|^here(?:'|’)s (?:the|a|an|your) (?:\w+ )?(?:revised|updated|polished|rewritten|improved|refined|cleaned-up) .*$|^(?:would you like me to|let me know if (?:you|there)|i hope this helps|feel free to (?:ask|reach|let)|if you(?:'|’)d like, i can|want me to)\b.*$/gim,
  },
  {
    kind: "leftover",
    what: "The label of a copy button",
    pattern: /^(?:copy code|copy edit)$/gim,
  },
  {
    kind: "leftover",
    what: "A blank that was never filled in",
    pattern: /\[(?:insert|your|add|link to)\b[^\]\n]{0,50}\](?![(:[])/gi,
  },
  {
    kind: "habit",
    what: "A phrase these tools overuse",
    pattern:
      /\bdelv(?:e|es|ing) into\b|\brich tapestry\b|\bin today(?:'|’)s (?:fast-paced|digital|ever-evolving)\b|\bever-evolving\b|\bit(?:'|’)s (?:important|worth) (?:to note|noting) that\b|\bgame[- ]changer\b|\bunlock(?:s|ing)? the (?:full )?(?:power|potential)\b|\bnavigat(?:e|ing) the complexities\b|\bstands as a testament\b|\bin conclusion,/gi,
  },
  {
    kind: "habit",
    what: "“Not just this, but that”",
    pattern:
      /\b(?:isn(?:'|’)t|is not|not) (?:just|only|merely) [^.\n]{2,70}?(?:, but|; it(?:'|’)s|, it(?:'|’)s)/gi,
  },
];

/** One long dash is punctuation. Several are what readers notice. */
const DASHES_NOTICED = 3;

/** Code is not prose, so it is blanked out, at its own length to keep every position true. */
const withoutCode = (markdown: string): string =>
  markdown.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1[ \t]*$|`[^`\n]+`/gm, (code) =>
    code.replace(/[^\n]/g, " "),
  );

export function findChatTraces(markdown: string): ChatTrace[] {
  const prose = withoutCode(markdown);
  const found = RULES.flatMap(({ kind, what, pattern }) =>
    [...prose.matchAll(pattern)].map((match) => ({
      kind,
      what,
      start: match.index,
      end: match.index + match[0].length,
      text: match[0].trim().slice(0, 70),
    })),
  );

  const dashes = [...prose.matchAll(/[^\s—]*\s?—\s?[^\s—]*/g)];
  const [first] = dashes;
  if (first && dashes.length >= DASHES_NOTICED) {
    found.push({
      kind: "habit",
      what: `${dashes.length} long dashes`,
      start: first.index,
      end: first.index + first[0].length,
      text: first[0].trim(),
    });
  }

  return found.toSorted((a, b) =>
    a.kind === b.kind ? a.start - b.start : a.kind === "leftover" ? -1 : 1,
  );
}
