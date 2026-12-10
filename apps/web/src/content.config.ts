import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "zod";

/**
 * Frontmatter is a system boundary: it is validated once here so every page
 * can treat article metadata as known-good.
 */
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
  }),
});

/**
 * A note is a short post that renders in full inside the feed rather than
 * behind a link. It has no title and no description because the body is the
 * whole thing: giving it either would make it a very small article.
 *
 * `persona` names which of the site's identities posted it, and is checked
 * against the registry in `src/data/personas.ts` at render time rather than
 * here, because a content collection schema cannot import from src.
 */
const notes = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/notes" }),
  schema: z.object({
    publishedAt: z.coerce.date(),
    persona: z.string().min(1),
    tags: z.array(z.string().min(1)).default([]),
    draft: z.boolean().default(false),
    /** A link the note is about, shown as its permalink target. */
    link: z.url().optional(),
  }),
});

export const collections = { articles, notes };
