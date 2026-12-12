import { useEffect, useState, type RefObject } from "react";

/**
 * False once the router has swapped this island's page away.
 *
 * Astro's React renderer does not unmount a root when the client router
 * removes its island, so the glass components' effects (their WebGL views,
 * observers and frame loops) would run on for a page no longer there.
 * Rendering nothing on the island's `astro:unmount` runs those cleanups.
 */
export function useIslandMounted(host: RefObject<Element | null>): boolean {
  const [isMounted, setMounted] = useState(true);

  useEffect(() => {
    const island = host.current?.closest("astro-island");
    const leave = (): void => setMounted(false);
    island?.addEventListener("astro:unmount", leave);
    return () => island?.removeEventListener("astro:unmount", leave);
  }, [host]);

  return isMounted;
}
