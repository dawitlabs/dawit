/**
 * The mascot's eyes follow the pointer, and it falls asleep after a minute
 * with no input. Once per visit: everything listens on the window, and the
 * marks are found through a live collection, so client-side navigations need
 * nothing re-run.
 */

const IDLE_MS = 60_000;
/* How far the eyes may travel, in the mascot's 627-unit view box. */
const REACH_X = 13;
const REACH_Y = 8;

export function lookOffset(dx: number, dy: number, markSize: number): [number, number] {
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return [0, 0];
  /* Full reach once the pointer is three mark-widths away, so it eases in near the face. */
  const pull = Math.min(1, distance / (markSize * 3));
  return [(dx / distance) * REACH_X * pull, (dy / distance) * REACH_Y * pull];
}

export function initMascot(): void {
  const marks = document.getElementsByClassName("SiteMark");
  const root = document.documentElement;
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");

  let lastInput = performance.now();
  const wake = (): void => {
    lastInput = performance.now();
    root.removeAttribute("data-mascot-asleep");
  };
  for (const type of ["pointerdown", "pointermove", "keydown", "wheel", "scroll", "touchstart"]) {
    addEventListener(type, wake, { passive: true, capture: true });
  }
  setInterval(() => {
    if (!document.hidden && performance.now() - lastInput > IDLE_MS) {
      root.setAttribute("data-mascot-asleep", "");
    }
  }, 5_000);

  let pointer: { x: number; y: number } | null = null;
  let frame = 0;

  const look = (): void => {
    frame = 0;
    for (const mark of marks) {
      if (!(mark instanceof SVGElement)) continue;
      if (!pointer) {
        mark.style.removeProperty("--mascot-look-x");
        mark.style.removeProperty("--mascot-look-y");
        continue;
      }
      const box = mark.getBoundingClientRect();
      if (box.width === 0) continue;
      const [x, y] = lookOffset(
        pointer.x - (box.left + box.width / 2),
        pointer.y - (box.top + box.height / 2),
        box.width,
      );
      mark.style.setProperty("--mascot-look-x", `${x.toFixed(1)}px`);
      mark.style.setProperty("--mascot-look-y", `${y.toFixed(1)}px`);
    }
  };
  const schedule = (): void => {
    if (!frame) frame = requestAnimationFrame(look);
  };

  addEventListener(
    "pointermove",
    (event) => {
      if (!motion.matches || event.pointerType !== "mouse") return;
      pointer = { x: event.clientX, y: event.clientY };
      schedule();
    },
    { passive: true },
  );
  root.addEventListener("pointerleave", () => {
    pointer = null;
    schedule();
  });
}
