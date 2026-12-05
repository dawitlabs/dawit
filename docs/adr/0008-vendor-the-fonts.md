# 0008. Vendor the Geist font files instead of depending on the npm package

Date: 2026-12-05. Status: accepted.

## Context

`geist` is the official npm package for the Geist typefaces and was installed to self-host them.

## Decision

Remove the dependency. Vendor `Geist-Variable.woff2` (69,488 B) and `GeistMono-Regular.woff2`
(50,476 B) into `apps/web/public/fonts/` with `LICENSE-Geist.txt` (SIL OFL 1.1, which permits
redistribution).

## Consequences

The package declares `peerDependencies: { "next": ">=13.2.0" }`. With `auto-install-peers=true`, that
installed **Next 16.5.0, React 19.3.1 and React DOM 19.3.1** into the store for two font files, in a
project with no React. After removing it and pruning: 858 MB / 409 packages became 411 MB / 392
packages.

`auto-install-peers` is now `false`, so this class of surprise cannot recur silently.

The trade-off accepted: font updates are now manual. Given that a typeface version is a deliberate
design decision rather than something to receive automatically, that is the correct direction.

The measured consequence is that these two files are **81% of an article page's transferred bytes**
(120,564 of 148,797). That is recorded in the performance budgets as the first thing to attack in the
performance round, since it dwarfs every other item.
