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

`deploy` prints an address such as `https://draku-tutor.<your-name>.workers.dev`. Opening
`<address>/api/health` in a browser should show `{"ok":true,"model":"..."}`.

Give the address to the site as `VITE_TUTOR_URL`: copy `.env.example` in the project root to `.env.local`,
fill in the address, and restart `npm run dev` (or set it in the host's environment settings and rebuild).
The address is public and is not a secret.

Then set `ALLOWED_ORIGINS` in `wrangler.toml` to the site's address and deploy again.

## Switching the model

`TUTOR_MODEL` in `wrangler.toml` takes a short name or a full Workers AI id:

| Value | Model |
|---|---|
| `gemma` (default) | `@cf/google/gemma-4-26b-a4b-it` |
| `glm` | `@cf/zai-org/glm-4.7-flash` |
| `@cf/...` | any other id from the Workers AI catalogue |

No code changes: edit the line and run `npx wrangler deploy`, or for a one-off comparison
`npx wrangler deploy --var TUTOR_MODEL:glm`. Check the id against the Workers AI catalogue first; a wrong
id makes every request fall back to the built-in explanation.

## Checking the answers

From the project root, with the address in the environment:

```
$env:TUTOR_URL = "https://draku-tutor.<your-name>.workers.dev"
npx vitest run worker/check.live.test.ts
```

It sends 30 problems from the app's own generators (10 kinds of question × hint, mistake and why) and writes
every reply to `worker/check-report.md`. It fails when a reply is empty, far too long, or when a hint
states the checked answer. Whether an explanation is *good* still has to be read by a person: the report is
laid out for that. The run costs 30 model calls, and the Worker allows 5 a minute per address, so it paces
itself and takes about seven minutes.

## Limits

- Fixed request shape only: one of four actions plus the problem on screen. No free text.
- 5 requests a minute per address (Rate Limiting binding) and a rough daily ceiling (`DAILY_CAP`).
- The browser also stops at 5 questions per problem and 25 a day.
- Nothing about a request is logged.

## Not checked yet

This function has not been run against the live model: that needs the Cloudflare account.
