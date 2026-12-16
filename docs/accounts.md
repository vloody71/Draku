# Accounts, the database and Alden's server

Right now everything a player does is saved in one browser. Clear it or switch to a phone and the progress is gone. This is the plan to fix that, and the list of what has to be done by hand, because it needs your own Google, Vercel and Cloudflare logins.

The pieces:

| Piece | Runs on | Status |
| --- | --- | --- |
| Google sign-in | Better Auth, inside one Vercel function at `/api` | Groundwork in the repo, not switched on |
| Progress per account | Neon Postgres, added through Vercel's Storage tab | Schema in `db/schema.sql`, table not created |
| Alden on a real model | Cloudflare Worker in `worker/` | Written and tested with a stand-in model, not deployed |

## What is already in the repo

- `api/index.ts` is the site's server side on Vercel. `vercel.json` sends every `/api/...` path to it. Today it answers `/api/health` with which settings are present (true or false, never the values), and `/api/auth/*` and `/api/save` with "not set up yet".
- `src/lib/sync.ts` turns all saved progress into one JSON file and back. Players can already download it and load it on another device from their profile. An account keeps exactly this file, so a guest's progress moves into a new account in one upload.
- `src/lib/account.ts` is the browser side: `session()`, `signIn()`, `pullSave()` and `pushSave()`. It does nothing until `VITE_ACCOUNTS=on`, and the top bar only shows "Sign in with Google" once it is.
- `db/schema.sql` is the one table the app adds next to Better Auth's own.
- `.env.example` lists every setting, with where each one comes from.

## What you need to do by hand

### 1. The database (about 5 minutes)

1. In Vercel, open the DRAKU project, then **Storage**, **Create Database**, and pick **Neon**.
2. Connect it to the project for Production, Preview and Development. Vercel adds `DATABASE_URL` to the project's settings by itself.
3. To work locally, run `npx vercel link` once and then `npx vercel env pull .env.local`.

### 2. Google sign-in (about 10 minutes)

1. Go to [console.cloud.google.com](https://console.cloud.google.com), create a project called DRAKU, and open **Google Auth Platform**.
2. Fill in **Branding** (app name, support email) and set **Audience** to External.
3. Under **Clients**, create a client of type **Web application** with:
   - Authorised JavaScript origins: `https://<your site>` and `http://localhost:3000`
   - Authorised redirect URIs: `https://<your site>/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/google`
4. Copy the client ID and secret into Vercel as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
5. Add `BETTER_AUTH_SECRET` (run `openssl rand -base64 32`) and `BETTER_AUTH_URL` (the site's address).

`npm run dev` serves the pages only. To run `/api` locally as well, use `npx vercel dev`, which serves on port 3000, hence the localhost addresses above.

Check it: open `https://<your site>/api/health`. When every value under `set` is `true`, the settings are in place.

### 3. Alden's server (about 10 minutes)

Follow [worker/README.md](../worker/README.md): `npx wrangler login`, `npx wrangler deploy`, then set `VITE_TUTOR_URL` in Vercel and redeploy. Put the site's address in `ALLOWED_ORIGINS` in `worker/wrangler.toml`.

The Worker answers two paths. `/api/tutor` takes the fixed questions under a problem (hint, what went wrong, why, simpler). `/api/ask` takes a question typed into the popup, capped at 300 characters, and always travels with the page and the problem on screen. In both, the app supplies the checked answer and steps, and a reply that gives the answer away while the student is still trying is thrown out and replaced with the built-in one.

## The code that is left

Once steps 1 and 2 are done, the rest is about an hour:

1. `npm install better-auth pg` and `npm install -D @types/pg`.
2. Add `server/auth.ts` (outside `api/`, so Vercel does not make it a function of its own):

   ```ts
   import { betterAuth } from 'better-auth'
   import { Pool } from 'pg'

   export const auth = betterAuth({
     database: new Pool({ connectionString: process.env.DATABASE_URL }),
     socialProviders: {
       google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET! },
     },
   })
   ```

3. In `api/index.ts`, send `/api/auth/*` to `auth.handler(request)`, and answer `/api/save`: `GET` returns the row for `auth.api.getSession({ headers: request.headers })`, `PUT` checks the body with `parseSave` from `src/lib/sync.ts` and upserts it.
4. Create the tables: `npx @better-auth/cli migrate`, then run `db/schema.sql` in Neon's SQL editor.
5. Set `VITE_ACCOUNTS=on` in Vercel and redeploy.

On the first sign-in on a device, the app should compare the two copies. No save on the account means this browser's progress is uploaded. A fresh browser (no sessions yet) takes the account's copy. When both have progress, ask the player which to keep and show the date of each. After that, push after every finished session and pull when the app opens.

## Before switching it on

- The privacy page (`src/pages/Legal.tsx`) has to say what an account stores (name, email, Google profile picture and progress), where (Neon, on Vercel), and how to delete it. Deleting a user removes their save, through `on delete cascade`.
- Players can be 16 or 17. Under UK GDPR that is fine for this kind of service without a parent's consent, but the privacy page should be written so a 16-year-old can follow it.
- Nothing about the account is ever sent to Alden's server. It only receives the problem on screen and the student's question.
