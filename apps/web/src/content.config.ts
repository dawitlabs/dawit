import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "zod";

/**
 * Frontmatter is a system boundary: it is validated once here so every page
 * can treat article metadata as known-good.
 */

/** Characters a cover glyph may use (see `cover.glyph`). */
const GLYPH = /^[\p{L}\p{N}.,:/%+×−-]+$/u;

/** A point on the cover frame, as fractions of its width and height. */
const point = z.tuple([z.number().min(0).max(1), z.number().min(0).max(1)]);

/**
 * The cover object: the number a piece turns on, drawn as an ink object with
 * up to three callouts. Every callout value must be quoted from the article's
 * own text; the cover is a figure of the piece, not decoration. A piece with
 * no headline number omits this and gets its ordinal instead.
 */
const cover = z.object({
  /**
   * The face of the object, such as "8" or "4.5". Letters, digits and a few
   * marks only: the value is written into a CSS string, so a quote or a
   * backslash would break out of it.
   */
  glyph: z.string().regex(GLYPH).max(6),
  /** A trailing part set smaller, such as the ":1" of a ratio. */
  small: z.string().regex(GLYPH).max(4).optional(),
  /** A value drawn in outline behind the face, such as the version not taken. */
  ghost: z.string().min(1).max(4).optional(),
  /** What the object shows, for a reader who cannot see it. */
  label: z.string().min(1).max(200),
  callouts: z
    .array(
      z.object({
        at: point,
        to: point,
        text: z.string().min(1).max(40),
        detail: z.string().min(1).max(60),
        /** The value the piece turns on: the only callout that takes the accent. */
        hot: z.boolean().default(false),
      }),
    )
    .max(3)
    .default([]),
});
const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: z.object({
    title: z.string().min(1).max(120),
    description: z.string().min(1).max(300),
    publishedAt: z.coerce.date(),
    updatedAt: z.coerce.date().optional(),
    category: z.string().min(1),
    tags: z.array(z.string().min(1)).default([]),
    draft: z.boolean().default(false),
    featured: z.boolean().default(false),
    cover: cover.optional(),
  }),
});

export const collections = { articles };
