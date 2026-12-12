/**
 * The four colours `sweepPage` paints its wave with (deep, vivid, light,
 * pale), read from the palette in timeline-tokens.css so it stays the one
 * place they are written. The same in both themes: the wave crosses either.
 */
export function sweepColors(): string[] {
  const root = getComputedStyle(document.documentElement);
  return ["--paper-caramel", "--paper-ember", "--coffee-ember", "--paper-selection"].map((name) =>
    root.getPropertyValue(name).trim(),
  );
}
