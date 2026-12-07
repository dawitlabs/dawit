/**
 * The cover object turns toward the pointer and settles back on a spring when
 * it leaves. An enhancement only: the object is complete without it, and it is
 * skipped entirely for touch, coarse pointers and reduced motion.
 */
function bind(frame: HTMLElement, fine: MediaQueryList, still: MediaQueryList): void {
  const stage = frame.querySelector<HTMLElement>(".cover__stage");
  if (!stage) return;
  let pending = 0;

  frame.addEventListener("pointermove", (event) => {
    if (!fine.matches || still.matches) return;
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const box = frame.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      stage.dataset["following"] = "";
      stage.style.setProperty("--cover-ry", `${(-24 + x * 24).toFixed(1)}deg`);
      stage.style.setProperty("--cover-rx", `${(10 - y * 12).toFixed(1)}deg`);
    });
  });

  frame.addEventListener("pointerleave", () => {
    cancelAnimationFrame(pending);
    delete stage.dataset["following"];
    stage.style.removeProperty("--cover-ry");
    stage.style.removeProperty("--cover-rx");
  });
}

export function initCoverTilt(): void {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  for (const frame of document.querySelectorAll<HTMLElement>("[data-cover-tilt]")) {
    bind(frame, fine, still);
  }
}
