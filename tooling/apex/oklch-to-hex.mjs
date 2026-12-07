// oklch -> sRGB hex, using Björn Ottosson's OKLab matrices (https://bottosson.github.io/posts/oklab/).
// Usage: node tooling/apex/oklch-to-hex.mjs "0.45 0.2 266" "0.972 0.009 80" ...
// Prints the hex and flags any colour that had to be clamped into the sRGB gamut.
const toLinear = ([L, C, h]) => {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
};
const gamma = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
for (const arg of process.argv.slice(2)) {
  const lin = toLinear(arg.trim().split(/\s+/).map(Number));
  const clamped = lin.some((v) => v < -1e-4 || v > 1 + 1e-4);
  const hex = lin
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, gamma(Math.min(1, Math.max(0, v))))) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");
  const Y = lin
    .map((v) => Math.min(1, Math.max(0, v)))
    .reduce((acc, v, i) => acc + v * [0.2126, 0.7152, 0.0722][i], 0);
  console.log(
    `oklch(${arg}) -> #${hex.toUpperCase()}  Y=${Y.toFixed(4)}${clamped ? "  CLAMPED (outside sRGB)" : ""}`,
  );
}
