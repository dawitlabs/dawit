# Moving articles from GitHub to the database

Not started. These are notes for whoever does it, written on 2026-12-12 when
publishing from the studio shipped. Dawit chose GitHub then and asked that the
way out be recorded. **Re-check every claim here against the code first**; the
greps are given so that takes a minute.

The promise made to him: no article goes missing, no address changes, and the
files in the repository stay until the new way has proved itself.

## First, ask which of two moves he wants

They are very different in size.

**A. Keep the static pages, change where the build reads from.** Replace the
`glob` loader in `src/content.config.ts` with one that reads a table, and have
Publish write the row and then call a Vercel deploy hook. Every reader below
goes on calling `getCollection` and does not change. Publishing still takes a
minute or two. A custom loader has to render the Markdown itself; check how in
the docs of the installed Astro version.

**B. Render articles on request.** Publishing is instant, and scheduling and
members-only articles become possible. Every reader below changes, and an
article can then be down when the database is, unless the pages are cached.

Choose A unless instant publishing, scheduling or private articles is the
reason for moving. A can be a step on the way to B.

## What must not break

**The address is the identity.** An article is known everywhere by its slug,
which is its file name without `.md`. These hold it as plain text with no
foreign key, so a changed slug detaches them silently:

- `comment`, `reaction`, `saved_article`, `read_article`, `page_event`: `article_slug`
- `article_draft.article`
- Resend broadcasts, named `article:<slug>`. That name is the only record that
  an article was emailed. Change it and readers can be sent it twice.

Copy slugs exactly. Put a unique constraint on the column. Do not regenerate
them from titles.

## Who reads articles today

```bash
grep -rnE 'publishedArticles|getCollection|share-cards|findArticle|openArticle' apps/web/src
```

| Where                                                      | Note                                                              |
| ---------------------------------------------------------- | ----------------------------------------------------------------- |
| `lib/articles.ts`                                          | `publishedArticles()`. The natural place to change the source     |
| `lib/feed.ts`                                              | Homepage, `/writing`, tags, sitemap. Calls `getCollection` itself |
| `lib/search-index.ts`, `pages/rss.xml.ts`, `404.astro`     | Prerendered, so stale until a build in move B                     |
| `pages/writing/[...slug].astro`                            | `getStaticPaths`, `render()`, previous and next                   |
| `lib/server/participation.ts`                              | Refuses comments on unknown articles. See the traps               |
| `lib/server/notifications.ts`, `pages/account`             | Titles in reply emails and saved lists                            |
| `lib/server/mailout.ts`                                    | Emailing an article                                               |
| `lib/server/article-repo.ts`, `api/admin/articles.ts`      | Publishing. The editor itself can stay as it is                   |
| `pages/studio/*`, including the old `round-02*` prototypes | The prototypes have broken the build over a new article before    |

## Traps

- **A Vercel preview uses the production database.** `DATABASE_URL` is one
  value shared by Production, Preview and Development in Vercel. Trying the
  migration on a preview deploy writes to live data. Use a Neon branch, or the
  local database, and confirm the host before any write.
- **`participation.ts` remembers the list of articles for the life of the
  process** (`publishedSlugs`). That is right for files fixed at build time. In
  move B a new article would refuse comments until the server restarted.
- **Do not render articles with `renderNoteBody`.** Its allowlist strips tables
  and other HTML an article may use, and it skips `rehypeScrollableRegions`,
  which keyboard users need. Articles need the pipeline in `astro.config.ts`.
  Heading ids must also come out the same, or links into sections break.
- **Share images are files.** Publishing commits `public/og/<slug>.png` and its
  fingerprint in `share-cards.json`, and the article page fails the build
  without one. Decide where new cards live; R2 already holds uploads.
- **The studio page reads the table as soon as it deploys**, so the migration
  runs on production before the code does.
- **The local migration journal stops at 0002**, so `pnpm db:migrate` fails
  locally. Apply the new SQL file by hand there. Production's was complete
  through 0007.
- The repository is public. An unpublished article must never reach it.

## Doing it

1. **Back up.** Confirm what Neon's plan keeps, then take a `pg_dump` as well
   and store it outside the repository. Note the row counts of the tables above.
2. **Pause publishing.** Remove `GITHUB_CONTENT_TOKEN` from Vercel and
   redeploy. Otherwise an article published between the copy and the switch is
   the one that goes missing.
3. **Add the table**, as a new migration that only adds. Store the Markdown
   source, not just the HTML: the source is the article.
4. **Copy with a script that can be run twice** and gives the same result.
   `readArticle` in `lib/server/article-file.ts` already parses a file and is
   tested on every article. Keep `publishedAt` and `updatedAt` as they are.
5. **Prove the copy**, by script, and stop on any difference:
   - the same number of articles and the same set of slugs
   - for each one, the same body, title, description, dates, category, topics,
     `featured` and `draft`
   - every `article_slug` in the tables above that matched an article before
     still matches one
6. **Compare the pages.** Build the new version against a copy of the database
   and compare each article's HTML with the live one: text, heading ids, code
   blocks, diagrams, canonical link, share image and structured data. Then RSS,
   the sitemap, search and the homepage.
7. **Ask Dawit, then switch.** Production migration, copy, proof, deploy, in
   that order. Afterwards check every article on the live site and post, then
   delete, a comment on one.
8. **Turn publishing back on** through the new path, with one real article.

## Going back

Keep the Markdown files and the old loader in the repository for at least a
month. Until something is written the new way, going back is redeploying the
previous version.

After that it is not: articles written or edited in the database are missing
from the files. Before relying on a way back, have a script that exports the
table to Markdown. `writeArticle` in `lib/server/article-file.ts` produces the
file. Run on a schedule, that export is also the off-site copy that GitHub
stops being.

Delete the files only when Dawit says so, in writing.

## Afterwards

Record it as an ADR, since it revises
[0001](../adr/0001-static-first-with-islands.md), and update
[publishing-articles.md](publishing-articles.md) and this file.
