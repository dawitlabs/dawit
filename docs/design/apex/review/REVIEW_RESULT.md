# Independent review result (reviewer-design agent, blind labels P=C, Q=A, R=B)

Scores on the 100-point scorecard: **R (B Issue) 74, Q (A Sheet) 70, P (C Bench) 67.** No critical
failures; none at the 90 target. All three measured identically on the automated pass (0 axe, no
overflow, 100% visible focus), so every difference came from judgement, contrast sampled off the
captures, and counted line lengths.

Strongest for this product: **R**, because it does the core job best (20 px body, 72-78 characters,
17:1 in both themes, every code line visible at 1440, one focal point and primary action per view,
the only onward links). Q's problems are in its skeleton (the permanent sidebar narrows the column
and clips the measured values); R's are in a replaceable layer (the cobalt 3D treatment).

What R should take:

- From Q: the figure language (key numbers as flat ink objects with numbered callouts carrying the
  real values; accent only on the value that matters; no cobalt fill or blurred shadow); Q's plates
  as the fallback for pieces without a headline number; the phone legend pattern.
- From P: a real back-catalogue index under the cover; an always-visible search field; the warm-black
  dark ground; zero animation and a small DOM.
- Its own fixes: contents, tags and onward links on phones; a skip link.

Errors it caught that I had missed: A's contrast callout said `#737373 on #FAFAFA 4.74:1`, but that
pair is 4.54:1 (4.74 is on `#FFFFFF`) and the article states neither; corrected to the article's own
4.01:1 and 3.78:1. Also: "December 2026 · 3 pieces" and "In this issue" assume a monthly cadence.

B refined (`directions/b2/`) was built from this prescription before the direction question.
