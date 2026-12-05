import { execFile } from "node:child_process";
import { promisify } from "node:util";

/**
 * Astro 7 always starts its preview server as a detached background process,
 * so Playwright terminating the webServer wrapper does not stop the server.
 * A wrapper killed with SIGKILL cannot clean up after itself either, so the
 * stop is repeated here where it always runs.
 */
export default async function globalTeardown(): Promise<void> {
  try {
    await promisify(execFile)(
      "pnpm",
      ["--filter", "@blog/web", "exec", "astro", "preview", "stop"],
      {
        timeout: 20_000,
      },
    );
  } catch {
    // Nothing running is the expected case when the wrapper stopped it first.
  }
}
