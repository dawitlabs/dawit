import { ScrollTrigger } from "gsap/ScrollTrigger";
import { animate as popmotionAnimate } from "popmotion";
import { gsap } from "gsap";
import Lenis from "lenis";

import { CODROPS_TRANSITIONS } from "../data/motion-catalog";

/**
 * Drives every live demo on /motion/.
 *
 * Each library is wired the way its own documentation wires it, not through a
 * shared wrapper. The point of the page is to judge the libraries, and a
 * wrapper would put my API between them and the reader.
 */

const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Reruns a CSS animation by taking its classes off and forcing a reflow.
 *
 * Split on whitespace, because `classList` takes one token per argument and
 * throws on a string containing a space: animate.css needs two classes to run
 * anything, so the obvious single-string call fails on every play.
 */
function replay(element: HTMLElement, classNames: string, previous: string | null): void {
  const next = classNames.split(/\s+/).filter(Boolean);
  if (previous) element.classList.remove(...previous.split(/\s+/).filter(Boolean));
  element.classList.remove(...next);
  void element.offsetWidth;
  element.classList.add(...next);
}

function wireCssLibrary(root: HTMLElement): void {
  const target = root.querySelector<HTMLElement>("[data-target]");
  const select = root.querySelector<HTMLSelectElement>("select");
  const button = root.querySelector<HTMLButtonElement>("[data-play]");
  const base = root.dataset.prefix ?? "";
  if (!target || !select || !button) return;

  let previous: string | null = null;
  const play = (): void => {
    const next = `${base}${select.value}`;
    replay(target, next, previous);
    previous = next;
  };

  button.addEventListener("click", play);
  select.addEventListener("change", play);
}

function wireAnimXyz(root: HTMLElement): void {
  const stage = root.querySelector<HTMLElement>("[data-xyz-stage]");
  const select = root.querySelector<HTMLSelectElement>("select");
  const button = root.querySelector<HTMLButtonElement>("[data-play]");
  if (!stage || !select || !button) return;

  const play = (): void => {
    stage.setAttribute("xyz", select.value);
    /*
     * AnimXYZ runs its "appear" animation once, on the element entering the
     * document. Replaying therefore means replacing the nodes, not restarting
     * a class, which is the one real cost of its approach.
     */
    const markup = stage.innerHTML;
    stage.innerHTML = "";
    void stage.offsetWidth;
    stage.innerHTML = markup;
  };

  button.addEventListener("click", play);
  select.addEventListener("change", play);
}

function wireGsap(): void {
  if (prefersReducedMotion()) return;
  gsap.registerPlugin(ScrollTrigger);
  /* Triggers listen to the window's scroll, which outlives this page under the router. */
  document.addEventListener(
    "astro:before-swap",
    () => {
      for (const trigger of ScrollTrigger.getAll()) trigger.kill();
    },
    { once: true },
  );

  gsap.from("[data-gsap-stagger] > *", {
    y: 28,
    opacity: 0,
    duration: 0.6,
    stagger: 0.09,
    ease: "power2.out",
    scrollTrigger: { trigger: "[data-gsap-stagger]", start: "top 85%" },
  });

  const scrub = document.querySelector<HTMLElement>("[data-gsap-scrub]");
  if (scrub) {
    gsap.to(scrub, {
      scaleX: 1,
      ease: "none",
      scrollTrigger: {
        trigger: scrub.parentElement,
        start: "top 90%",
        end: "bottom 40%",
        scrub: 0.4,
      },
    });
  }

  const timeline = document.querySelector<HTMLElement>("[data-gsap-timeline]");
  const replayButton = document.querySelector<HTMLButtonElement>("[data-gsap-replay]");
  if (timeline && replayButton) {
    const squares = timeline.querySelectorAll("span");
    const build = (): gsap.core.Timeline =>
      gsap
        .timeline()
        .from(squares, {
          scale: 0,
          rotate: -90,
          duration: 0.45,
          stagger: 0.07,
          ease: "back.out(2)",
        })
        .to(squares, { rotate: 90, duration: 0.4, stagger: 0.04, ease: "power1.inOut" })
        .to(squares, { rotate: 0, duration: 0.3, stagger: 0.04 });

    let current = build();
    replayButton.addEventListener("click", () => {
      current.kill();
      gsap.set(squares, { clearProps: "all" });
      current = build();
    });
  }
}

