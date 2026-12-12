"""
Renders the social preview cards under apps/web/public/.

    python3 -I tooling/og/card.py

One card per published article at `og/<slug>.png`, plus `og.png` for every
other page. Google's article guidance asks for an image that represents the
article rather than a logo or a house card, and a share of three different
articles that returns the same picture three times tells a reader nothing about
which one they are about to open.

Every colour here is the literal value of the design token named beside it, and
the type is the same Geist file the site serves, loaded at the weights the site
uses. Nothing is invented: if a token changes, change it here and re-run, which
is why this is a script in the repository rather than an image someone drew
once. `src/pages/writing/[...slug].astro` fails the build when a card is
missing, so a new article cannot ship without one.

It also writes `src/data/share-cards.json`, a fingerprint of each card that the
site puts in the image's address. Chat apps keep an image by its address, so a
redrawn card at the old address goes on showing the old picture.

1200x630 is the size Slack, iMessage, LinkedIn and X all crop from.
"""

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
FONT = ROOT / "apps/web/public/fonts/Geist-Variable.subset.woff2"
MONO = ROOT / "apps/web/public/fonts/GeistMono-Regular.subset.woff2"
MASCOT = ROOT / "apps/web/public/marks/mascot-288.webp"
ARTICLES = ROOT / "apps/web/src/content/articles"
PUBLIC = ROOT / "apps/web/public"
VERSIONS = ROOT / "apps/web/src/data/share-cards.json"

WIDTH, HEIGHT = 1200, 630
PAD = 88

CANVAS = "#F8F5F0"  # --paper
FG_PRIMARY = "#211A16"  # --paper-ink
FG_SECONDARY = "#706259"  # --paper-ink-2
BORDER = "#E5DDD4"  # --paper-line
ACCENT = "#C2410C"  # --paper-ember

# site.wordmark, site.description and site.name, verbatim from apps/web/src/site.ts.
WORDMARK = "Dawit Worku"
DESCRIPTION = "Engineering notes on systems, performance, architecture and the tools in between."
DOMAIN = "dawit.dev"
GITHUB = "github.com/dawitlabs"


def face(size: int, weight: float) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(FONT), size)
    font.set_variation_by_axes([weight])
    return font


def mono(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(MONO), size)


def mascot(card: Image.Image, size: int, xy: tuple[int, int]) -> None:
    ghost = Image.open(MASCOT).convert("RGBA")
    if size != ghost.width:
        ghost = ghost.resize((size, size), Image.Resampling.LANCZOS)
    card.paste(ghost, xy, ghost)


def tracked(
    draw: ImageDraw.ImageDraw,
    xy: tuple[int, int],
    text: str,
    font: ImageFont.FreeTypeFont,
    fill: str,
    track: float,
) -> None:
    """Draws text with letter-spacing, which Pillow has no setting for."""
    x, y = xy
    for character in text:
        draw.text((x, y), character, font=font, fill=fill)
        x += font.getlength(character) + track


def wrap(text: str, font: ImageFont.FreeTypeFont, limit: int) -> list[str]:
    lines: list[str] = []
    current = ""
    for word in text.split():
        candidate = f"{current} {word}".strip()
        if font.getlength(candidate) <= limit:
            current = candidate
            continue
        lines.append(current)
        current = word
    if current:
        lines.append(current)
    return lines


def frontmatter(path: Path) -> dict[str, str]:
    """
    Reads the scalar string fields this card needs.

    Deliberately not a YAML parser: the schema these files are validated
    against lives in content.config.ts, and a second parser here would be a
    second opinion about what the frontmatter means.
    """
    text = path.read_text(encoding="utf-8")
    if not text.startswith("---"):
        raise SystemExit(f"{path.name}: no frontmatter")
    block = text.split("---", 2)[1]
    fields: dict[str, str] = {}
    for line in block.splitlines():
        key, sep, value = line.partition(":")
        if not sep or line.startswith(" "):
            continue
        fields[key.strip()] = value.strip().strip('"')
    return fields


def footer(draw: ImageDraw.ImageDraw, left: str) -> None:
    draw.line([(PAD, HEIGHT - 132), (WIDTH - PAD, HEIGHT - 132)], fill=BORDER, width=1)
    label = mono(24)
    draw.text((PAD, HEIGHT - 102), left, font=label, fill=FG_SECONDARY)
    right = DOMAIN
    draw.text((WIDTH - PAD - label.getlength(right), HEIGHT - 102), right, font=label, fill=ACCENT)


def site_card(out: Path) -> Path:
    card = Image.new("RGB", (WIDTH, HEIGHT), CANVAS)
    draw = ImageDraw.Draw(card)

    # --font-size-wordmark is viewport-relative on the site; 104px is its value
    # at the 1200px width this card is rendered at.
    wordmark = face(104, 700)
    # --letter-spacing-wordmark is -0.04em.
    tracked(draw, (PAD, 150), WORDMARK, wordmark, FG_PRIMARY, -0.04 * 104)

    # The mascot at its native 288px, centred in the space above the footer rule.
    mascot(card, 288, (WIDTH - PAD - 288, (HEIGHT - 132 - 288) // 2))

    body = face(34, 400)
    y = 300
    for line in wrap(DESCRIPTION, body, WIDTH - 2 * PAD - 288 - 48):
        draw.text((PAD, y), line, font=body, fill=FG_SECONDARY)
        y += 48

    footer(draw, GITHUB)
    return save(card, out)


def article_card(out: Path, title: str, category: str) -> Path:
    # The studio draws the same card when it publishes: apps/web/src/lib/share-card.ts.
    # A change to one belongs in both.
    card = Image.new("RGB", (WIDTH, HEIGHT), CANVAS)
    draw = ImageDraw.Draw(card)

    # The category sets in the same uppercase mono label the cards use on the
    # site, at --font-size-caption scaled to this canvas.
    label = mono(24)
    tracked(draw, (PAD, PAD + 4), category.upper(), label, ACCENT, 0.08 * 24)

    # Small enough to end above the first line of the title, which keeps its full width.
    mascot(card, 128, (WIDTH - PAD - 128, 56))

    # Three lines of title is the most that stays legible once a feed crops the
    # card; past that the title is trimmed rather than the type shrunk, because
    # a card set at two different sizes stops reading as one series.
    heading = face(62, 700)
    lines = wrap(title, heading, WIDTH - 2 * PAD)
    if len(lines) > 3:
        lines = [*lines[:3]]
        lines[2] = lines[2].rstrip(" ,.") + "…"

    y = 196
    for line in lines:
        tracked(draw, (PAD, y), line, heading, FG_PRIMARY, -0.022 * 62)
        y += 80

    footer(draw, WORDMARK)
    return save(card, out)


def save(card: Image.Image, out: Path) -> Path:
    out.parent.mkdir(parents=True, exist_ok=True)
    card.save(out, format="PNG", optimize=True)
    print(f"{out.relative_to(ROOT)}  {out.stat().st_size} bytes  {WIDTH}x{HEIGHT}")
    return out


def main() -> None:
    cards = [site_card(PUBLIC / "og.png")]
    for source in sorted(ARTICLES.glob("*.md")):
        fields = frontmatter(source)
        if fields.get("draft") == "true":
            continue
        out = PUBLIC / "og" / f"{source.stem}.png"
        cards.append(article_card(out, fields["title"], fields["category"]))

    versions = {
        f"/{card.relative_to(PUBLIC)}": hashlib.sha256(card.read_bytes()).hexdigest()[:8]
        for card in cards
    }
    VERSIONS.write_text(json.dumps(versions, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
