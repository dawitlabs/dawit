import { site } from "../site";

/**
 * Draws an article's share card in the browser, so that publishing from the
 * studio needs nothing run by hand.
 *
 * It is the twin of `article_card` in tooling/og/card.py, which redraws every
 * card at once when the design changes: same fonts, colours and positions.
 * A change to one belongs in both.
 */
const WIDTH = 1200;
const HEIGHT = 630;
const PAD = 88;
const TITLE_LINES = 3;

const CANVAS = "#F8F5F0";
const INK = "#211A16";
const MUTED = "#706259";
const LINE = "#E5DDD4";
const ACCENT = "#C2410C";

let assets: Promise<HTMLImageElement> | null = null;

async function loadAssets(): Promise<HTMLImageElement> {
  const fonts = [
    new FontFace("Card Sans", "url(/fonts/Geist-Variable.subset.woff2)", { weight: "100 900" }),
    new FontFace("Card Mono", "url(/fonts/GeistMono-Regular.subset.woff2)"),
  ];
  const mascot = new Image();
  mascot.src = "/marks/mascot-288.webp";
  await Promise.all([...fonts.map((font) => font.load()), mascot.decode()]);
  for (const font of fonts) document.fonts.add(font);
  return mascot;
}

type Pen = CanvasRenderingContext2D;

/** Letter by letter, since the tracking is part of the design. `y` is the top of the line. */
function write(pen: Pen, text: string, at: { x: number; y: number; track?: number }): void {
  const baseline = at.y + pen.measureText(text).fontBoundingBoxAscent;
  let { x } = at;
  for (const character of text) {
    pen.fillText(character, x, baseline);
    x += pen.measureText(character).width + (at.track ?? 0);
  }
}

function wrap(pen: Pen, text: string, limit: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && pen.measureText(candidate).width > limit) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= TITLE_LINES) return lines;
  const kept = lines.slice(0, TITLE_LINES);
  kept[TITLE_LINES - 1] = `${kept[TITLE_LINES - 1]?.replace(/[ ,.]+$/, "")}…`;
  return kept;
}

/** The card as a `data:` address, to show and to send. */
export async function drawShareCard(article: { title: string; category: string }): Promise<string> {
  assets ??= loadAssets();
  const mascot = await assets.catch((error: unknown) => {
    assets = null;
    throw error;
  });

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("This browser cannot draw the share image.");

  pen.fillStyle = CANVAS;
  pen.fillRect(0, 0, WIDTH, HEIGHT);
  pen.drawImage(mascot, WIDTH - PAD - 128, 56, 128, 128);

  pen.font = '24px "Card Mono"';
  pen.fillStyle = ACCENT;
  write(pen, article.category.toUpperCase(), { x: PAD, y: PAD + 4, track: 0.08 * 24 });

  pen.font = '700 62px "Card Sans"';
  pen.fillStyle = INK;
  wrap(pen, article.title, WIDTH - 2 * PAD).forEach((line, index) => {
    write(pen, line, { x: PAD, y: 196 + index * 80, track: -0.022 * 62 });
  });

  pen.fillStyle = LINE;
  pen.fillRect(PAD, HEIGHT - 132, WIDTH - 2 * PAD, 1);
  pen.font = '24px "Card Mono"';
  pen.fillStyle = MUTED;
  write(pen, site.wordmark, { x: PAD, y: HEIGHT - 102 });
  pen.fillStyle = ACCENT;
  write(pen, site.name, {
    x: WIDTH - PAD - pen.measureText(site.name).width,
    y: HEIGHT - 102,
  });

  return canvas.toDataURL("image/png");
}
