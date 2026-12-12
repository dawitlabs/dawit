/**
 * Plays each diagram once, as it comes into view: its steps arrive in order
 * and the arrows draw between them. Without this, or for a reader who wants
 * less motion, the diagram is simply there.
 */
export function playDiagrams(): void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        entry.target.setAttribute("data-play", "running");
      }
    },
    /* A line a quarter of the way up the screen, not a share of the diagram: a tall one on a phone never shows that much of itself. */
    { rootMargin: "0px 0px -25% 0px" },
  );

  for (const diagram of document.querySelectorAll(".Diagram:not([data-play])")) {
    /* One already on screen is left as it is: hiding it to play it would read as a glitch. */
    if (diagram.getBoundingClientRect().top < innerHeight) continue;
    diagram.setAttribute("data-play", "waiting");
    observer.observe(diagram);
  }
}
