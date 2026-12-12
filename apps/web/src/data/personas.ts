import { site } from "../site";

/**
 * The identities that post to this site.
 *
 * The feed's left rail is one avatar per persona, and selecting one filters
 * the feed to it. The rail earns its place once there is more than one: a
 * single-identity rail is a filter with one option. Adding another is one
 * object here plus an avatar file in `public/personas/`; nothing else reads
 * the list by name.
 *
 * Only identities that actually exist belong here. The site's own copy rule
 * is that nothing is invented, and a persona is a claim that someone posts
 * under that name.
 */
export type Persona = {
  readonly id: string;
  /** Shown as `name@handle` in a card's header, the way a fediverse handle reads. */
  readonly name: string;
  readonly handle: string;
  readonly avatar: string;
  /** What a screen reader announces for the avatar and the rail's filter. */
  readonly label: string;
};

export const personas = [
  {
    id: "dawit",
    name: "dawit",
    handle: site.name,
    avatar: "/personas/dawit.webp",
    label: `${site.author.name}, writing as ${site.name}`,
  },
] as const satisfies readonly Persona[];

export type PersonaId = (typeof personas)[number]["id"];

const byId = new Map<string, Persona>(personas.map((persona) => [persona.id, persona]));

/**
 * Throws rather than falling back, because a note whose persona does not
 * resolve would render with somebody else's name against it. A typo in
 * frontmatter should fail the build, not misattribute a post.
 */
export function personaById(id: string): Persona {
  const persona = byId.get(id);
  if (persona === undefined) {
    const known = personas.map((entry) => entry.id).join(", ");
    throw new Error(`Unknown persona "${id}". Known personas: ${known}.`);
  }
  return persona;
}

/** The persona a post with no explicit one belongs to. */
export const defaultPersona: Persona = personas[0];
