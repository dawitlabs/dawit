/**
 * Where the caret is, in pixels, inside a textarea.
 *
 * A textarea gives no way to ask. The way everyone does it is to build a div
 * that wraps text identically, fill it with the value up to the caret, and
 * measure a marker at the end — so the only thing that matters here is that
 * every property which affects line breaking is copied across.
 */
const COPIED = [
  "boxSizing",
  "width",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "letterSpacing",
  "lineHeight",
  "textTransform",
  "textIndent",
  "whiteSpace",
  "wordSpacing",
  "wordBreak",
  "overflowWrap",
  "tabSize",
] as const;

export type Point = { x: number; y: number };

export function caretPoint(field: HTMLTextAreaElement): Point {
  const style = getComputedStyle(field);
  const mirror = document.createElement("div");

  for (const property of COPIED) mirror.style[property] = style[property];
  mirror.style.position = "absolute";
  mirror.style.visibility = "hidden";
  mirror.style.whiteSpace = "pre-wrap";
  mirror.style.overflowWrap = "break-word";

  mirror.textContent = field.value.slice(0, field.selectionStart);

  /*
   * A zero-width space, not an empty span: an empty inline box has no
   * position of its own, so the marker would measure as the start of the line
   * whenever the caret sits at the end of one.
   */
  const marker = document.createElement("span");
  marker.textContent = "​";
  mirror.append(marker);

  document.body.append(mirror);
  const box = field.getBoundingClientRect();
  const point = {
    x: box.left + marker.offsetLeft - field.scrollLeft,
    y: box.top + marker.offsetTop - field.scrollTop + Number.parseFloat(style.lineHeight || "20"),
  };
  mirror.remove();
  return point;
}
