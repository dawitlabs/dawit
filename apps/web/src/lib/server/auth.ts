import {
  BETTER_AUTH_SECRET,
  BETTER_AUTH_URL,
  EMAIL_PASSWORD_SIGN_IN,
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
import { FALLBACK_NAME, normalizeDisplayName, safeAvatarUrl } from "../identity";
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
/*
 * Email and password is off unless switched on explicitly, and advertised only
 * when it is on and mail works. Mail credentials arriving is not by itself a
 * reason to open a password sign-in: that waits until verification, reset and
 * recovery have been checked end to end (docs/runbooks/account-mail.md).
 */
const isEmailPasswordEnabled = EMAIL_PASSWORD_SIGN_IN === "on";

export const signInMethods = {
  github: hasGithub,
  google: hasGoogle,
  email: isEmailPasswordEnabled && hasMail,
} as const;

export const hasAnySignInMethod =
  signInMethods.github || signInMethods.google || signInMethods.email;

function createAuth() {
  const db = getDatabase();
  if (!db || !BETTER_AUTH_SECRET) return null;

  return betterAuth({
    secret: BETTER_AUTH_SECRET,
    baseURL: BETTER_AUTH_URL ?? site.url,
    database: drizzleAdapter(db, { provider: "pg", schema }),

    /*
     * The reader is asked for a name and an email and nothing else. There is
     * no profile to fill in, because the only thing this identity does is
     * attach a name to a comment.
     */
    user: { additionalFields: {} },

    emailAndPassword: {
      enabled: isEmailPasswordEnabled,
      /*
       * An unverified address can sign in but cannot participate: the gate
       * checks `emailVerified`. Refusing the sign-in instead would lock
       * someone out of an account they had already made over a typo.
       */
      requireEmailVerification: false,
      minPasswordLength: 12,
      sendResetPassword: async ({ user, url }) => {
        await sendAccountEmail(
          {
            to: user.email,
            subject: "Reset your password",
            heading: "Reset your password",
            body: "Use the link below to choose a new password. It expires in an hour, and ignoring this email leaves your current password in place.",
            action: { label: "Choose a new password", url },
          },
          "password_reset",
        );
      },
    },

    emailVerification: hasMail
      ? {
          sendOnSignUp: true,
          autoSignInAfterVerification: true,
          sendVerificationEmail: async ({ user, url }) => {
            await sendAccountEmail(
              {
                to: user.email,
                subject: "Confirm your email address",
                heading: "Confirm your email address",
                body: "Confirming proves the address is yours, which is what lets you comment. Nothing else is sent to it.",
                action: { label: "Confirm this address", url },
              },
              "verification",
            );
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
     * Routes this site never calls, closed rather than left reachable.
     *
     * `/update-user` would let a reader set any `name` and `image` directly;
     * names and pictures come from the provider at sign-in and are validated
     * there. `/delete-user` is replaced by `/api/account/delete`, which keeps
     * other readers' replies and runs in one transaction. `/change-email` has
     * no UI and no mail flow behind it.
     */
    disabledPaths: ["/update-user", "/delete-user", "/change-email"],

    /*
     * Names and avatars are cleaned before any row is written, whichever
     * route wrote it: a provider profile can carry a 10,000-character name or
     * an avatar on a host this site does not load from.
     */
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              name: normalizeDisplayName(user.name) ?? FALLBACK_NAME,
              image: safeAvatarUrl(user.image),
            },
          }),
        },
        update: {
          before: async (user) => ({
            data: {
              ...user,
              ...("name" in user ? { name: normalizeDisplayName(user.name) ?? FALLBACK_NAME } : {}),
              ...("image" in user ? { image: safeAvatarUrl(user.image) } : {}),
            },
          }),
        },
      },
    },

    /*
     * Stated rather than inherited. Better Auth rate limits its own routes by
     * default, which is right, but a default nobody has written down is a
     * number that changes under you on a minor upgrade: the browser suite
     * failed with "Too many requests" from a limit this project had never
     * chosen. The two credential paths are tighter than the rest because they
     * are the ones worth guessing at.
     *
     * Stored in Postgres (`rate_limit`), so every serverless instance shares
     * one count; in memory each instance counted on its own and the limit
     * multiplied with the traffic. Better Auth updates the row with a
     * conditional increment and retries on conflict, so concurrent requests
     * cannot both take the last slot.
     */
    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "rateLimit",
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": { window: 60, max: 10 },
        "/sign-up/email": { window: 60, max: 6 },
        "/request-password-reset": { window: 60, max: 5 },
        "/send-verification-email": { window: 60, max: 5 },
        /*
         * Every page asks once who the reader is, so the global 30 a minute
         * was a page-view limit: a reader opening thirty articles in a minute
         * was shown as signed out, with a 429 in the console. It only reads
         * the caller's own session, so it gets a looser limit of its own.
         */
        "/get-session": { window: 60, max: 120 },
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
       * `lax`, not `strict`. An OAuth callback is a top-level navigation from
       * the provider's origin, so a strict cookie is withheld on exactly the
       * request that has to carry the state and PKCE values back. Strict made
       * every social sign-in fail with `state_mismatch` and created no user.
       *
       * Lax is still closed to the shape a CSRF attempt takes: it is withheld
       * from cross-site POST, which is what every write here is. Two origin
       * checks run besides: Better Auth's own against `trustedOrigins` on its
       * routes, and the site middleware's on every API write
       * (`isCrossOriginWrite` in lib/server/http.ts), in front of Astro's
       * `checkOrigin`, which covers form content types only.
       */
      defaultCookieAttributes: { sameSite: "lax", secure: site.url.startsWith("https://") },
    },

    trustedOrigins: [site.url],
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
