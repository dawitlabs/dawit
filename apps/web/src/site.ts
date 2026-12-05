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
  author: {
    name: "Dawit",
    github: "https://github.com/dawitlabs",
  },
} as const;

/**
 * A navigation entry. `href` is absent while the section is in the approved
 * design but has no route yet: such an entry renders as plain text rather than
 * as a link, so the navigation shown in
 * docs/design/references/approved-homepage.png is reproduced without any item
 * pointing at a 404. Give an entry an href in the round that builds its page.
 */
export type NavItem = { readonly label: string; readonly href?: string };

export const nav: readonly NavItem[] = [
  { label: "Writing", href: "/writing" },
  { label: "Experiments" },
  { label: "Lab" },
  { label: "Colophon" },
];
