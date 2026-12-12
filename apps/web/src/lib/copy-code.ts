import { toast } from "./toast";

/** One listener for every code block's button, now or on a page the router brings later. */
export function initCopyCode(): void {
  document.addEventListener("click", (event) => {
    const button =
      event.target instanceof Element ? event.target.closest("button[data-copy-code]") : null;
    const code = button?.closest(".CodeBlock")?.querySelector("pre");
    if (!code) return;
    navigator.clipboard.writeText(code.textContent ?? "").then(
      () => toast("Code copied"),
      () => toast("That did not copy. Select the code instead."),
    );
  });
}
