/*
 * Direction B artwork: the number each piece turns on, built as a real 3D object.
 * A face plus N layers stepped back in Z inside a preserve-3d stage, so the
 * extrusion has true perspective and can turn. Side shading darkens with depth,
 * which is lighting on an object rather than a decorative gradient.
 */
(function () {
  const SPECS = {
    "vite-8-ships-rolldown": { glyph: "8", ratio: 0.66, label: "The numeral 8, for Vite 8" },
    "typescript-6-not-7": { glyph: "6", ghost: "7", ratio: 1.05, label: "A solid 6 in front of an outlined 7: the repo stays on TypeScript 6 while 7 is latest" },
    "contrast-as-a-build-gate": { glyph: "4.5<small>:1</small>", ratio: 1.62, label: "The ratio 4.5:1, the AA contrast threshold the gate enforces" },
  };
  window.object = function (slug, { depth = 24, rx = 10, ry = -24, tag = "div", href = "" } = {}) {
    const s = SPECS[slug];
    let layers = "";
    for (let i = depth; i >= 1; i--) {
      layers += `<span class="obj__glyph obj__layer" style="--i:${i};--t:${(i / depth).toFixed(3)}" aria-hidden="true">${s.glyph}</span>`;
    }
    const ghost = s.ghost ? `<span class="obj__glyph obj__ghost" style="--depth:${depth}" aria-hidden="true">${s.ghost}</span>` : "";
    const open = tag === "a" ? `<a class="obj" href="${href}" role="img" aria-label="${s.label}"` : `<div class="obj" role="img" aria-label="${s.label}"`;
    const close = tag === "a" ? "</a>" : "</div>";
    return `${open} style="--rx:${rx}deg;--ry:${ry}deg;--ratio:${s.ratio}"><div class="obj__stage">${ghost}${layers}<span class="obj__glyph obj__face" aria-hidden="true">${s.glyph}</span></div><span class="obj__shadow" aria-hidden="true"></span>${close}`;
  };

  /* Pointer tilt: the object turns toward the pointer, and springs home on leave. */
  window.tilt = function (el) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = el.querySelector(".obj__stage");
    let frame = 0;
    el.addEventListener("pointermove", (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.transitionDuration = "260ms";
        stage.style.setProperty("--ry", `${(-24 + x * 34).toFixed(1)}deg`);
        stage.style.setProperty("--rx", `${(10 - y * 18).toFixed(1)}deg`);
      });
    });
    el.addEventListener("pointerleave", () => {
      cancelAnimationFrame(frame);
      stage.style.transitionDuration = "";
      stage.style.removeProperty("--ry");
      stage.style.removeProperty("--rx");
    });
  };
})();
