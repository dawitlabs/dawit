/*
 * unplugin-icons is configured for Svelte, so its `~icons/*` types describe a
 * Svelte component. These React components import Lucide icons as SVG strings
 * with `?raw` instead; this longer pattern wins over the Svelte one.
 */
declare module "~icons/lucide/*?raw" {
  const svg: string;
  export default svg;
}

declare module "~icons/simple-icons/*?raw" {
  const svg: string;
  export default svg;
}
