import { parseFrontmatter } from "@astrojs/markdown-remark";

import { articleSchema, type ArticleFrontmatter } from "../article-schema";

/** An article as the file in the repository that it is. */
export type ArticleFile = { frontmatter: ArticleFrontmatter; body: string };

/*
 * Written by hand in the order the existing files use. A JSON string is a
 * valid YAML string whatever is in it, which is the whole of the escaping.
 */
export function writeArticle({ frontmatter, body }: ArticleFile): string {
  const { title, description, publishedAt, updatedAt, category, tags, draft, featured } =
    frontmatter;
  const lines = [
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `publishedAt: ${publishedAt.toISOString()}`,
    ...(updatedAt ? [`updatedAt: ${updatedAt.toISOString()}`] : []),
    `category: ${JSON.stringify(category)}`,
    `tags: ${JSON.stringify(tags)}`,
    ...(featured ? ["featured: true"] : []),
    ...(draft ? ["draft: true"] : []),
  ];
  return `---\n${lines.join("\n")}\n---\n\n${body.trim()}\n`;
}

export function readArticle(source: string): ArticleFile {
  const { frontmatter, content } = parseFrontmatter(source);
  return { frontmatter: articleSchema.parse(frontmatter), body: content.trim() };
}
