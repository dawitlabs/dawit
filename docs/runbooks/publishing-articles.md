# Publishing articles from the studio

`/studio/article` writes articles. Drafts are rows in `article_draft`, because
the repository is public and a committed draft would be a published one.
Publishing makes one commit on `main` with the article, its share card and the
card's fingerprint in `share-cards.json`, and Vercel builds the site from it.

Until the token below is set the editor still saves drafts, and says that
publishing is off.

## The token

A fine-grained personal access token, made by `dawitlabs` at
<https://github.com/settings/personal-access-tokens/new>:

| Field             | Value                                  |
| ----------------- | -------------------------------------- |
| Repository access | Only select repositories: `dawit`      |
| Permissions       | Contents: read and write. Nothing else |
| Expiration        | Up to a year; publishing stops with it |

Set it in Vercel, Production only, as `GITHUB_CONTENT_TOKEN`, then redeploy.
When it expires the editor says that GitHub did not accept the key. Make a new
one and replace the value; drafts are unaffected.

Anyone holding it can write to the repository, and so to the site. It is read
only on the server and never sent to the browser.

## Trying it without publishing

A commit to `main` is a deploy, so a local or preview build refuses to make
one. To try the whole path, push a scratch branch and name it:

```bash
git push origin origin/main:refs/heads/scratch/publish
GITHUB_CONTENT_TOKEN=… GITHUB_CONTENT_BRANCH=scratch/publish pnpm dev
```

Delete the branch afterwards.

## Taking an article down

Delete its Markdown file on GitHub, or set `draft: true` in it. The studio does
not do this.

## Moving off GitHub

If articles should live in the database instead, start with
[migrating-articles-to-the-database.md](migrating-articles-to-the-database.md).
