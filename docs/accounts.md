# Accounts, the database and Alden's server

Players can play as guests, with progress in their own browser, or sign in with Google and have it follow them to any device. This page says what runs where and how to look after it.

| Piece | Runs on | Status |
| --- | --- | --- |
| Google sign-in | Better Auth, inside the one Vercel function at `/api` | Live |
| Progress per account | Neon Postgres in London (`draku-db`), added through Vercel's Neon integration | Live |
| Alden on a real model | Cloudflare Worker in `worker/` | Written and tested with a stand-in model, not deployed |

## How it fits together

- `server/auth.ts` sets up Better Auth: the Neon pool, Google as the only way in, and account deletion turned on.
- `api/index.ts` is the site's server side. `vercel.json` sends every `/api/...` path to it. `/api/auth/*` goes to Better Auth, `/api/save` reads and writes the player's progress, and `/api/health` says which settings are present (true or false, never the values).
- `src/lib/save-format.ts` is the shape of a progress file and the check that reads one. The server checks uploads with the same code the app uses to load a file.
- `src/lib/account.ts` is the browser side. Progress is still played from the browser. The account holds a copy, uploaded 3 seconds after progress changes and when the page is hidden, and read back when the app opens.
- `db/schema.sql` is the one table the app adds next to Better Auth's own (`user`, `session`, `account`, `verification`). Deleting a user removes their save through `on delete cascade`.

### Which copy wins

When the app opens signed in, `plan()` in `src/lib/account.ts` decides:

- One side has no progress: it takes the other side's copy.
- This browser has synced with this account before: the newer copy wins.
- First sign-in on a browser that already has progress, with progress on the account too: the player picks, and sees the session count and date of each. "Decide later" leaves both alone for that visit.

## Where things are set up

- **Google:** Google Cloud project `draku-517921`, Google Auth Platform. The web client allows `https://draku.vercel.app` and `http://localhost:3000`, with `/api/auth/callback/google` as the redirect on each. Publishing status is In production, so any Google account can sign in. A new site address has to be added to the client's origins and redirects, and to **Branding**.
- **Vercel (Production):** `DATABASE_URL` (from the Neon integration), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` and `VITE_ACCOUNTS=on`. `VITE_ACCOUNTS` is read when the site is built, so changing it needs a redeploy.
- Check them any time at `https://draku.vercel.app/api/health`.

## Working on it locally

`npm run dev` serves the pages only, with accounts off. To run `/api` as well:

1. `npx vercel env pull .env.local` once. It is ignored by git.
2. `npx vercel dev`, which serves on port 3000, the local address Google already allows.

Better Auth's tables are created with `npx auth migrate --config server/auth.ts` (the CLI that used to be `@better-auth/cli`), then `db/schema.sql` on top. Both are already done for `draku-db`. Run them again only after upgrading Better Auth or on a new database.

## Alden's server (still to do)

Follow [worker/README.md](../worker/README.md): `npx wrangler login`, `npx wrangler deploy`, then set `VITE_TUTOR_URL` in Vercel and redeploy. Put the site's address in `ALLOWED_ORIGINS` in `worker/wrangler.toml`.

The Worker answers two paths. `/api/tutor` takes the fixed questions under a problem (hint, what went wrong, why, simpler). `/api/ask` takes a question typed into the popup, capped at 300 characters, and always travels with the page and the problem on screen. In both, the app supplies the checked answer and steps, and a reply that gives the answer away while the student is still trying is thrown out and replaced with the built-in one.

## Privacy

- The privacy page (`src/pages/Legal.tsx`) says what an account stores (name, email, Google profile picture, progress and sign-in sessions), where (Neon in London, through Vercel), and how to delete it. Keep it in step with any change here.
- Players can be 16 or 17. Under UK GDPR that is fine for this kind of service without a parent's consent, and the privacy page is written so a 16-year-old can follow it. Accounts are for people aged 13 and over.
- The privacy page still has no contact address for data requests. It needs one before DRAKU is promoted.
- Nothing about the account is ever sent to Alden's server. It only receives the problem on screen and the student's question.
