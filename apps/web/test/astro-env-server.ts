/**
 * What `astro:env/server` resolves to under vitest.
 *
 * Astro injects that module at build time, so a test importing anything that
 * reads server env cannot load without it. Reading `process.env` here rather
 * than returning fixed blanks means a test can set a value and exercise the
 * configured path, instead of only ever seeing the unconfigured one.
 */
export const ADMIN_EMAILS = process.env.ADMIN_EMAILS;
export const R2_ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
export const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
export const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
export const R2_BUCKET = process.env.R2_BUCKET;
export const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;
