# Alden's server function

This function lets Alden word his explanations with an AI model. It answers `POST /api/tutor` (the fixed
questions under a problem) and `POST /api/ask` (a question typed into the popup, up to 300 characters) on Cloudflare
Workers, and calls a Workers AI model through the `AI` binding, so no API key exists anywhere in this project.

The app works without it. Alden then answers from the app's own checked steps and says so on screen.

## Connect it to the published site

You need a free Cloudflare account and access to the site's hosting settings. The commands run from this folder.

**1. Sign in and deploy the function**

```
npx wrangler login
npx wrangler deploy
```

`login` opens Cloudflare in the browser. `deploy` prints an address such as
`https://draku-tutor.<your-name>.workers.dev`. Open `<address>/api/health` and it should show
`{"ok":true,"model":"@cf/google/gemma-4-26b-a4b-it"}`. This page does not call the model.

**2. Check the answers** (see below) before students see them.

**3. Give the site the function's address**

Set `VITE_TUTOR_URL` to that address, without a slash at the end. It is public and is not a secret.

- On the hosting (Vercel: Project → Settings → Environment Variables): add `VITE_TUTOR_URL` for Production, and
  for Preview if you use it. Then **redeploy**. The value is written into the site when it is built, so changing
  it does nothing until the next build.
- On your own computer: copy `.env.example` in the project root to `.env.local`, fill it in, restart `npm run dev`.

**4. Sites that may call the function**

`wrangler.toml` lists only the published site:

```
ALLOWED_ORIGINS = "https://draku.vercel.app"
```

Every other site gets `403 Forbidden`. An entry must match what the browser shows, with `https://` and no slash or
path at the end. A second domain or a Vercel preview address has to be added to the list. A `*` matches no site.

To try it from your own computer, deploy with your local address added for that time:

```
npx wrangler deploy --var ALLOWED_ORIGINS:https://draku.vercel.app,http://localhost:5193
```

Run `npx wrangler deploy` again afterwards to go back to the published site alone.

**5. Look at the result**

On the site, miss a question in a lesson and ask Alden for a hint. The card should say "AI mentor" and the reply
"Written by an AI model".

| What you see | What it means |
|---|---|
| "The AI model is not connected in this build" | `VITE_TUTOR_URL` was missing when the site was built: set it and redeploy |
| "The AI mentor could not be reached" | wrong address, a site that is not in `ALLOWED_ORIGINS`, or no reply in 15 seconds |
| "The AI mentor is busy right now" | 5 requests a minute or the daily ceiling reached |
| "The AI mentor could not answer" | the model failed or its reply was cut off |
| "gave too much away" | the model put the answer into a hint, so the app held the reply back |

In every one of these cases the student gets the built-in explanation.

## Switching the model

`TUTOR_MODEL` in `wrangler.toml` takes a short name or a full Workers AI id:

| Value | Model |
|---|---|
| `gemma` (default) | `@cf/google/gemma-4-26b-a4b-it` |
| `glm` | `@cf/zai-org/glm-4.7-flash` |
| `@cf/...` | any other id from the Workers AI catalogue |

No code changes are needed. Edit the line and run `npx wrangler deploy`, or for a one-off comparison
`npx wrangler deploy --var TUTOR_MODEL:glm`. Both ids were in the Workers AI catalogue on 16 December 2026.

## Checking the answers

From the project root, with the address in the environment:

```
$env:TUTOR_URL = "https://draku-tutor.<your-name>.workers.dev"
npx vitest run worker/check.live.test.ts
```

It sends 30 different problems (`problems.ts`): arithmetic, percentages, probability, sequences, figures, memory, a
trick and a logic puzzle. Each comes with a wrong answer a student could really give and is asked two ways, so
there are 60 replies. They are the same problems every run, so two models can be compared fairly. Every reply is
written to `worker/check-report.md`.

The check fails when a reply is empty, far too long, slower than the app waits, or gives the answer away in a hint.
Whether an explanation is *good* still has to be judged by a person, and the report is laid out for that. The Worker
allows 5 calls a minute per address, so the check paces itself and takes 13 minutes or more. It uses all 60 of
that address's calls for the day.

## Limits

- Fixed request shape only: one of four actions plus the problem on screen. No free text.
- The problem text is at most 700 characters. Longer gets `400`.
- 5 requests a minute per address (Rate Limiting binding).
- A daily ceiling per address (`CLIENT_DAILY_CAP`, 60) and for everyone together (`DAILY_CAP`, 300). One Durable
  Object (`DailyCount`) keeps both counts for every running copy of the Worker. It stores each address as a hash
  that changes every day, and clears the counts at 00:00 UTC.
- The browser also stops at 5 questions per problem and 25 a day.
- Nothing about a request is logged.

## Not checked yet

This function has not been run against the live model, because that needs the Cloudflare account. Everything
around the model is tested with a stand-in (`src/index.test.ts`). `chat_template_kwargs: { enable_thinking: false }`
is there to keep replies quick. Cloudflare accepts the field but does not document its effect for these two models, so look
at the reply times in the first report.