function wirePopmotion(): void {
  const card = document.querySelector<HTMLElement>("[data-popmotion-card]");
  const counter = document.querySelector<HTMLElement>("[data-popmotion-counter]");
  const button = document.querySelector<HTMLButtonElement>("[data-popmotion-play]");

  if (card) {
    /*
     * A real spring rather than a cubic-bezier: the release is driven by
     * stiffness and damping, so an interrupted press carries its velocity into
     * the return instead of restarting from zero.
     */
    const press = (): void => {
      popmotionAnimate({
        from: 1,
        to: 0.94,
        duration: 120,
        onUpdate: (value: number) => {
          card.style.transform = `scale(${value})`;
        },
      });
    };
    const release = (): void => {
      popmotionAnimate({
        from: 0.94,
        to: 1,
        type: "spring",
        stiffness: 420,
        damping: 14,
        onUpdate: (value: number) => {
          card.style.transform = `scale(${value})`;
        },
      });
    };
    card.addEventListener("pointerdown", press);
    card.addEventListener("pointerup", release);
    card.addEventListener("pointerleave", release);
  }

  if (counter && button) {
    button.addEventListener("click", () => {
      popmotionAnimate({
        from: 0,
        to: 2847,
        duration: 1400,
        onUpdate: (value: number) => {
          counter.textContent = Math.round(value).toLocaleString("en-GB");
        },
      });
    });
  }

  const orbit = document.querySelector<HTMLElement>("[data-popmotion-spring]");
  const nudge = document.querySelector<HTMLButtonElement>("[data-popmotion-nudge]");
  if (orbit && nudge) {
    /*
     * Underdamped on purpose, so the overshoot is visible rather than implied.
     * The package's exported `spring` is a generator that yields positions for
     * a given time; `animate` is what drives one, which is the change people
     * trip over moving from Popmotion 8 to 11.
     */
    let at = 0;
    nudge.addEventListener("click", () => {
      const to = at === 0 ? 220 : 0;
      popmotionAnimate({
        from: at,
        to,
        type: "spring",
        stiffness: 180,
        damping: 12,
        onUpdate: (value: number) => {
          at = value;
          orbit.style.transform = `translateX(${value}px)`;
        },
      });
    });
  }
}

function wireLenis(): void {
  const toggle = document.querySelector<HTMLButtonElement>("[data-lenis-toggle]");
  const state = document.querySelector<HTMLElement>("[data-lenis-state]");
  if (!toggle || !state) return;

  let lenis: Lenis | null = null;
  let frame = 0;

  const start = (): void => {
    lenis = new Lenis({ autoRaf: false, duration: 1.1 });
    const raf = (time: number): void => {
      lenis?.raf(time);
      frame = requestAnimationFrame(raf);
    };
    frame = requestAnimationFrame(raf);
    state.textContent = "on";
    toggle.setAttribute("aria-pressed", "true");
  };

  const stop = (): void => {
    cancelAnimationFrame(frame);
    lenis?.destroy();
    lenis = null;
    state.textContent = "off";
    toggle.setAttribute("aria-pressed", "false");
  };

  toggle.addEventListener("click", () => (lenis ? stop() : start()));
  if (!prefersReducedMotion()) start();
  /* Lenis drives the window's scroll, which the next page would inherit. */
  document.addEventListener("astro:before-swap", stop, { once: true });
}

function wireTransitions(): void {
  const stage = document.querySelector<HTMLElement>("[data-pt-stage]");
  const select = document.querySelector<HTMLSelectElement>("[data-pt-select]");
  const button = document.querySelector<HTMLButtonElement>("[data-pt-play]");
  if (!stage || !select || !button) return;

  const pages = [...stage.querySelectorAll<HTMLElement>(".pt-page")];
  if (pages.length < 2) return;

  let current = 0;
  let running = false;

  button.addEventListener("click", () => {
    if (running) return;
    const effect = CODROPS_TRANSITIONS.find((t) => String(t.id) === select.value);
    if (!effect) return;

    running = true;
    const outgoing = pages[current];
    const incoming = pages[(current + 1) % pages.length];
    if (!outgoing || !incoming) return;

    const outClasses = effect.out.split(" ");
    const inClasses = effect.in.split(" ");
    incoming.classList.add("pt-page-current", ...inClasses);
    outgoing.classList.add(...outClasses);

    let ended = 0;
    const settle = (): void => {
      ended += 1;
      if (ended < 2) return;
      outgoing.classList.remove("pt-page-current", ...outClasses);
      incoming.classList.remove(...inClasses);
      current = (current + 1) % pages.length;
      running = false;
    };

    for (const page of [outgoing, incoming]) {
      page.addEventListener("animationend", settle, { once: true });
    }
    /* Not every pair animates both halves, so neither does the cleanup wait
       forever for a second event that is never coming. */
    window.setTimeout(() => {
      if (running) {
        ended = 1;
        settle();
      }
    }, 1200);
  });
}

export function initMotionLab(): void {
  for (const root of document.querySelectorAll<HTMLElement>("[data-css-library]")) {
    wireCssLibrary(root);
  }
  for (const root of document.querySelectorAll<HTMLElement>("[data-animxyz]")) {
    wireAnimXyz(root);
  }
  wireGsap();
  wirePopmotion();
  wireLenis();
  wireTransitions();
}
