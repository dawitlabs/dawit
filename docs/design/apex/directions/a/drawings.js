/*
 * Direction A artwork: true isometric drawings, projected from 3D boxes.
 * Visible faces are +x, +y and +z; the three edges meeting at the back-bottom
 * corner are hidden and drawn as construction lines. Leaders end in numbered
 * balloons and each drawing carries a parts list, so on a narrow screen the
 * labels move into the list instead of shrinking to nothing.
 */
(function () {
  const C = Math.cos(Math.PI / 6);
  const S = Math.sin(Math.PI / 6);
  const P = (x, y, z) => [(x - y) * C, (x + y) * S - z];
  const f = (n) => n.toFixed(1);
  const poly = (arr, cls) => `<polygon class="${cls}" points="${arr.map((v) => P(...v).map(f).join(",")).join(" ")}"/>`;
  const seg = (p, q, cls = "") => `<line class="${cls}" x1="${f(p[0])}" y1="${f(p[1])}" x2="${f(q[0])}" y2="${f(q[1])}"/>`;
  const line3 = (a, b, cls) => seg(P(...a), P(...b), cls);

  function box(x, y, z, w, d, h, opt = {}) {
    const k = opt.ghost ? "ghost" : opt.tone ?? "a";
    let g = "";
    if (!opt.ghost) {
      g += line3([x, y, z], [x + w, y, z], "hid") + line3([x, y, z], [x, y + d, z], "hid") + line3([x, y, z], [x, y, z + h], "hid");
    }
    g += poly([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], `f-side ${k}`);
    g += poly([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]], `f-front ${k}`);
    g += poly([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], `f-top ${k}`);
    return `<g class="part">${g}</g>`;
  }

  /* Dot on the part, a dog-leg, a numbered balloon, and the label beside it. */
  function leader(n, at, dx, dy, label, sub) {
    const [x, y] = P(...at);
    const right = dx >= 0;
    const ex = x + dx, ey = y + dy;
    const bx = ex + (right ? 16 : -16);
    const tx = bx + (right ? 14 : -14);
    const anchor = right ? "start" : "end";
    return `<g class="leader"><circle class="dot" cx="${f(x)}" cy="${f(y)}" r="2.2"/>` +
      `<polyline points="${f(x)},${f(y)} ${f(ex)},${f(ey)} ${f(bx + (right ? -8 : 8))},${f(ey)}"/>` +
      `<circle class="balloon" cx="${f(bx)}" cy="${f(ey)}" r="8"/>` +
      `<text class="num" x="${f(bx)}" y="${f(ey + 3.4)}" text-anchor="middle">${n}</text>` +
      `<text class="lbl" x="${f(tx)}" y="${f(ey + 3.8)}" text-anchor="${anchor}">${label}</text>` +
      (sub ? `<text class="lbl sub" x="${f(tx)}" y="${f(ey + 17)}" text-anchor="${anchor}">${sub}</text>` : "") + `</g>`;
  }

  /* A dimension parallel to an isometric axis: the offset is a 3D vector, as a drafter would draw it. */
  function dim(a, b, off, label) {
    const A2 = [a[0] + off[0], a[1] + off[1], a[2] + off[2]];
    const B2 = [b[0] + off[0], b[1] + off[1], b[2] + off[2]];
    const over = off.map((v) => v * 1.18);
    const [pa, pb, qa, qb] = [P(...a), P(...b), P(...A2), P(...B2)];
    const [ea, eb] = [P(a[0] + over[0], a[1] + over[1], a[2] + over[2]), P(b[0] + over[0], b[1] + over[1], b[2] + over[2])];
    const mx = (qa[0] + qb[0]) / 2, my = (qa[1] + qb[1]) / 2;
    const tick = (c) => `<line x1="${f(c[0] - 4)}" y1="${f(c[1] + 4)}" x2="${f(c[0] + 4)}" y2="${f(c[1] - 4)}"/>`;
    const w = label.length * 6.4 + 12;
    return `<g class="dim">${seg(pa, ea, "ext")}${seg(pb, eb, "ext")}${seg(qa, qb)}${tick(qa)}${tick(qb)}` +
      `<rect class="knock" x="${f(mx - w / 2)}" y="${f(my - 8)}" width="${f(w)}" height="15"/>` +
      `<text x="${f(mx)}" y="${f(my + 3.5)}" text-anchor="middle">${label}</text></g>`;
  }

  const DRAWINGS = {
    /* Vite on Rolldown on Oxc. The opt-in rolldown-vite plate is pulled out, and it is older. */
    "vite-8-ships-rolldown": {
      svg: () =>
        box(0, 0, 0, 150, 110, 16, { tone: "c" }) +
        box(0, 0, 16, 150, 110, 16, { tone: "b" }) +
        box(0, 0, 32, 150, 110, 16, { tone: "a" }) +
        box(150, 0, 16, 0.01, 110, 16, { ghost: true }) +
        box(206, -6, 16, 120, 96, 16, { tone: "x" }) +
        leader(1, [100, 40, 48], 64, -78, "vite 8.4.1", "default path") +
        leader(2, [0, 70, 24], -48, -40, "rolldown 1.3.4", "bundled by Vite 8") +
        leader(3, [326, 42, 32], 34, -60, "rolldown-vite 7.3.1", "pins rolldown 1.0.0-beta.53") +
        dim([150, 110, 16], [206, 110, 16], [0, 46, 0], "opt-in path"),
      parts: [["vite 8.4.1", "the default path"], ["rolldown 1.3.4", "bundled by Vite 8"], ["rolldown-vite 7.3.1", "pins rolldown 1.0.0-beta.53, older than the default"]],
    },
    /* A rail with the peer range as a bracket. 6 sits inside it; 7 is the latest and sits outside. */
    "typescript-6-not-7": {
      svg: () =>
        box(0, 0, 0, 300, 40, 10, { tone: "c" }) +
        box(70, 0, 10, 4, 40, 54, { tone: "b" }) +
        box(196, 0, 10, 4, 40, 54, { tone: "b" }) +
        box(104, 4, 10, 62, 32, 44, { tone: "a" }) +
        box(236, 4, 10, 62, 32, 44, { tone: "x" }) +
        leader(1, [135, 20, 54], -36, -70, "typescript 6.0.3", "pinned") +
        leader(2, [267, 20, 54], 36, -64, "typescript 7.0.2", "latest, native rewrite") +
        dim([70, 40, 10], [200, 40, 10], [0, 40, 0], "peer range ^5 || ^6"),
      parts: [["typescript 6.0.3", "pinned, inside every peer range"], ["typescript 7.0.2", "latest, a native rewrite no checker supports yet"]],
    },
    /* Two sheets of the palette on a base: the specified grey clears AA on paper and fails on carbon. */
    "contrast-as-a-build-gate": {
      svg: () =>
        box(0, 0, 0, 260, 120, 8, { tone: "c" }) +
        box(16, 14, 8, 104, 92, 12, { tone: "carbon" }) +
        box(140, 14, 8, 104, 92, 12, { tone: "carbon" }) +
        leader(1, [60, 60, 20], -40, -66, "#737373 on #101010", "4.01:1, fails") +
        leader(2, [200, 60, 20], 40, -74, "#737373 on #171717", "3.78:1, fails") +
        dim([16, 120, 0], [244, 120, 0], [0, 40, 0], "gate: 4.5:1 both ways"),
      parts: [["#737373 on #101010", "4.01:1, below the 4.5:1 AA threshold"], ["#737373 on #171717", "3.78:1, below it by more"]],
    },
  };

  window.drawing = function (slug, { label = "" } = {}) {
    return `<svg class="drawing" viewBox="-260 -200 700 420" role="img" aria-label="${label}">${DRAWINGS[slug].svg()}</svg>`;
  };
  window.parts = function (slug) {
    return `<ol class="parts">${DRAWINGS[slug].parts.map(([l, s], i) => `<li><span class="mono">${i + 1}</span><span><b>${l}</b> ${s}</span></li>`).join("")}</ol>`;
  };
})();
