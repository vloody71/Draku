# Alden's server function

`POST /api/tutor` on Cloudflare Workers. It calls a Workers AI model through the `AI` binding, so no API key
exists anywhere in this project.

Without it the app still works: Alden answers from the app's own checked steps and says so on screen.

## Turn it on

You need a free Cloudflare account. From this folder:

```
npx wrangler login
npx wrangler deploy
```

`deploy` prints an address such as `https://draku-tutor.<your-name>.workers.dev`. Give it to the site as
`VITE_TUTOR_URL` (in `.env.local` for local work, or in the host's environment settings) and rebuild.
The address is public and is not a secret.

Then set `ALLOWED_ORIGINS` in `wrangler.toml` to the site's address and deploy again.

## Limits

- Fixed request shape only: one of three actions plus the problem on screen. No free text.
- 5 requests a minute per address (Rate Limiting binding) and a rough daily ceiling (`DAILY_CAP`).
- The browser also stops at 4 questions per problem and 25 a day.
- Nothing about a request is logged.

## Not checked yet

This function has not been run against the live model: that needs the Cloudflare account. Before relying on
it, try the three actions on a few real problems and read the answers for mistakes. The model name is one
line in `wrangler.toml` if another one explains better.
