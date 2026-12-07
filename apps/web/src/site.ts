/**
 * Brand and navigation constants for dawit.dev.
 *
 * Nothing in here is invented. Fields that need the author's own words
 * (biography, professional history, social accounts beyond the verified
 * GitHub handle) are deliberately absent rather than filled with placeholder
 * copy, and the pages that would need them are not built yet.
 */
export const site = {
  name: "dawit.dev",
  /** Used for <title> suffixes and the RSS channel title. */
  title: "dawit.dev",
  /** A description of the publication, not a claim about its author. */
  description: "Engineering notes on systems, performance, architecture and the tools in between.",
  /**
   * The homepage display headline, as approved in
   * docs/design/references/approved-homepage.png. "AI" is in it because the
   * author's own introduction below names him an AI and software engineer.
   */
  tagline: "Engineering notes on AI, systems, performance and architecture.",
  /**
   * Supplied by Dawit verbatim. Not paraphrased, and not extended with
   * employers, years of experience, qualifications or project results, none
   * of which have been provided.
   */
  intro: [
    "I'm Dawit, an AI and software engineer exploring intelligent systems, software architecture, and performance engineering.",
    "This is where I document what I learn, investigate how technology works, and share reproducible experiments.",
  ],
  locale: "en",
  url: import.meta.env["PUBLIC_SITE_URL"] ?? "http://localhost:4321",
  /** The header wordmark. His name, which is also the site's identity. */
  wordmark: "Dawit Worku",
  author: {
    name: "Dawit Worku",
    github: "https://github.com/dawitlabs",
    /*
     * The address the privacy notice and terms give readers, and the same one
     * registered with Google as this app's user support contact. Held here so
     * both pages and the consent screen cannot drift apart.
     */
    contact: "dawit.dev.gg@gmail.com",
  },
} as const;

/**
 * A navigation entry. `href` is absent while the section has no route yet:
 * such an entry renders as plain text rather than as a link, so the navigation
 * is reproduced without any item pointing at a 404. Give an entry an href in
 * the round that builds its page. `About` waits on Dawit's own words, which is
 * the one thing the positioning directive forbids writing for him.
 */
export type NavItem = { readonly label: string; readonly href?: string };

export const nav: readonly NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Writing", href: "/writing" },
  { label: "About", href: "/about" },
];

/**
 * Whether this build may be indexed.
 *
 * Derived from the origin the build was given rather than hardcoded, because
 * preview deploys are public URLs that nobody thinks of as public: a preview
 * indexed alongside production splits the ranking between two copies of every
 * article. A build with no `PUBLIC_SITE_URL` is a local or misconfigured one,
 * and its canonical URLs would be wrong too, so it stays out of the index.
 */
export const isIndexable: boolean = (() => {
  const { hostname } = new URL(site.url);
  if (hostname === "localhost" || hostname === "127.0.0.1") return false;
  return !hostname.endsWith(".vercel.app");
})();
