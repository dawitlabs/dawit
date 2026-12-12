import { z } from "zod";

/**
 * An article's frontmatter. The build validates every file against it, and
 * the studio validates before it writes one, so the studio cannot publish a
 * file the build would refuse.
 */
export const articleSchema = z.object({
  title: z.string().min(1).max(120),
  description: z.string().min(1).max(300),
  publishedAt: z.coerce.date(),
  updatedAt: z.coerce.date().optional(),
  category: z.string().min(1),
  tags: z.array(z.string().min(1)).default([]),
  draft: z.boolean().default(false),
  featured: z.boolean().default(false),
});

export type ArticleFrontmatter = z.infer<typeof articleSchema>;

/** The shape of an article's file name, and so of its address. */
export const ARTICLE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SLUG_MAX = 80;

export function articleSlug(title: string): string {
  return title
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, SLUG_MAX)
    .replace(/^-+|-+$/g, "");
}
