# Font sources

The unsubsetted Geist originals, kept out of `public/` so the build does not
copy 120 KB of never-requested files into `dist/`.

`public/fonts/` holds only what the site actually serves: the subsets produced
by `tooling/fonts/subset.sh`, which reads from here. Run it after replacing a
source file.

Both faces are SIL OFL 1.1; the licence travels with the files in both places.
