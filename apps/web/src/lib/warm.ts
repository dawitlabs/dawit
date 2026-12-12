/**
 * Downloads an island's code while the page is idle, so that reaching it only
 * has to run it. Skipped where the island is not on the page, and for a reader
 * who has asked their browser to save data.
 */
export function warmWhenIdle(selector: string, load: () => Promise<unknown>): void {
  const warm = (): void => {
    if (!document.querySelector(selector) || isSavingData()) return;
    load().catch(() => {
      /* Offline or blocked: the island asks again for itself when it is reached. */
    });
  };
  const whenIdle = (): void => {
    if ("requestIdleCallback" in window) requestIdleCallback(warm);
    else setTimeout(warm, 2000);
  };
  /* Fires on the first load and after every client-side page change. */
  document.addEventListener("astro:page-load", whenIdle);
}

function isSavingData(): boolean {
  const connection: unknown = Reflect.get(navigator, "connection");
  return (
    typeof connection === "object" &&
    connection !== null &&
    "saveData" in connection &&
    connection.saveData === true
  );
}
