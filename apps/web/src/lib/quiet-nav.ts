/**
 * Moves the floating icons out of the way of the text on a narrow screen:
 * gone on the way down, back at the first sign of going up. On a wide one
 * they stand beside the column and cover nothing.
 */
export function initQuietNav(): void {
  const narrow = matchMedia("(width < 1280px)");
  let last = scrollY;
  addEventListener(
    "scroll",
    () => {
      const moved = scrollY - last;
      /* A finger is never quite still. */
      if (Math.abs(moved) < 8) return;
      last = scrollY;
      const isHidden = narrow.matches && moved > 0 && scrollY > 120;
      document.documentElement.toggleAttribute("data-nav-hidden", isHidden);
    },
    { passive: true },
  );
}
