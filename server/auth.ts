/**
 * Accounts: Google sign-in through Better Auth, with users, sessions and saved progress in the Neon database.
 * It sits outside api/ so Vercel does not make it a function of its own. api/index.ts is the only function.
 */
import { betterAuth } from 'better-auth'
import pg from 'pg'

/** the live site's address, set in Vercel as BETTER_AUTH_URL */
const site = process.env.BETTER_AUTH_URL

/** one small pool per running instance, Neon's pooled address does the rest */
export const db = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 })

/** where sign-in and saves may be called from: the live site, and the local server `vercel dev` runs on */
export const ORIGINS = [...(site ? [site] : []), 'http://localhost:3000']

export const auth = betterAuth({
  database: db,
  trustedOrigins: ORIGINS,
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      // a student signed in to several Google accounts picks one each time instead of being signed in as whichever is first
      prompt: 'select_account',
    },
  },
  // "Delete my account" on the profile page. The save table cascades, so the progress goes with the account
  user: { deleteUser: { enabled: true } },
})
