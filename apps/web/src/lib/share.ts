import { toast } from "./toast";

/**
 * The cards' share control.
 *
 * Uses the platform's own share sheet where there is one, and falls back to
 * copying the link with a toast saying so. Delegated from the document, so a
 * card rendered later is covered without anything re-running.
 *
 * A cancelled share sheet rejects with AbortError, which is the reader
 * deciding not to share rather than a failure, so it is swallowed silently.
 */
export function initShare(): void {
  document.addEventListener("click", async (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const button = target.closest<HTMLElement>("[data-share]");
    if (button === null) return;

    const path = button.dataset["share"];
    if (path === undefined) return;
    const url = new URL(path, location.origin).href;
    const title = button.dataset["shareTitle"] ?? document.title;

    if (navigator.share) {
      try {
        await navigator.share({ url, title });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
        /* Anything else falls through to the clipboard. */
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      toast("Could not copy the link");
    }
  });
}
