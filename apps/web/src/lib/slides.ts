/**
 * What a carousel in the page and the same carousel in full screen share: a
 * scroller that snaps, two buttons and a count. Swiping is the browser's own
 * scrolling; this only moves it and reads where it stopped.
 */
export type Slides = { go: (index: number, instantly?: boolean) => void; current: () => number };

/** The carousels in the page, so that closing full screen can leave one on the same slide. */
export const carousels = new WeakMap<Element, Slides>();

export const wrapIndex = (index: number, count: number): number =>
  ((index % count) + count) % count;

/** The slide whose middle is closest to the scroller's. */
export function nearest(middle: number, middles: readonly number[]): number {
  return middles.reduce(
    (best, at, index) =>
      Math.abs(at - middle) < Math.abs((middles[best] ?? Infinity) - middle) ? index : best,
    0,
  );
}

const middleOf = (element: Element): number => {
  const box = element.getBoundingClientRect();
  return box.left + box.width / 2;
};

export function button(label: string, icon: string, onPress: () => void): HTMLButtonElement {
  const created = document.createElement("button");
  created.type = "button";
  created.innerHTML = icon;
  created.setAttribute("aria-label", label);
  created.addEventListener("click", onPress);
  return created;
}

export function wireSlides(
  track: HTMLElement,
  slides: readonly Element[],
  status: HTMLElement,
): Slides {
  let index = 0;
  const show = (): void => {
    status.textContent = `${index + 1} of ${slides.length}`;
  };

  let settling: ReturnType<typeof setTimeout> | undefined;
  track.addEventListener(
    "scroll",
    () => {
      /* Read once it stops: on the way past, every slide is briefly the nearest. */
      clearTimeout(settling);
      settling = setTimeout(() => {
        index = nearest(middleOf(track), slides.map(middleOf));
        show();
      }, 120);
    },
    { passive: true },
  );

  show();
  return {
    current: () => index,
    go: (to, instantly = false) => {
      index = wrapIndex(to, slides.length);
      const slide = slides[index];
      if (!slide) return;
      /* Not `scrollBy`: that counts as a swipe, which stops at every slide on the way. */
      track.scrollTo({
        left: track.scrollLeft + middleOf(slide) - middleOf(track),
        behavior: instantly ? "instant" : "auto",
      });
      show();
    },
  };
}
