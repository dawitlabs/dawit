import {
  BETTER_AUTH_SECRET,
  BETTER_AUTH_URL,
  GITHUB_CLIENT_ID,
  GITHUB_CLIENT_SECRET,
  GOOGLE_CLIENT_ID,
  GOOGLE_CLIENT_SECRET,
} from "astro:env/server";
import { betterAuth } from "better-auth";
// Through better-auth rather than @better-auth/drizzle-adapter directly: the
// latter is only here as a transitive dependency, and importing it would be
// relying on another package's tree.
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { haveIBeenPwned } from "better-auth/plugins/haveibeenpwned";

import { getDatabase } from "./db";
import * as schema from "./db/schema";
import { hasMail, sendAccountEmail } from "./mail";
import { site } from "../../site";

const hasGithub = Boolean(GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET);
const hasGoogle = Boolean(GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET);

/**
 * What the UI offers.
 *
 * Email and password is advertised only where mail works. Participation
 * requires a confirmed address, so without a way to send that confirmation the
 * flow ends on a screen telling the reader to check an inbox nothing was sent
 * to. The endpoint stays open either way, because Better Auth owns that route
 * and an account made through it simply cannot comment until it is confirmed;
 * it is the invitation that is withheld, not the gate that is relaxed.
 */
export const signInMethods = {
  github: hasGithub,
  google: hasGoogle,
  email: hasMail,
} as const;

export const hasAnySignInMethod = hasGithub || hasGoogle || hasMail;

/*
 * The registered domain the session cookie is scoped to, and the admin origin
 * that shares it. Both are derived from the site's own URL: hardcoding the
 * host here would scope a preview deployment's cookie to production.
 */
const { cookieDomain, adminOrigin } = (() => {
  try {
    const { hostname, protocol } = new URL(site.url);
    const labels = hostname.split(".");
    if (labels.length < 2 || hostname === "localhost") return {};
    const apex = labels.slice(-2).join(".");
    return { cookieDomain: `.${apex}`, adminOrigin: `${protocol}//admin.${apex}` };
  } catch {
    return {};
  }
})() as { cookieDomain?: string; adminOrigin?: string };

function createAuth() {
  const db = getDatabase();
  if (!db || !BETTER_AUTH_SECRET) return null;

  return betterAuth({
    secret: BETTER_AUTH_SECRET,
    baseURL: BETTER_AUTH_URL ?? site.url,
    database: drizzleAdapter(db, { provider: "pg", schema }),

    /*
     * Nothing on the site edits a profile, and this route stores any string as
     * the avatar URL, which every reader's browser then loads.
     */
    disabledPaths: ["/update-user"],

    /*
     * The reader is asked for a name and an email and nothing else. There is
     * no profile to fill in, because the only thing this identity does is
     * attach a name to a comment.
     */
    user: { additionalFields: {} },

    emailAndPassword: {
      enabled: true,
      /*
       * An unverified address can sign in but cannot participate: the gate
       * checks `emailVerified`. Refusing the sign-in instead would lock
       * someone out of an account they had already made over a typo.
       */
      requireEmailVerification: false,
      minPasswordLength: 12,
      sendResetPassword: async ({ user, url }) => {
        await sendAccountEmail({
          to: user.email,
          subject: "Reset your password",
          heading: "Reset your password",
          body: "Use the link below to choose a new password. It expires in an hour, and ignoring this email leaves your current password in place.",
          action: { label: "Choose a new password", url },
        });
      },
    },

    emailVerification: hasMail
      ? {
          sendOnSignUp: true,
          autoSignInAfterVerification: true,
          sendVerificationEmail: async ({ user, url }) => {
            await sendAccountEmail({
              to: user.email,
              subject: "Confirm your email address",
              heading: "Confirm your email address",
              body: "Confirming proves the address is yours, which is what lets you comment. Nothing else is sent to it.",
              action: { label: "Confirm this address", url },
            });
          },
        }
      : undefined,

    socialProviders: {
      ...(hasGithub && GITHUB_CLIENT_ID && GITHUB_CLIENT_SECRET
        ? { github: { clientId: GITHUB_CLIENT_ID, clientSecret: GITHUB_CLIENT_SECRET } }
        : {}),
      ...(hasGoogle && GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET
        ? { google: { clientId: GOOGLE_CLIENT_ID, clientSecret: GOOGLE_CLIENT_SECRET } }
        : {}),
    },

    /*
     * Rejects a password that appears in a known breach corpus, checked by
     * k-anonymity range query: the first five characters of the hash go to the
     * API and the password itself never leaves this process. Built into Better
     * Auth, so it costs no dependency, and a reused breached password is the
     * realistic way one of these accounts gets taken over.
     */
    plugins: [
      haveIBeenPwned({
        customPasswordCompromisedMessage:
          "This password has appeared in a known data breach. Please choose a different one.",
      }),
    ],

    /*
     * Stated rather than inherited. Better Auth rate limits its own routes by
     * default, which is right, but a default nobody has written down is a
     * number that changes under you on a minor upgrade: the browser suite
     * failed with "Too many requests" from a limit this project had never
     * chosen. The two credential paths are tighter than the rest because they
     * are the ones worth guessing at.
     */
    rateLimit: {
      enabled: true,
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 6 },
        "/forget-password": { window: 60, max: 5 },
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },

    advanced: {
      cookiePrefix: "blog",
      /*
       * The session has to be readable on the admin subdomain as well as the
       * site, so the cookie is scoped to the registered domain rather than the
       * exact host. Without this, signing in on dawit.dev leaves
       * admin.dawit.dev anonymous, and the admin page answers 404 forever.
       *
       * It is set only when there is a subdomain to share with: on localhost a
       * domain-scoped cookie is refused by the browser outright.
       */
      ...(cookieDomain ? { crossSubDomainCookies: { enabled: true, domain: cookieDomain } } : {}),
      /*
       * `lax`, not `strict`. An OAuth callback is a top-level navigation from
       * the provider's origin, so a strict cookie is withheld on exactly the
       * request that has to carry the state and PKCE values back. Strict made
       * every social sign-in fail with `state_mismatch` and created no user.
       *
       * Lax is still closed to the shape a CSRF attempt takes: it is withheld
       * from cross-site POST, which is what every write here is, and the
       * Origin check in `trustedOrigins` runs besides.
       */
      defaultCookieAttributes: { sameSite: "lax", secure: site.url.startsWith("https://") },
    },

    trustedOrigins: adminOrigin ? [site.url, adminOrigin] : [site.url],
  });
}

/** The configured instance, inferred from the call rather than widened. */
export type Auth = NonNullable<ReturnType<typeof createAuth>>;

let instance: Auth | null | undefined;

/**
 * The auth instance, or null when it is not configured.
 *
 * Null is a real state rather than an error: the reading path must build and
 * serve with no database and no secret, so every caller handles absence.
 */
export function getAuth(): Auth | null {
  instance ??= createAuth();
  return instance;
}
