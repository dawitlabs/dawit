import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";

import { articleSchema } from "./lib/article-schema";

/**
 * Frontmatter is a system boundary: it is validated once here so every page
 * can treat article metadata as known-good.
 */
const articles = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/articles" }),
  schema: articleSchema,
});

export const collections = { articles };
