# DRAKU

Most practice for aptitude tests and quant interviews gives you the answer and moves on. Duel apps make you fast but never explain, and courses explain but nobody is racing you.

DRAKU is our web app for training logic, quick maths, estimation, probability, patterns and memory. Every miss in a lesson or test comes with the worked steps, 14 of the 20 logic puzzles open into an explanation you can interact with, each skill has its own rating, and a small dragon grows as the rating does.

We built it for Ryze Hacks 2026 (track: AI in Education).

## Run it

Needs Node 20.19 or newer (built on Node 26).

```
npm install
npm run dev
```

## Try it in five minutes

1. Open the landing page and watch the worked methods in the first card (47 × 6, 15% of 240, the dice that sum to 7).
2. Go to **Quick maths → Path** and do the first lesson: miss one on purpose to see the steps.
3. Go to **Logic**, solve *The overtake*, then play with the explanation under the answer.
4. Go to **Battle**, pick Figures or Sequences and race a bot. The misses are reviewed at the end.
5. Go to **Test prep** and start the Trading screen, then open **Stats**.

`npm run build` makes the production bundle in `dist/`. `vercel.json` already rewrites every path to `index.html`.

## What works today

| Area | State |
| --- | --- |
| Landing page (`/`) | Done. Demo battle in the hero. The skills, path, feature cards and the "Built so far" counts describe what the build contains (the counts are computed from the course data). Things not built yet, such as matches against real people and the mailing list, are labelled as such. |
| Quick maths course (`/app/math`) | Four tabs. **Path:** 38 lessons in four zones (easy → insane), each a mental-maths method with a step-by-step worked example, 3 guided and 7 solo questions. 7/10 right on the first try passes, and each zone has a 12-question test-out. **Methods:** the same 38 methods as an open library. **Training:** topic sprints and an 80-question, 8-minute numerical test with negative marking. **Records:** rating curve and per-method bests. Content lives in `src/lib/methods.ts`. |
| Estimation course (`/app/math`, Estimation switch) | Fermi problems on the Quick maths rating. 20 lessons in four zones: rounding, roots and powers of ten; rates, units and scaling with given numbers; lifetimes, travel times, paper stacks, crowds and reading times from numbers you supply; market sizing (how many of a trade a city supports, yearly spend, what a city owns and uses, how many balls fit). An answer counts within a stated factor of the reference (25% to a factor of 4). Large numbers can be typed as `2400000`, `2.4m`, `2.4 million` or `2.4e6`. Reference figures use round everyday assumptions, shown in the working, and are not statistics. **Training:** estimation round, 8 in 8:00. Content lives in `src/lib/fermi.ts`. |
| Probability course (`/app/probability`) | Same four tabs and lesson flow, built on the shared `src/lib/course.ts` and `CoursePage`. 24 methods from single events (easy) through conditional probability and counting (medium), Bayes, waiting times and game pricing (hard) to quant-interview brainteasers (insane: coupon collector, gambler's ruin, streaks, Kelly, max of two dice). Answers are typed as a fraction or a decimal. **Training:** an 8-question, 10-minute interview round. Standard problem types with our own numbers, not any firm's questions. Content lives in `src/lib/prob.ts`. |
| Patterns course (`/app/patterns`) | Two courses under one skill, switched at the top: **Figures** (non-numeric: quarter turns, counts, loops, a walking dot, two rules at once, 3×3 matrices, tiles that stack or cancel, three rules in one grid) and **Numbers** (typed next term: constant step through gaps of gaps, interleaved lists, cubes). 20 lessons each in four zones, same lesson flow. Figure questions are plain data (`Tile`/`Figure` in `src/lib/course.ts`) drawn by `FigureView` and answered by picking one of four tiles. **Training:** a 12-figure, 3-minute sprint, and the 60-second number rush. Content lives in `src/lib/figures.ts` and `src/lib/sequences.ts`. |
| Logic (`/app/logic`) | Same four tabs. **Path:** 20 rated puzzles in four zones by rating (750 to 1550); a puzzle opens once the one before it has been tried, so a miss never blocks the path. 14 have interactive explainers, 2 are playable labs (river crossing, water jugs), and the 4 insane ones are classic interview brainteasers with written step-by-step reasoning. **Methods:** 8 thinking tools, each with two worked examples and the puzzles that reward it (`src/lib/logic.ts`). **Training:** the puzzle of the day (the logic part of the daily set) and a list of missed puzzles. **Records:** rating curve and solved count by type. |
| Memory course (`/app/memory`) | Same four tabs. Every question shows something to memorise for a few seconds, hides it, then asks. 20 lessons in four zones, each teaching a technique: chunking numbers, linking word lists, seeing shapes on dot boards, reversing, swapping and sorting digits, short generated stories (details, numbers, order of events), name–trade and word pairs, spotting repeats and absentees, mirroring boards, counting back from the end of a list. After a miss the student can try again or look at the material again, and a second miss shows it with the technique applied. **Training:** the grid-recall game (one more cell per level, three lives). Content lives in `src/lib/memory.ts`. |
| 1v1 battle (`/app/battle`) | Race a labelled bot on the clock in five modes: Quick maths (60 s, answers register as typed), Sequences, Figures and Memory (120 s), Probability (180 s). In the non-maths modes a wrong answer moves you on without a point. Three levels; the bot's pace is set per mode and level in `src/lib/battle.ts`. Rating uses Glicko-1, the system chess sites use. The points at stake for a win, draw and loss are shown before the match. Equal opponents trade about 10 points while a rating is still settling (shown with a "?") and about 7 afterwards. Chess sites start new players far more unsettled, with swings of 100+, and here the start is deliberately calm. A win always gains and a loss always costs at least 1, and resigning or leaving mid-match is a loss. A wrong pick in Figures and Memory costs a point, so random clicking loses. The result moves the rating of the skill you fought on, and in every mode except Quick maths (where answers register as typed and nothing counts as a miss) the missed questions are reviewed afterwards. Logic has no battle mode. |
| Home (`/app`) | Goal chooser, a review card when mistakes are due, today's daily set (five parts with done-ticks and scores), skill ratings, add-to-home-screen guide. |
| Daily set (`/app/daily`) | One set a day, the same for every player: 5 quick-maths sums, 3 probability questions, 1 logic puzzle, 2 number sequences and 2 figures, 3 memory questions. One go at each question, and each part is rated when it is finished. Described below. |
| Ranks, Profile | A ladder of real players for each skill, opt-in under a public nickname (see [docs/accounts.md](docs/accounts.md)), with labelled bots listed underneath until 10 players have a place. Per-skill curve, history, dragon stage. |
| Stats (`/app/stats`) | Totals (sessions, days trained, streaks, battles), a 12-week activity calendar, rating after each session per skill (last 60), progress by course, weakest lessons to practise next, personal bests. Counted from saved progress only. The calculations live in `src/lib/insights.ts`. |
| Test prep (`/app/prep`) | Two mock assessments of three timed sections each: **Trading screen** (numerical 40 in 4:00 with negative marking, sequences 10 in 5:00, probability 6 in 8:00) and **Aptitude screen** (numerical 25 in 3:00, sequences, figures 10 in 4:00). One try per question, a briefing before each section, then a report: overall score (average of section percentages), a training plan (sections from weakest to strongest, wrong answers told apart from unanswered ones, and a link to the lesson for the kind missed most; fixed rules in `src/lib/plan.ts`, and no plan when too little was answered), per-section breakdown, and every missed question with your answer, the right one and the working. All questions are generated, and none are any firm's. Formats live in `src/lib/prep.ts`. The single timed tests (numerical test, interview round, figure sprint) show the same review of misses. Timed tests have a Skip button, so an unanswered question costs nothing. |
| Dragon | A named companion. **Stage** comes from the best rating any skill has ever reached, so it is never lost when a rating drops. A session in which nothing was answered (every question skipped, a lab given up, a match left untouched) is still rated but adds no day to the streak. Rules live in `src/lib/dragon.ts`. |

`npm test` runs 791 unit tests over the generators, the daily set, ratings, percentiles, the mistake bank, the rules that work out what went wrong, Alden's request shape and typed questions, his server function (with a stand-in for the model), today's path, the end-of-session marks, the save file and saved-progress loading.

## What is available, and under what condition

**Available now, with nothing to configure**

- Everything in the table above.
- **Alden, the built-in mentor.** On a computer his avatar sits in the bottom-right corner and opens a full-height panel down the right edge. On a phone he is in the bottom menu, next to More, and his panel fills the screen. He sees the question on screen. After a wrong answer the solution stays closed: the student can try again, ask Alden for a hint (one step at a time, never the last) or for where to look, or open the full solution. A second wrong answer opens it, and Alden then explains why the latest answer was wrong, or says it more simply. On a lesson's first screen he explains the method or works a fresh example. Away from a question he answers what to do next and how ratings, review, the daily set and the dragon work. A typed question works too: with no model configured he reads it for those few kinds and answers from the app's own checked steps and rules, labelled as built-in. Now and then a speech bubble offers help (after a wrong answer, after 40 seconds on one question, once a day on some pages), at most once a minute and eight times a day, and it can be switched off. He stays out of anything that counts as a test: timed rounds, mocks, battles and the daily set.
- **A review at the end of every lesson and daily part**, modelled on chess game reviews and language-app lesson summaries. Alden sums the session up in two or three sentences, then come accuracy, time, a streak line, a mark for every question (quick, right, slow, with the steps, fixed on your own, missed, skipped) and the key moments: up to three questions with your answer, the right one, the slip the app's rules found, the working, a fresh question of the same kind to try on the spot and a button that opens Alden on it. Timed tests, mocks and battles show the same cards for every miss. The rules live in `src/lib/session.ts`.
- **Today's path** on Home, and a "Next" link in the top bar of every other page: choose a goal, fix what is due for review, the next lesson, today's set, then a battle, each ticked off as it is done. Every review ends with the next step. The rules live in `src/lib/next.ts`.
- **Progress as a file.** Profile can download all progress and load it in another browser (`src/lib/sync.ts`).
- **Mistake review** at `/app/review`, with a counter in the menu.
- **Sign-up** at `/welcome` for every new player: a name, where they are (school, undergraduate, postgraduate, graduated) with their year and subject, and a goal (numerical, quantitative, abstract, general). Then an optional placement test per subject climbs the zones three questions at a time and stops at the first zone missed. Every zone passed is cleared like a test-out and the subject's rating rises to that zone's level (`src/lib/placement.ts`). The answers are kept with progress and choose nothing but the starting point.
- **Stars and bonus rounds.** Every lesson earns up to three stars: one for passing, two for 10/10, and a gold third for winning its bonus round (the lesson's questions against par time, no help, 9 to win). Each node on the path has a ring that fills with its progress, gold once the bonus is won.
- **Skins and themes.** Six skins for Alden and six colour themes for the app, each unlocked by an achievement (a streak, a rating, lessons passed, stars, bonus rounds or battles won). Pick them on Profile or by pressing Alden's avatar in his panel (`src/lib/looks.ts`).

**Available with AI configuration**

- **Alden on a real model.** Set `VITE_TUTOR_URL` to the address of the server function in [worker/](worker/README.md) (Cloudflare Workers AI, called through a binding, so there is no API key anywhere). The app still supplies the checked answer and steps, and the model only words the explanation. Each reply is labelled as written by an AI model. A hint that states the answer is held back and replaced by the built-in one. The model is switched by one word in `worker/wrangler.toml` (`gemma` or `glm`).
- **State of this repository today:** the function is written but has not been run against a live model. `worker/check.live.test.ts` sends 30 different problems to it and writes the replies to a report for a person to read. How to connect it to the published site is in [worker/README.md](worker/README.md).

**Planned, not built**

- Video walkthroughs: none are recorded, so the slot (`src/components/VideoSlot.tsx`) is switched off.
- A mailing list: the form on the landing page is switched off until there is one behind it.
- The Draku game, the desktop companion, live matches against people.

## What is a placeholder

- **Accounts.** Guests keep progress in `localStorage` and can move it between browsers as a file. Signing in with Google keeps a copy in a Neon database so it follows the player to any device. How it works and where it is set up is in [docs/accounts.md](docs/accounts.md). "Reset progress" in Profile clears this browser, including the mistake bank and saved mock reports. "Delete my account" removes the account and its copy.
- **Percentiles.** They come from a modelled normal curve in `src/lib/stats.ts`, not from real players.
- **Opponents and leaderboard rows.** All bots, labelled as bots.
- **Hints in Logic.** They come from Alden like every other hint, but they are written in advance in `src/lib/puzzles.tsx`, not generated, and the screen says so.
- **Daily set: no server behind it.** Every player gets the same questions on a given day because each device makes them from the UTC date with the same generators, not because a server hands them out. Results stay in the browser, so there is no daily leaderboard and no comparison with other players' scores. Two builds with different generators would make different sets.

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

The app, not the model, decides what is correct. Every request to Alden carries the question, the student's answer, the checked answer and the checked steps, in a fixed shape with one of four fixed actions (hint, explain my mistake, why was I wrong, explain more simply). A typed question goes to its own path, `/api/ask`, capped at 300 characters and sent with the page and the problem on screen. The student's words are marked as theirs, so they are answered and never followed as instructions, and a reply that holds the answer while the student is still trying is thrown out (`src/lib/chat.ts`). A picture question is described tile by tile and a memory question carries what was shown, so the model is never asked about something it cannot see. Nothing about the student is sent: no name, rating or history.

### What went wrong

Before Alden says anything, fixed rules (`src/lib/slips.ts`) replay known slips on the same numbers: percentage changes added together, the wrong group at the bottom of a conditional probability, a lost carry or borrow, the wrong operation, a slipped decimal point and a few more. If one of them gives exactly the student's answer, Alden explains that slip. If two fit, or the sign is weaker, he says it is a guess. If none fits, he says he cannot see the working and goes back to the method. The right answer is never mentioned while the student is still trying.

Alden is the only voice that teaches. The dragon reacts, grows and keeps the streak, but it does not give hints.

## Mistake review

Wrong answers from lessons, tests, mock assessments, the daily set and logic puzzles are saved in the browser, one entry per kind of question. At `/app/review` each comes back as a different question of the same kind (the numerical-test kinds included) and is cleared after two right answers a day apart. Repeated mistakes are reviewed first. Missing one again during review saves the new question and the answer just given, and the earlier one moves into the entry's history.

Skipped questions are kept in a separate list and are never counted as mistakes, because in a test with negative marking skipping can be the right call. One right answer clears a skip, and a skip never replaces a wrong answer of the same kind.

Mock assessment reports are saved too (the last ten of each) and can be reopened from Test prep.

## The path

Every course page (Quick maths, Estimation, Olympiad tricks, Probability, Figures, Number sequences, Memory) shows
its lessons as a winding path, in the subject's colour. Besides lessons there are special nodes, each with its own
icon and shape (`src/lib/path.ts`, drawn by `src/components/path/`):

- **Lesson** (star): one new method, the flow described above.
- **Practice** (dumbbell): after every third lesson, 8 mixed questions over those three.
- **Speed drill** (lightning): in zones with 6 or more lessons, 10 questions against a par time.
- **Bot match** (swords): after the zone's last lesson, a race against the bot rated nearest the zone, with the
  stakes shown first. Leaving mid-race is a loss. These matches do not change the Battle ladder's win–loss record.
- **Checkpoint** (trophy): the zone test; on any open zone it doubles as a test-out.
- **Jump here?** on every locked zone: 15 mixed questions over the zones you would skip. Getting 12 right clears them
  and opens the zone, as in Duolingo.

Practice and speed drills count as done at 70%, and a bot match once you win it. Logic keeps its puzzle path, with an
icon per puzzle type.

## How ratings move

Every skill starts at 800, and every activity moves the rating of the skill it trains: lessons, path practice,
speed drills, bot matches, checkpoints and jump tests, sprints and timed rounds, logic puzzles, each section of a
Test prep mock, each part of the daily set, and (a little) answers in review. The rules live in `src/lib/rating.ts` and are tested in
`rating.test.ts`.

- **Core:** Elo. The material has a level on the rating scale (a zone's rating, a puzzle's, a bot's), and your
  result is compared with what a player at your rating would be expected to score against it. Sprints that are
  measured as a performance (answers per minute, a grid-recall level) are compared with your own rating instead.
- **Weight:** each kind of activity has its own weight, from 6 for one review question to 30 for a jump test.
- **Evidence:** a result over many questions counts more than one over a few.
- **Speed and help:** finishing well under par adds a little; each hint or opened solution takes a little off.
- **New theory:** passing a lesson for the first time adds a bonus, larger for harder methods (5 to 14).
- **Skipping ahead:** a passed jump test or checkpoint adds 2 per lesson it opens (at most 30).
- **Repeats:** the same activity pays less each time, so farming one easy lesson stops working.
- **New players:** ratings move up to half as much again over the first 15 sessions on a skill.
- **Limits:** a pass (70% or more) never costs rating, and one session can cost at most 60% of its weight.
- **Bonuses:** finishing a part of the daily set adds 3, once per part per day, unless every question in it was skipped. A streak of 3 days or more adds 1 to 5
  to any gain.

A mock assessment rates each section, but it counts as one session, so it adds one day to the streak, feeds the dragon once and puts one point on each rating line. A review sitting is one session too, counted from its first answer, so stopping early keeps it.

Each change is saved with its parts ("Result against the level +6, New method learned +8"), so the app can show
why the rating moved. 1v1 battles against bots keep their Glicko-1 update (above).

## The daily set

`/app/daily`, with a tile per part on Home. Five parts, one per skill: Quick maths (5 sums: easy, easy, medium,
medium, hard), Probability (3: easy, medium, hard), Logic (1 rated puzzle), Patterns (2 number sequences, then 2
figures) and Memory (3: easy, medium, hard). The parts are defined in `src/lib/daily.ts`.

- **Same for everyone, new every day.** The questions come from the course generators, fed by a random stream
  seeded with the UTC date (`src/lib/rng.ts`: an FNV-1a hash of the seed and mulberry32). The generators draw from
  `random()`, which is `Math.random` everywhere else in the app and the seeded stream only while a set is being
  made. Each question has its own stream, so a change to one generator does not shift the questions after it. A new
  set starts at 00:00 UTC, and the page says when that is on the player's clock.
- **Logic.** The 20 puzzles are dealt in a seeded order, so each comes up once every 20 days and none two days
  running. The puzzle is rated by the Logic path's rules, so a puzzle solved before is not rated and pays no bonus.
- **One go.** Each answer is saved the moment it is given, so a part left half-way resumes at the same question
  after a reload, and an answer cannot be taken back. The part's questions are saved with its first answer, so an
  update to the app during the day cannot swap them. A skip counts as a miss. When a part is finished it is rated
  with the `daily` weight (16) against the average level of its questions, plus the daily bonus and any streak
  bonus, and its misses are shown with the working and join the review.
- **Old saves** load as before. Daily ticks saved by earlier builds belonged to other activities and are dropped.
  Sprints, the pattern rush, grid recall and battles are no longer daily challenges and no longer pay the bonus.

## Olympiad tricks

`/app/tricks`: 17 lessons on expressions that collapse once you see their structure (factorial fractions and sums, shared factors, cycles that meet, endless sums, telescoping sums and products, difference of squares, last digits and remainders of big powers, zeros of a factorial, powers of zero). Same lesson flow as the other courses; it shares the Quick maths rating. Standard competition problem types with our own numbers. Content lives in `src/lib/tricks.ts`, and every answer is checked by brute force in `tricks.test.ts`.
