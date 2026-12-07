// Derives the B refined palette in hex from OKLCH targets, with every contrast floor checked.
// Run: node tooling/apex/derive-palette.mjs
const toLin = ([L, C, h]) => {
  const a = C * Math.cos((h * Math.PI) / 180),
    b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3,
    m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3,
    s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};
const inGamut = (c) => toLin(c).every((v) => v >= -1e-4 && v <= 1 + 1e-4);
const gam = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const hex = (c) =>
  "#" +
  toLin(c)
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, gam(Math.min(1, Math.max(0, v))))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")
    .toUpperCase();
// Luminance from the 8-bit hex, exactly as the test's contrastRatio computes it.
const lumHex = (h) => {
  const v = [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
};
const ratio = (a, b) => {
  const [x, y] = [lumHex(a), lumHex(b)].toSorted((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const grey = (h) => {
  const Y = lumHex(h);
  const c = Y <= 0.0031308 ? 12.92 * Y : 1.055 * Y ** (1 / 2.4) - 0.055;
  const v = Math.round(c * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return "#" + v + v + v;
};

const HUE = 70; // warm: uncoated stock and warm-black ink
const chromaFor = (L) => Math.min(0.012, 0.004 + 0.02 * Math.min(L, 1 - L)); // falls toward zero at both ends
const steps = {
  0: 0.99,
  25: 0.972,
  50: 0.948,
  100: 0.905,
  400: 0.8,
  450: 0.62,
  500: 0.5,
  600: 0.37,
  800: 0.27,
  850: 0.22,
  875: 0.205,
  900: 0.19,
  950: 0.155,
};
const neutral = {},
  tone = {};
for (const [k, L] of Object.entries(steps)) {
  neutral[k] = hex([L, chromaFor(L), HUE]);
  tone[k] = grey(neutral[k]);
}
console.log("neutral", JSON.stringify(neutral));
console.log("neutralTone", JSON.stringify(tone));

const L = { canvas: neutral[25], surface: neutral[0], plate: neutral[50] };
const D = { canvas: neutral[950], surface: neutral[900], plate: neutral[850] };
// Walk lightness at capped chroma until a colour clears `floor` on every listed ground.
function derive(h, C, grounds, floor, dark) {
  for (let i = 0; i <= 1000; i++) {
    const Lx = dark ? 0.3 + i * 0.0007 : 0.9 - i * 0.0007;
    let c = C;
    while (c > 0 && !inGamut([Lx, c, h])) c -= 0.002;
    const hx = hex([Lx, c, h]);
    if (grounds.every((g) => ratio(hx, g) >= floor))
      return {
        hex: hx,
        L: +Lx.toFixed(3),
        C: +c.toFixed(3),
        min: Math.min(...grounds.map((g) => ratio(hx, g))).toFixed(2),
      };
  }
  return null;
}
const hues = {
  blue: [266, 0.2],
  cyan: [215, 0.1],
  green: [155, 0.1],
  amber: [75, 0.11],
  orange: [45, 0.12],
};
const accent = {},
  graphic = {};
for (const [name, [h, C]] of Object.entries(hues)) {
  const cap = name === "blue" ? C : C;
  const lt = derive(h, cap, [L.canvas, L.surface, L.plate], 4.6, false);
  const dk = derive(h, name === "blue" ? 0.13 : cap, [D.canvas, D.surface, D.plate], 4.6, true);
  accent[name + "Light"] = lt.hex;
  accent[name + "Dark"] = dk.hex;
  const gl = derive(h, cap, [L.canvas, L.surface], 3.1, false),
    gd = derive(h, cap, [D.canvas, D.surface], 3.1, true);
  graphic[name + "Light"] = gl.hex;
  graphic[name + "Dark"] = gd.hex;
  console.log(
    `${name.padEnd(6)} text light ${lt.hex} (min ${lt.min}) dark ${dk.hex} (min ${dk.min}) | graphic ${gl.hex} / ${gd.hex}`,
  );
}
// The UI accent is riso ultramarine at full chroma in light; derived above at the same hue.
const objects = {
  light: { face: neutral[900], near: hex([0.52, 0.008, HUE]), far: hex([0.84, 0.008, HUE]) },
  dark: { face: neutral[25], near: hex([0.5, 0.008, HUE]), far: hex([0.24, 0.006, HUE]) },
};
console.log("objects", JSON.stringify(objects));
const chk = (label, a, b, floor) =>
  console.log(
    `${ratio(a, b) >= floor ? "ok  " : "FAIL"} ${label.padEnd(36)} ${ratio(a, b).toFixed(2)}:1 (needs ${floor})`,
  );
console.log("--- role checks ---");
chk("light fg-primary 900 on canvas", neutral[900], L.canvas, 4.5);
chk("light fg-secondary 600 on canvas", neutral[600], L.canvas, 4.5);
chk("light fg-muted 500 on canvas", neutral[500], L.canvas, 4.5);
chk("light fg-muted 500 on plate 50", neutral[500], L.plate, 4.5);
chk("light border-strong 450 on canvas", neutral[450], L.canvas, 3);
chk("light border-strong 450 on surface", neutral[450], L.surface, 3);
chk("dark fg-primary 25 on canvas", neutral[25], D.canvas, 4.5);
chk("dark fg-secondary 400 on surface", neutral[400], D.surface, 4.5);
chk("dark fg-muted 450 on canvas", neutral[450], D.canvas, 4.5);
chk("dark fg-muted 450 on surface", neutral[450], D.surface, 4.5);
chk("dark fg-muted 450 on plate 850", neutral[450], D.plate, 4.5);
chk("dark border-strong 500 on canvas", neutral[500], D.canvas, 3);
chk("dark border-strong 500 on surface", neutral[500], D.surface, 3);
chk("light accent blue on canvas", accent.blueLight, L.canvas, 4.5);
chk("dark accent blue on canvas", accent.blueDark, D.canvas, 4.5);
chk("light object far vs canvas (decor)", objects.light.far, L.canvas, 1);
