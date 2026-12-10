import icons from "@iconify-json/simple-icons/icons.json" with { type: "json" };

/**
 * Marks every outbound link with the icon of the site it points at.
 *
 * The reference does this with a favicon service, which would mean a request
 * to a third party for every link on every page load, from a site that has a
 * privacy notice saying it makes none. The marks are resolved here instead,
 * at build time, from the icon set already installed for the interface. No
 * network at render, nothing to cache, and the reader's visit is not
 * announced to anybody.
 *
 * Decorative throughout: the link's own text says where it goes, so the mark
 * is hidden from assistive technology rather than read out before every URL.
 */

type Properties = Record<string, unknown>;

type Element = {
  type: "element";
  tagName: string;
  properties?: Properties;
  children: Node[];
};

type Node = Element | { type: string; value?: string; children?: Node[] };

function isElement(node: Node): node is Element {
  return node.type === "element" && typeof (node as Element).tagName === "string";
}

/**
 * Hosts whose icon is not simply their second-level domain. Everything else
 * is looked up by that name, which covers github, npm, figma and the rest
 * without an entry here.
 */
const SLUGS: Record<string, string> = {
  "developer.mozilla.org": "mdnwebdocs",
  "web.dev": "googlechrome",
  "developer.chrome.com": "googlechrome",
  "caniuse.com": "caniuse",
  "drafts.csswg.org": "w3c",
  "www.w3.org": "w3c",
  "w3.org": "w3c",
  "news.ycombinator.com": "ycombinator",
  "stackoverflow.com": "stackoverflow",
  "en.wikipedia.org": "wikipedia",
  "x.com": "x",
  "bsky.app": "bluesky",
  "front-end.social": "mastodon",
  "www.npmjs.com": "npm",
  "npmjs.com": "npm",
  "astro.build": "astro",
  "vite.dev": "vite",
  "vitejs.dev": "vite",
  "svelte.dev": "svelte",
  "www.typescriptlang.org": "typescript",
  "developer.apple.com": "apple",
  "chromestatus.com": "googlechrome",
  "rollupjs.org": "rollupdotjs",
  "esbuild.github.io": "esbuild",
  "rolldown.rs": "rolldown",
};

/** The globe, for a host with no mark of its own. */
const GLOBE =
  '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18a15 15 0 0 1 0-18"/>';

const iconBodies = icons.icons as Record<string, { body: string }>;

function slugFor(host: string): string | null {
  const direct = SLUGS[host];
  if (direct !== undefined) return direct in iconBodies ? direct : null;

  /* `www.example.co.uk` -> `example`, which is the slug for most brands. */
  const parts = host.replace(/^www\./, "").split(".");
  const name = parts[0];
  if (name === undefined) return null;
  return name in iconBodies ? name : null;
}

function markFor(host: string): Element {
  const slug = slugFor(host);
  const body = slug === null ? GLOBE : (iconBodies[slug]?.body ?? GLOBE);

  return {
    type: "element",
    tagName: "span",
    properties: {
      className: ["LinkIcon"],
      "aria-hidden": "true",
      /* Styling hook, and the thing to grep when a mark looks wrong. */
      "data-site": slug ?? "generic",
    },
    children: [
      {
        type: "element",
        tagName: "svg",
        properties: {
          viewBox: "0 0 24 24",
          fill: slug === null ? "none" : "currentColor",
          stroke: slug === null ? "currentColor" : undefined,
          strokeWidth: slug === null ? 2 : undefined,
          strokeLinecap: slug === null ? "round" : undefined,
          focusable: "false",
        },
        children: [{ type: "raw", value: body }],
      },
    ],
  };
}

function hostOf(href: unknown): string | null {
  if (typeof href !== "string") return null;
  if (!href.startsWith("http://") && !href.startsWith("https://")) return null;
  try {
    return new URL(href).hostname;
  } catch {
    return null;
  }
}

/** True when the link is only an image, where a mark would sit on nothing. */
function isImageOnly(node: Element): boolean {
  const visible = node.children.filter(
    (child) => child.type !== "text" || (child.value ?? "").trim() !== "",
  );
  return (
    visible.length > 0 && visible.every((child) => isElement(child) && child.tagName === "img")
  );
}

function walk(node: Node, siteHost: string): void {
  const children = node.children;
  if (!Array.isArray(children)) return;

  for (const child of children) {
    if (isElement(child) && child.tagName === "a") {
      const host = hostOf(child.properties?.["href"]);
      /* Internal links get nothing: the reader is not leaving. */
      if (host !== null && host !== siteHost && !isImageOnly(child)) {
        const existing = child.properties?.["className"];
        child.properties = {
          ...child.properties,
          className: Array.isArray(existing) ? [...existing, "has-link-icon"] : ["has-link-icon"],
        };
        child.children.unshift(markFor(host));
      }
    }
    walk(child, siteHost);
  }
}

export function rehypeLinkIcons() {
  const siteHost = (() => {
    try {
      return new URL(process.env["PUBLIC_SITE_URL"] ?? "http://localhost:4321").hostname;
    } catch {
      return "localhost";
    }
  })();

  return (tree: Node): void => walk(tree, siteHost);
}
