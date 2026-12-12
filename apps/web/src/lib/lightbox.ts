/**
 * Opens an image at full size over the page.
 *
 * Delegated from the document, so an image in a card rendered later is
 * covered without anything re-running, and the dialog itself is built once on
 * first use rather than shipped in every document.
 *
 * The morph is a view transition between the thumbnail and the opened image.
 * A view-transition name has to be unique in the document and the feed can
 * hold dozens of images, so the name is applied to just those two elements
 * for the duration and removed afterwards.
 */

let dialog: HTMLDialogElement | null = null;
let source: HTMLElement | null = null;

const NAME = "--light-box";

/**
 * Hands the transition name from one element to the other.
 *
 * A view-transition name must be unique in the document, so the thumbnail and
 * the opened image can never hold it at the same time. Naming both is what
 * made the browser abort with "Animation start failed": the name is moved
 * inside the update callback, which is the frame between the old state being
 * captured and the new one being painted.
 */
function handOver(from: HTMLElement | null, to: HTMLElement | null): void {
  if (from !== null) from.style.viewTransitionName = "";
  if (to !== null) to.style.viewTransitionName = NAME;
}

function lightbox(): HTMLDialogElement {
  /* The client router replaces <body>, taking a dialog made on an earlier page with it. */
  if (dialog?.isConnected) return dialog;

  const created = document.createElement("dialog");
  created.id = "lightbox";

  const header = document.createElement("header");
  const close = document.createElement("button");
  close.type = "button";
  close.textContent = "Close";
  header.append(close);

  const figure = document.createElement("figure");

  created.append(header, figure);
  document.body.append(created);

  close.addEventListener("click", () => hide());
  /* A click on the dialog itself is a click on its backdrop. */
  created.addEventListener("click", (event) => {
    if (event.target === created) hide();
  });
  /* Escape closes it natively, so the cleanup has to run from `close`. */
  created.addEventListener("close", () => {
    figure.replaceChildren();
    handOver(source, null);
    source = null;
  });

  dialog = created;
  return created;
}

function openedMedia(): HTMLElement | null {
  return dialog?.querySelector<HTMLElement>("figure > :is(img, video)") ?? null;
}

function swap(media: HTMLImageElement | HTMLVideoElement): void {
  const target = lightbox();
  const figure = target.querySelector("figure");
  if (figure === null) return;

  const copy = media.cloneNode(true) as HTMLElement;
  copy.removeAttribute("loading");
  copy.removeAttribute("width");
  copy.removeAttribute("height");
  copy.style.viewTransitionName = "";
  if (copy instanceof HTMLVideoElement) copy.controls = true;
  figure.replaceChildren(copy);
}

function canAnimate(): boolean {
  return (
    typeof document.startViewTransition === "function" &&
    !matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function show(media: HTMLImageElement | HTMLVideoElement): void {
  const target = lightbox();

  if (!canAnimate()) {
    swap(media);
    target.showModal();
    return;
  }

  source = media;
  handOver(null, media);

  document.startViewTransition(() => {
    swap(media);
    target.showModal();
    handOver(media, openedMedia());
  });
}

function hide(): void {
  const target = dialog;
  if (target === null || !target.open) return;

  if (!canAnimate()) {
    target.close();
    return;
  }

  const opened = openedMedia();
  handOver(null, opened);
  const back = source;

  document
    .startViewTransition(() => {
      target.close();
      handOver(opened, back);
    })
    .finished.finally(() => {
      handOver(back, null);
      source = null;
    });
}

export function initLightbox(): void {
  document.addEventListener("click", (event) => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const target = event.target;
    if (!(target instanceof Element)) return;

    /* Only content media, and never an image that is itself a link. */
    const media = target.closest<HTMLImageElement | HTMLVideoElement>(
      ".BlogDetail article img, .BlogDetail article video, .PostItem section img, .PostItem section video",
    );
    if (media === null || media.closest("a") !== null) return;

    event.preventDefault();
    show(media);
  });
}
