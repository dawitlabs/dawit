/*
 * Direction C artwork: lit spheres, shaded per pixel and ordered-dithered to 1 bit
 * through an 8x8 Bayer matrix. The light direction follows the pointer, so the
 * specimen responds. Rendered small and scaled up pixelated: the image is tiny
 * on purpose, which is the engineering reason the aesthetic exists.
 */
(function () {
  const BAYER = [
    0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22,
    3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21,
  ];
  /* Scenes in a unit space: x, y in 0..1, z toward the viewer; albedo 0..1. */
  const SCENES = {
    "vite-8-ships-rolldown": [
      { x: 0.42, y: 0.46, z: 0, r: 0.3, a: 1 },
      { x: 0.3, y: 0.66, z: 0.25, r: 0.15, a: 0.85 },
      { x: 0.84, y: 0.3, z: 0, r: 0.07, a: 0.55 },
    ],
    "typescript-6-not-7": [
      { x: 0.33, y: 0.52, z: 0, r: 0.24, a: 1 },
      { x: 0.72, y: 0.48, z: -0.1, r: 0.2, a: 0.32 },
    ],
    "contrast-as-a-build-gate": [
      { x: 0.5, y: 0.5, z: 0, r: 0.34, a: 1, hard: true },
      { x: 0.78, y: 0.8, z: 0.2, r: 0.08, a: 0.5 },
    ],
  };

  window.specimen = function (canvas, slug, { res = 168 } = {}) {
    const ctx = canvas.getContext("2d");
    canvas.width = res; canvas.height = res;
    const img = ctx.createImageData(res, res);
    let scene = SCENES[slug];
    let light = [-0.55, -0.6, 0.58];

    /* getComputedStyle returns oklch() as authored, so parsing its numbers as rgb
       gives garbage. Painting the colour and reading the pixel resolves it to sRGB. */
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const ink = () => {
      probe.clearRect(0, 0, 1, 1);
      probe.fillStyle = getComputedStyle(canvas).color;
      probe.fillRect(0, 0, 1, 1);
      const [r, g, b] = probe.getImageData(0, 0, 1, 1).data;
      return [r, g, b];
    };

    function draw() {
      const [r, g, b] = ink();
      /* Light ink on a dark ground draws light; dark ink on paper must draw shadow, or the
         sphere comes out as its own negative. */
      const inkIsLight = r + g + b > 382;
      const len = Math.hypot(...light);
      const L = light.map((v) => v / len);
      const d = img.data;
      for (let py = 0; py < res; py++) {
        for (let px = 0; px < res; px++) {
          const x = px / res, y = py / res;
          let best = -Infinity, value = 0, hit = false;
          for (const s of scene) {
            const dx = (x - s.x) / s.r, dy = (y - s.y) / s.r, d2 = dx * dx + dy * dy;
            if (d2 >= 1) continue;
            const nz = Math.sqrt(1 - d2), depth = s.z + nz * s.r;
            if (depth <= best) continue;
            best = depth;
            let lam = dx * L[0] + dy * L[1] + nz * L[2];
            lam = s.hard ? (lam > 0.02 ? 0.55 + lam * 0.45 : 0.04) : Math.max(0, lam);
            const rim = Math.pow(1 - nz, 3) * 0.25;
            value = Math.min(1, lam * s.a + rim * s.a + 0.03);
            hit = true;
          }
          if (best === -Infinity) {
            /* A floor: a faint ellipse of contact shadow under the scene. */
            const fy = (y - 0.86) / 0.07, fx = (x - 0.48) / 0.42;
            value = fx * fx + fy * fy < 1 ? 0.06 : 0;
          }
          const cover = inkIsLight ? value : hit ? 1 - value : value * 4;
          const on = cover > (BAYER[(py & 7) * 8 + (px & 7)] + 0.5) / 64;
          const i = (py * res + px) * 4;
          d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = on ? 255 : 0;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    draw();

    let frame = 0;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const host = canvas.closest("[data-specimen-host]") ?? canvas;
    if (!reduce) {
      host.addEventListener("pointermove", (e) => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const rect = canvas.getBoundingClientRect();
          const nx = (e.clientX - rect.left) / rect.width - 0.5;
          const ny = (e.clientY - rect.top) / rect.height - 0.5;
          light = [nx * 1.6, ny * 1.6, 0.6];
          draw();
          host.dispatchEvent(new CustomEvent("light", { detail: Math.round((Math.atan2(ny, nx) * 180) / Math.PI + 180) }));
        });
      });
    }
    new MutationObserver(draw).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return { redraw: draw, setScene(next) { canvas.dataset.slug = next; scene = SCENES[next]; draw(); } };
  };
  window.SCENES = SCENES;
})();
