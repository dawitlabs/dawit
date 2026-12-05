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
  tagline: "Engineering notes on systems, performance and architecture.",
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
  author: {
    name: "Dawit",
    github: "https://github.com/dawitlabs",
  },
} as const;

export type NavItem = { readonly label: string; readonly href: string };

/**
 * Only routes that exist are listed. /notes, /lab, /research, /series,
 * /about, /projects, /bookmarks, /account and /studio join this list in the
 * round that builds them, so navigation never points at a 404.
 */
export const nav: readonly NavItem[] = [{ label: "Writing", href: "/writing" }];
