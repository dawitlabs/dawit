/*
 * B refined artwork: the number each piece turns on, as a monochrome ink object.
 * The face is ink and the extrusion is tone, so the object has depth without a
 * second colour. Drafted callouts carry the article's own values; only the value
 * the piece turns on takes the accent. Every value below is quoted from the article.
 */
(function () {
  const SPECS = {
    "vite-8-ships-rolldown": {
      glyph: "8", ratio: 0.66, label: "The numeral 8 for Vite 8, with callouts for the two Rolldown versions",
      callouts: [
        { n: 1, at: [0.56, 0.22], to: [0.84, 0.12], text: "vite 8.4.1", sub: "bundles rolldown 1.3.4" },
        { n: 2, at: [0.62, 0.72], to: [0.86, 0.86], text: "rolldown-vite 7.3.1", sub: "pins rolldown 1.0.0-beta.53", hot: true },
      ],
    },
    "typescript-6-not-7": {
      glyph: "6", ghost: "7", ratio: 1.05, label: "A solid 6 in front of an outlined 7: TypeScript 6 pinned while 7 is latest",
      callouts: [
        { n: 1, at: [0.36, 0.3], to: [0.06, 0.1], text: "typescript 6.0.3", sub: "pinned", left: true },
        { n: 2, at: [0.72, 0.32], to: [0.95, 0.1], text: "typescript 7.0.2", sub: "latest, outside ^5 || ^6", hot: true },
      ],
    },
    "contrast-as-a-build-gate": {
      glyph: "4.5<small>:1</small>", ratio: 1.62, label: "The ratio 4.5:1, the AA threshold, with the two measured failures",
      callouts: [
        { n: 1, at: [0.26, 0.28], to: [0.06, 0.07], text: "#737373 on #101010", sub: "4.01:1, fails", hot: true, left: true },
        { n: 2, at: [0.58, 0.7], to: [0.93, 0.9], text: "#737373 on #171717", sub: "3.78:1, fails", hot: true },
      ],
    },
  };

  window.object = function (slug, { depth = 24, rx = 10, ry = -24, callouts = true } = {}) {
    const s = SPECS[slug];
    let layers = "";
    for (let i = depth; i >= 1; i--) {
      layers += `<span class="obj__glyph obj__layer" style="--i:${i};--t:${(i / depth).toFixed(3)}" aria-hidden="true">${s.glyph}</span>`;
    }
    const ghost = s.ghost ? `<span class="obj__glyph obj__ghost" style="--depth:${depth}" aria-hidden="true">${s.ghost}</span>` : "";
    const legend = callouts
      ? `<ol class="legend">${s.callouts.map((c) => `<li><span class="legend__n">${c.n}</span><span><b>${c.text}</b> <span class="${c.hot ? "hot" : ""}">${c.sub}</span></span></li>`).join("")}</ol>`
      : "";
    return `<figure class="obj-figure"><div class="obj" role="img" aria-label="${s.label}" data-slug="${slug}" data-callouts="${callouts}" style="--rx:${rx}deg;--ry:${ry}deg;--ratio:${s.ratio}">` +
      `<div class="obj__stage">${ghost}${layers}<span class="obj__glyph obj__face" aria-hidden="true">${s.glyph}</span></div>` +
      `<span class="obj__ground" aria-hidden="true"></span><svg class="obj__callouts" aria-hidden="true"></svg></div>${legend}</figure>`;
  };

  function layout(el) {
    const svg = el.querySelector(".obj__callouts");
    if (el.dataset.callouts !== "true") { svg.innerHTML = ""; return; }
    const { width: w, height: h } = el.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    svg.innerHTML = SPECS[el.dataset.slug].callouts.map((c) => {
      const ax = c.at[0] * w, ay = c.at[1] * h, tx = c.to[0] * w, ty = c.to[1] * h;
      const dir = c.left ? -1 : 1;
      const lx = tx + dir * 14;
      return `<g class="co${c.hot ? " hot" : ""}">` +
        `<polyline points="${ax},${ay} ${tx - dir * 22},${ty} ${tx - dir * 9},${ty}"/>` +
        `<circle class="dot" cx="${ax}" cy="${ay}" r="2.6"/>` +
        `<circle class="balloon" cx="${tx}" cy="${ty}" r="9"/><text class="num" x="${tx}" y="${ty + 3.6}" text-anchor="middle">${c.n}</text>` +
        `<text class="lbl" x="${lx}" y="${ty - 1}" text-anchor="${c.left ? "end" : "start"}">${c.text}</text>` +
        `<text class="lbl sub" x="${lx}" y="${ty + 14}" text-anchor="${c.left ? "end" : "start"}">${c.sub}</text></g>`;
    }).join("");
  }
  window.layoutObjects = function (root = document) {
    const ro = new ResizeObserver((entries) => entries.forEach((e) => layout(e.target)));
    root.querySelectorAll(".obj").forEach((el) => { layout(el); ro.observe(el); });
  };

  window.tilt = function (el) {
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const stage = el.querySelector(".obj__stage");
    let frame = 0;
    el.addEventListener("pointermove", (e) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        stage.style.transitionDuration = "260ms";
        stage.style.setProperty("--ry", `${(-24 + x * 24).toFixed(1)}deg`);
        stage.style.setProperty("--rx", `${(10 - y * 12).toFixed(1)}deg`);
      });
    });
    el.addEventListener("pointerleave", () => { cancelAnimationFrame(frame); stage.style.transitionDuration = ""; stage.style.removeProperty("--ry"); stage.style.removeProperty("--rx"); });
  };
})();
