import { z } from "zod";

/**
 * An article slug, as a content collection id actually spells one.
 *
 * Validated at the boundary and nowhere else: everything past a route handler
 * can assume a slug is a slug. A slug keys rows and looks up an article, so
 * anything outside this shape has no legitimate form it could take.
 */
export const articleSlug = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "not a slug");
