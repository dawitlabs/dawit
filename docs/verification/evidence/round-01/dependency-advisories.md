# Dependency advisories after Round 01

## F-13 is fixed, and not by `bun audit fix`

Roadmap item 9 called this trivial. It was not: `bun audit fix` reported
"Fixed 0 of 20", because @tailwindcss/typography@0.5.20 pins
postcss-selector-parser@6.0.10 exactly and the advisory needs >=6.1.5.

The root cause was that the plugin was not used at all. grep for `prose` across
src/ and .storybook/ returns nothing but a test's prose string: the reading column
is hand-written CSS in layout.css. @tailwindcss/forms was equally unused, because
the site has no <input>, <select>, <textarea> or <form> anywhere.

Removing both @plugin directives and both packages removed the vulnerable copy.
Only postcss-selector-parser@7.2.1 remains, via eslint-plugin-svelte, and 7.2.1 is
above the advisory's <6.1.5 range.

### Measured side effect, on the critical path

| stylesheet | before   | after    | change            |
| ---------- | -------- | -------- | ----------------- |
| 0.css raw  | 35,087 B | 16,686 B | -18,401 B, -52.4% |
| 0.css gzip | 6,918 B  | 4,446 B  | -2,472 B, -35.7%  |
| posts.css  | 1,194 B  | 1,194 B  | unchanged         |

Same machine, same commit apart from the removal, `bun run build` both times.
Two unused plugins were generating more than half the stylesheet.

## 19 advisories remain, all tar, and I introduced them

Round 00 measured 1 moderate. This round measures 18 high and 1 moderate. The
difference is not drift: @sveltejs/adapter-vercel, added in d61e910 to fix F-20,
brings them in. One package, one path:

    tar@7.5.24
      @sveltejs/adapter-vercel > @vercel/nft > @mapbox/node-pre-gyp > tar

### Exposure

Every one of the 19 is about parsing or extracting a tar archive: symlink escapes,
PAX header injection, decompression memory exhaustion.

- devDependency only, build time only. @vercel/nft traces the file graph of the
  serverless function during `vite build`, and depends on node-pre-gyp to resolve
  native module bindings. Nothing in a SvelteKit build hands it an archive.
- Verified absent from the deployed artefact: `find .vercel/output/functions -type d
-name tar` and the same for node-pre-gyp both return nothing.
- Not in the client bundle, which contains no Node code at all.

### No safe upgrade exists

@mapbox/node-pre-gyp@2.0.3 declares tar@^7.4.0 and the advisories need 8.0.2.
@sveltejs/adapter-vercel@7.0.5 is the newest 7.x and @vercel/nft@1.11.18 is the
newest nft, so the chain is already at its head. Forcing tar 8 through an override
would push an unvalidated major onto a transitive build tool whose vulnerable code
path this project never executes, and a green build would not evidence that the
override is safe, because the build never calls it. Not done.

Status: BLOCKED upstream. Recheck when @vercel/nft bumps node-pre-gyp.
