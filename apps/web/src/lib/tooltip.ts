/**
 * Tooltips for anything carrying `data-tooltip`.
 *
 * One element is created and moved between anchors rather than one per
 * trigger, because a tooltip is only ever shown for the thing under the
 * pointer and a feed can hold hundreds of triggers.
 *
 * It is decoration throughout: the trigger's own accessible name already
 * carries the text, the popover is `pointer-events: none`, and the stylesheet
 * hides it entirely where anchor positioning is missing. Nothing here is the
 * only route to any information.
 */

const SUPPORTED =
  typeof CSS !== "undefined" &&
  CSS.supports("position-area: block-start") &&
  CSS.supports("position-try-fallbacks: flip-block");

let tip: HTMLElement | null = null;
let anchorCounter = 0;

function tooltipElement(): HTMLElement {
  /* The client router replaces <body>, taking a tooltip made on an earlier page with it. */
  if (tip?.isConnected) return tip;

  const created = document.createElement("nerdy-tooltip");
  created.setAttribute("popover", "manual");
  /* Decoration: the trigger is already named, so this must not be announced. */
  created.setAttribute("aria-hidden", "true");

  const body = document.createElement("span");
  body.className = "NerdyTooltip-body";
  created.append(body);

  document.body.append(created);
  tip = created;
  return created;
}

function show(trigger: HTMLElement): void {
  const text = trigger.dataset["tooltip"];
  if (!text) return;

  const element = tooltipElement();
  const body = element.firstElementChild;
  if (!(body instanceof HTMLElement)) return;

  body.replaceChildren();
  const [name, ...rest] = text.split("\n");
  const nameNode = document.createElement("span");
  nameNode.className = "NerdyTooltip-name";
  nameNode.textContent = name ?? "";
  body.append(nameNode);

  if (rest.length > 0) {
    const sub = document.createElement("span");
    sub.className = "NerdyTooltip-sub";
    sub.textContent = rest.join("\n");
    body.append(sub);
  }

  /*
   * An anchor name has to be unique, and the trigger may not have one yet.
   * It is assigned once and kept, so repeated hovers do not grow the list.
   */
  if (!trigger.style.anchorName) {
    anchorCounter += 1;
    trigger.style.anchorName = `--tip-anchor-${anchorCounter}`;
  }
  element.style.positionAnchor = trigger.style.anchorName;

  try {
    element.showPopover();
  } catch {
    /* Already open, or popover is unsupported; neither is worth reporting. */
  }
}

function hide(): void {
  try {
    tip?.hidePopover();
  } catch {
    /* Already closed. */
  }
}

export function initTooltips(): void {
  if (!SUPPORTED) return;

  /*
   * Delegated from the document, so a card rendered later is covered without
   * anything re-running. `pointerover` rather than `mouseenter` because only
   * the former bubbles.
   */
  document.addEventListener("pointerover", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>("[data-tooltip]");
    if (trigger === null) {
      hide();
      return;
    }
    show(trigger);
  });

  document.addEventListener("pointerleave", hide, true);

  /* A keyboard reader gets the same thing on focus. */
  document.addEventListener("focusin", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const trigger = target.closest<HTMLElement>("[data-tooltip]");
    if (trigger === null) {
      hide();
      return;
    }
    show(trigger);
  });

  document.addEventListener("focusout", hide);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hide();
  });
  addEventListener("scroll", hide, { passive: true });
}
