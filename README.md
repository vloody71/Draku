# DRAKU

A web app where students train logic, quick maths, estimation, probability, patterns and memory. Every miss in a lesson or test comes with the worked steps, 14 of the 20 logic puzzles open into an explanation you can interact with, each skill has its own rating, and a small dragon grows as the rating does.

Built for Ryze Hacks 2026 (track: AI in Education).

## Run it

Needs Node 20.19 or newer (built on Node 26).

```
npm install
npm run dev
```

## Try it in five minutes

1. Open the landing page and drag the dice explainer in the first card.
2. Go to **Quick maths → Path** and do the first lesson: miss one on purpose to see the steps.
3. Go to **Logic**, solve *The overtake*, then play with the explanation under the answer.
4. Go to **Battle**, pick Figures or Sequences and race a bot; the misses are reviewed at the end.
5. Go to **Firm prep** and start the Trading screen, then open **Stats**.

`npm run build` makes the production bundle in `dist/`. `vercel.json` already rewrites every path to `index.html`.

## What works today

| Area | State |
| --- | --- |
| Landing page (`/`) | Done. Demo battle in the hero; skills, path, feature cards and the "In this demo" counts describe what the build contains (counts are computed from the course data). Things not built yet (AI tutor, accounts, live matches, the Draku game) are listed as such. |
| Quick maths course (`/app/math`) | Four tabs. **Path:** 37 lessons in four zones (easy → insane), each a mental-maths method with a step-by-step worked example, 3 guided and 7 solo questions; 7/10 first-try passes; each zone has a 12-question test-out. **Methods:** the same 37 methods as an open library. **Training:** topic sprints and an 80-question, 8-minute numerical test with negative marking. **Records:** rating curve and per-method bests. Content lives in `src/lib/methods.ts`. |
| Estimation course (`/app/math`, Estimation switch) | Fermi problems on the Quick maths rating. 12 lessons in four zones: rounding and powers of ten; rates, units and scaling with given numbers; lifetimes, travel times and paper stacks from numbers you supply; market sizing (how many of a trade a city supports, yearly spend, how many balls fit). An answer counts within a stated factor of the reference (25% to a factor of 4). Large numbers can be typed as `2400000`, `2.4m`, `2.4 million` or `2.4e6`. Reference figures use round everyday assumptions shown in the working; they are not statistics. **Training:** estimation round, 8 in 8:00. Content lives in `src/lib/fermi.ts`. |
| Probability course (`/app/probability`) | Same four tabs and lesson flow, built on the shared `src/lib/course.ts` and `CoursePage`. 24 methods from single events (easy) through conditional probability and counting (medium), Bayes, waiting times and game pricing (hard) to quant-interview brainteasers (insane: coupon collector, gambler's ruin, streaks, Kelly, max of two dice). Answers are typed as a fraction or a decimal. **Training:** an 8-question, 10-minute interview round. Standard problem types with our own numbers, not any firm's questions. Content lives in `src/lib/prob.ts`. |
| Patterns course (`/app/patterns`) | Two courses under one skill, switched at the top: **Figures** (non-numeric: quarter turns, counts, loops, a walking dot, two rules at once, 3×3 matrices, tiles that stack or cancel, three rules in one grid) and **Numbers** (typed next term: constant step through gaps of gaps, interleaved lists, cubes). 12 lessons each in four zones, same lesson flow. Figure questions are plain data (`Tile`/`Figure` in `src/lib/course.ts`) drawn by `FigureView` and answered by picking one of four tiles. **Training:** a 12-figure, 3-minute sprint, and the 60-second number rush. Content lives in `src/lib/figures.ts` and `src/lib/sequences.ts`. |
| Logic (`/app/logic`) | Same four tabs. **Path:** 20 rated puzzles in four zones by rating (750 to 1550); a puzzle opens once the one before it has been tried, so a miss never blocks the path. 14 have interactive explainers, 2 are playable labs (river crossing, water jugs), and the 4 insane ones are classic interview brainteasers with written step-by-step reasoning. **Methods:** 8 thinking tools, each with two worked examples and the puzzles that reward it (`src/lib/logic.ts`). **Training:** puzzle of the day and a list of missed puzzles. **Records:** rating curve and solved count by type. |
| Memory course (`/app/memory`) | Same four tabs. Every question shows something to memorise for a few seconds, hides it, then asks. 12 lessons in four zones, each teaching a technique: chunking numbers, linking word lists, seeing shapes on dot boards, reversing digits, short generated stories (details, numbers, order of events), name–trade pairs. After a miss the material is shown again with the technique applied. **Training:** the grid-recall game (one more cell per level, three lives). Content lives in `src/lib/memory.ts`. |
| 1v1 battle (`/app/battle`) | Race a labelled bot on the clock in five modes: Quick maths (60 s, answers register as typed), Sequences, Figures and Memory (120 s), Probability (180 s). In the non-maths modes a wrong answer moves you on without a point. Three levels; the bot's pace is set per mode and level in `src/lib/battle.ts`. Rating uses Glicko-1, the system chess sites use: the points at stake for a win, draw and loss are shown before the match; equal opponents trade about 10 points while a rating is still settling (shown with a "?") and about 7 afterwards (chess sites start new players far more unsettled, with swings of 100+; here the start is deliberately calm); a win always gains and a loss always costs at least 1; resigning or leaving mid-match is a loss. A wrong pick in Figures and Memory costs a point, so random clicking loses. The result moves the rating of the skill you fought on, and in every mode except Quick maths (where answers register as typed and nothing counts as a miss) the missed questions are reviewed afterwards. Logic has no battle mode. |
| Home (`/app`) | Five daily challenges with done-ticks, skill ratings, add-to-home-screen guide. |
| Ranks, Profile | Demo ladder (bots + you), per-skill curve, history, dragon stage. |
| Stats (`/app/stats`) | Totals (sessions, days trained, streaks, battles), a 12-week activity calendar, rating after each session per skill (last 60), progress by course, weakest lessons to practise next, personal bests. Counted from saved progress only; calculations live in `src/lib/insights.ts`. |
| Firm prep (`/app/prep`) | Two mock assessments of three timed sections each: **Trading screen** (numerical 40 in 4:00 with negative marking, sequences 10 in 5:00, probability 6 in 8:00) and **Aptitude screen** (numerical 25 in 3:00, sequences, figures 10 in 4:00). One try per question, a briefing before each section, then a report: overall score (average of section percentages), per-section breakdown, and every missed question with your answer, the right one and the working. All questions are generated; none are any firm's. Formats live in `src/lib/prep.ts`. The single timed tests (numerical test, interview round, figure sprint) show the same review of misses. Timed tests have a Skip button, so an unanswered question costs nothing. |
| Dragon | A named companion. **Stage** comes from the best skill rating and is never lost. **Energy** (0–100) is separate: +20 for the first session of a day, +5 for each one after, −15 for every full day skipped. Energy sets the mood (energised, content, tired), which changes how the dragon is drawn. Rules live in `src/lib/dragon.ts`. |

`npm test` runs 291 unit tests over the generators, ratings, percentiles and saved-progress loading.

## What is a placeholder

- **Accounts and database.** Progress is saved in `localStorage` (guest mode). The waitlist form also only saves locally.
- **Percentiles.** They come from a modelled normal curve in `src/lib/stats.ts`, not from real players.
- **Opponents and leaderboard rows.** All bots, labelled as bots.
- **AI tutor.** Hints are scripted in `src/lib/puzzles.tsx`. The "Ask <dragon name> for a hint" button is where the model plugs in. Nothing in the build calls a model yet.
- **Video walkthroughs.** `src/components/VideoSlot.tsx` loops a two-second title card until real videos exist.
- **The Draku game, desktop companion, accounts and live matches, AI tutor.** Listed on the landing page as not built yet.
- **Daily challenges.** The same five activities every day, each ticked only by the activity it names; they are not yet a fixed daily problem set shared by all players.

## Layout

```
src/
  lib/         problem generator, ratings, storage, puzzle data, dragon stages and bots
  components/  CoursePage, Lesson, Practice, Sprint, PuzzlePlay, Explainers, Ferry, Jugs, Dragon, BellCurve and the rest
  pages/       Landing and the app screens
  styles/      base.css (tokens + shared), landing.css, app.css
docs/
  competitive-research.md
```

Colours are three families only: burgundy, graphite and dusty coral, defined at the top of `src/styles/base.css`.

## Tools used

React 19, Vite, TypeScript, react-router, lucide-react. Built with Claude Code (AI coding assistant).

## Alden, the mentor

After a miss in a lesson, and in every review of misses, Alden offers a hint, an account of where the answer went wrong, or a simpler explanation. The app always supplies the checked answer and steps; a model only rewords them.

- With `VITE_TUTOR_URL` set, replies come from the server function in [worker/](worker/README.md) (Cloudflare Workers AI, no API key anywhere).
- Without it, Alden answers from the app's own steps and the screen says so. This is the state of the repository today: the function has not been run against a live model yet.

## Mistake review

Every missed or skipped question is saved in the browser. At `/app/review` it comes back as a fresh question of the same kind and is cleared after two right answers a day apart. Mock assessment reports are saved too (the last five of each) and can be reopened from Firm prep.

## Olympiad tricks

`/app/tricks`: 12 lessons on expressions that collapse once you see their structure (factorial fractions, telescoping sums and products, difference of squares, last digits and remainders of big powers, zeros of a factorial). Same lesson flow as the other courses; it shares the Quick maths rating. Standard competition problem types with our own numbers. Content lives in `src/lib/tricks.ts`, and every answer is checked by brute force in `tricks.test.ts`.
