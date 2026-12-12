import iconNext from "~icons/lucide/chevron-right?raw";
import iconPrevious from "~icons/lucide/chevron-left?raw";
import iconClose from "~icons/lucide/x?raw";

import { button, carousels, wireSlides, type Slides } from "./slides";

/**
 * Opens an image over the whole screen, with the rest of its carousel either
 * side of it when it is in one.
 *
 * Delegated from the document, so an image in a card rendered later is
 * covered without anything re-running, and the dialog itself is built once on
 * first use rather than shipped in every document.
 *
 * The morph is a view transition between the image in the page and the opened
 * one. A view-transition name has to be unique in the document and the feed
 * can hold dozens of images, so the name is applied to just those two elements
 * for the duration and removed afterwards.
 */

type Media = HTMLElement | SVGElement;
type Opened = { sources: Media[]; copies: Media[]; slides: Slides; track: HTMLElement | null };

let dialog: HTMLDialogElement | null = null;
let opened: Opened | null = null;

const NAME = "--light-box";
const CAROUSEL = ".MediaScroller";

const isMedia = (element: Element): element is Media =>
  (element instanceof HTMLElement || element instanceof SVGElement) &&
  element.localName !== "overscroll-effect";

/** Photos, videos and drawings alike; only the spacers at either end are not slides. */
export const slidesIn = (track: Element): Media[] => [...track.children].filter(isMedia);

/**
 * Hands the transition name from one element to the other.
 *
 * A view-transition name must be unique in the document, so the image in the
 * page and the opened one can never hold it at the same time. Naming both is
 * what made the browser abort with "Animation start failed": the name is moved
 * inside the update callback, which is the frame between the old state being
 * captured and the new one being painted.
 */
function handOver(from: Media | null | undefined, to: Media | null | undefined): void {
  if (from) from.style.viewTransitionName = "";
  if (to) to.style.viewTransitionName = NAME;
}

function lightbox(): HTMLDialogElement {
  /* The client router replaces <body>, taking a dialog made on an earlier page with it. */
  if (dialog?.isConnected) return dialog;

  const created = document.createElement("dialog");
  created.id = "lightbox";
  created.setAttribute("aria-label", "Full screen");
  document.body.append(created);

  /* A click beside the image is a click on its backdrop. */
  created.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.matches("#lightbox, .Lightbox-slide"))
      hide();
  });
  created.addEventListener("keydown", (event) => {
    const by = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (by === 0 || !opened || opened.sources.length < 2) return;
    event.preventDefault();
    opened.slides.go(opened.slides.current() + by);
  });
  /* Escape closes it natively, so the cleanup has to run from `close`. */
  created.addEventListener("close", () => {
    returnToPage();
    created.replaceChildren();
    opened = null;
  });

  dialog = created;
  return created;
}

function copyOf(media: Media): Media {
  const copy = media.cloneNode(true) as Media;
  for (const name of ["loading", "width", "height"]) copy.removeAttribute(name);
  copy.style.viewTransitionName = "";
  if (copy instanceof HTMLVideoElement) copy.controls = true;
  return copy;
}

/** Builds the dialog's contents and opens it on `media`. */
function fill(media: Media): void {
  const target = lightbox();
  const track = media.closest<HTMLElement>(CAROUSEL);
  const sources = track ? slidesIn(track) : [media];
  const copies = sources.map(copyOf);

  const status = document.createElement("p");
  status.setAttribute("role", "status");
  const scroller = document.createElement("div");
  scroller.className = "Lightbox-track";
  const frames = copies.map((copy) => {
    const frame = document.createElement("div");
    frame.className = "Lightbox-slide";
    frame.append(copy);
    return frame;
  });
  scroller.append(...frames);

  const header = document.createElement("header");
  const slides = wireSlides(scroller, frames, status);
  const close = button("Close full screen", iconClose, hide);
  if (sources.length > 1) {
    scroller.tabIndex = 0;
    scroller.setAttribute("role", "group");
    scroller.setAttribute("aria-label", `${sources.length} images`);
    header.append(
      status,
      button("Previous image", iconPrevious, () => slides.go(slides.current() - 1)),
      button("Next image", iconNext, () => slides.go(slides.current() + 1)),
    );
  }
  header.append(close);
  target.replaceChildren(header, scroller);
  target.showModal();
  close.focus();

  opened = { sources, copies, slides, track };
  slides.go(Math.max(0, sources.indexOf(media)), true);
}

/** Leaves the page's carousel on the slide full screen was showing. */
function returnToPage(): void {
  if (opened?.track) carousels.get(opened.track)?.go(opened.slides.current(), true);
}

function canAnimate(): boolean {
  return (
    typeof document.startViewTransition === "function" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function openMedia(media: Media): void {
  if (!canAnimate()) {
    fill(media);
    return;
  }

  handOver(null, media);
  let copy: Media | undefined;
  document
    .startViewTransition(() => {
      fill(media);
      copy = opened?.copies[opened.slides.current()];
      handOver(media, copy);
    })
    .finished.finally(() => handOver(copy, null));
}

function hide(): void {
  const target = dialog;
  if (!target?.open || !opened) return;

  if (!canAnimate()) {
    target.close();
    return;
  }

  const index = opened.slides.current();
  const copy = opened.copies[index];
  const source = opened.sources[index];
  returnToPage();
  handOver(null, copy);
  document
    .startViewTransition(() => {
      handOver(copy, source);
      target.close();
    })
    .finished.finally(() => handOver(source, null));
}

export function initLightbox(): void {
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element) || target.closest("#lightbox")) return;

    /* Only content media, and never an image that is itself a link. */
    const media = target.closest<Media>(
      `${CAROUSEL} > *, .BlogDetail article img, .BlogDetail article video, .PostItem section img, .PostItem section video`,
    );
    if (media === null || !isMedia(media) || media.closest("a") !== null) return;

    event.preventDefault();
    openMedia(media);
  });
}
