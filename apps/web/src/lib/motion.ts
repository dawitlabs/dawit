import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

/**
 * The motion the product ships, as opposed to the lab at `/motion` which
 * exists to show what each library can do.
 *
 * Everything here is opt-in from markup: an element carries `data-reveal` and
 * its children arrive staggered. Nothing animates implicitly, so adding a
 * section to a page does not silently acquire behaviour.
 */

const REVEAL_DISTANCE = 28;

/**
 * Read once per call rather than cached. A reader can change the setting
 * without reloading, and the only cost is a media-query lookup.
 */
const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function startSmoothScroll(): Lenis {
  const lenis = new Lenis({ duration: 1.05, autoRaf: false });

  /*
   * Lenis drives scroll from rAF, so ScrollTrigger has to be told when the
   * position changed; without this the reveals fire against a stale scroll
   * position and trigger late, or not at all.
   */
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

function revealOnScroll(): void {
  for (const group of document.querySelectorAll<HTMLElement>("[data-reveal]")) {
    const targets = group.children.length > 0 ? [...group.children] : [group];

    gsap.from(targets, {
      y: REVEAL_DISTANCE,
      opacity: 0,
      duration: 0.55,
      stagger: 0.07,
      ease: "power2.out",
      /*
       * Clears the inline styles GSAP writes once the tween is done, so a
       * revealed element is indistinguishable from one that never animated
       * and nothing inherits a stale transform.
       */
      clearProps: "transform,opacity",
      scrollTrigger: { trigger: group, start: "top 88%", once: true },
    });
  }
}

/** Wires the product's motion. Safe to call on a page that has none. */
export function initMotion(): void {
  if (prefersReducedMotion()) return;

  gsap.registerPlugin(ScrollTrigger);
  startSmoothScroll();
  revealOnScroll();
}
