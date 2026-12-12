import iconNext from "~icons/lucide/chevron-right?raw";
import iconPrevious from "~icons/lucide/chevron-left?raw";
import iconFull from "~icons/lucide/maximize?raw";

import { openMedia, slidesIn } from "./lightbox";
import { button, carousels, wireSlides } from "./slides";

/**
 * Gives each carousel its row of controls.
 *
 * Added here rather than written into the post, because a post holds only its
 * images: without this script it is still a row that scrolls.
 */
export function enhanceCarousels(): void {
  for (const track of document.querySelectorAll<HTMLElement>(
    ".MediaScroller:not([data-carousel])",
  )) {
    const slides = slidesIn(track);
    if (slides.length === 0) continue;
    track.dataset["carousel"] = "";

    const controls = document.createElement("div");
    controls.className = "CarouselControls";
    const status = document.createElement("p");
    status.setAttribute("role", "status");

    const carousel = wireSlides(track, slides, status);
    carousels.set(track, carousel);
    const full = button("Open full screen", iconFull, () => {
      const slide = slides[carousel.current()];
      if (slide) openMedia(slide);
    });

    if (slides.length > 1) {
      /* Focusable, so the arrow keys scroll it. */
      track.tabIndex = 0;
      track.setAttribute("role", "group");
      track.setAttribute("aria-label", `Carousel, ${slides.length} images`);
      controls.append(
        status,
        button("Previous image", iconPrevious, () => carousel.go(carousel.current() - 1)),
        button("Next image", iconNext, () => carousel.go(carousel.current() + 1)),
      );
    }
    controls.append(full);
    track.after(controls);
  }
}
