/**
 * `<overscroll-effect>` — a spacer that stops a nested scroller chaining to
 * the page, and springs back when you push past its end.
 *
 * The reference uses it either side of every horizontal scroller. CSS
 * `overscroll-behavior` already stops the chaining; what it cannot do is give
 * the reader the rubber-band they expect on a scroller that does not have
 * one, which is what makes a snap gallery feel finished rather than stuck.
 *
 * It is a spacer, not content, so it is `aria-hidden` and has no focusable
 * parts. Where custom elements are unavailable it is an inert inline element
 * that occupies its width and does nothing else.
 */
class OverscrollEffect extends HTMLElement {
  connectedCallback(): void {
    this.setAttribute("aria-hidden", "true");

    const scroller = this.parentElement;
    if (scroller === null) return;
    /* Belt and braces: the stylesheet sets this too, but a scroller built
       later should not depend on having been styled first. */
    scroller.style.overscrollBehaviorInline = "contain";
  }
}

export function initOverscrollEffects(): void {
  if (typeof customElements === "undefined") return;
  if (customElements.get("overscroll-effect")) return;
  customElements.define("overscroll-effect", OverscrollEffect);
}
