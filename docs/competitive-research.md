# DRAKU — Competitive Research

> **Status note, 12 December 2026.** This is planning research written before the build. Where it marks DRAKU as having live 1v1 matches or an AI tutor, that is the plan, not the current demo: battles are against labelled bots racing the clock (each side on its own questions), hints are scripted, and percentiles are modelled. The README lists what is built.

Ryze Hacks 2026, track "AI in Education". Research date: 11 December 2026.

**How to read this document**

- **[V]** = verified in this session against the linked page (the company's own page, an app-store listing, or a primary source).
- **[S]** = seen only in a search-result summary or a third-party site; plausible but not checked on the primary page.
- **[U]** = unverified: could not be confirmed, or comes from general background knowledge that was not re-checked. Do not put [U] items on a landing page.
- Prices are US storefront unless stated. App-store listings show a list of in-app purchase price points without always labelling the period, so where the period is not labelled this is said explicitly. Most vendors vary price by region, platform and A/B test.
- Reddit could not be read directly in this session. User complaints come from App Store reviews, Trustpilot and secondary summaries; "Reddit" sentiment is marked [S] or [U] accordingly.

---

## 1. Executive summary

1. **The market splits into four camps, and nobody sits in the middle.**
   - *Brain-training apps* (Elevate, Lumosity, Peak): polished daily mini-games, but no explanation of why an answer is right, no real competition, and a damaged scientific reputation.
   - *Competitive speed-math apps* (Matiks, Zetamac, MathsArena, Math Duel, Mathelo): ratings and duels, but almost no teaching. You find out you lost, not how to get faster.
   - *Explanation-first learning* (Brilliant, Khan Academy/Khanmigo, Duolingo Math): excellent interactive teaching and AI tutors, but course-shaped, slow, and with no skill rating or head-to-head play.
   - *Aptitude-test prep* (JobTestPrep, AssessmentDay, Practice Aptitude Tests): directly targets DRAKU's "internship and graduate test" motivation, but it is PDF-and-mock-test homework with written solutions, and it is paid per pack.
2. **DRAKU's defensible position is the intersection:** competitive like Matiks, explanatory like Brilliant, and aimed at the real stakes that the test-prep sites monetise.
3. **The most dangerous competitor is Matiks.** It has 1v1 duels, ratings, leaderboards, streaks, math/logic/memory/puzzle categories, 2.2 million monthly active users (company-reported, September 2026) and USD 13.5M+ raised. It recently added a paid tier with "post duel reviews" and "game insights". DRAKU cannot win on "1v1 math duels with a rating" alone. It must win on *explanations* and on the *student/career framing*.
4. **Do not use the words "brain training" as a promise.** The FTC fined Lumosity in 2016 for exactly the claims that feel natural to write on a landing page.

---

## 2. Competitor profiles

### 2.1 Elevate (The Mind Company, formerly Elevate Labs)

- **What it is:** Brain-training app with 40+ mini-games for focus, memory, processing, math, precision and comprehension, plus writing, reading, vocabulary and speaking skills. [V] The developer rebranded from Elevate Labs to The Mind Company in October 2025 and also makes Balance (meditation) and Spark (daily puzzles). [S]
- **Target user:** General adults who want a daily "mental fitness" habit. Not student-specific.
- **Core mechanics:** Personalised daily workout of 3 to 5 games, adaptive difficulty, weekly performance reports, streak calendar. [V]
- **Pricing:** US App Store lists in-app purchases "Elevate Premium" at $39.99, $19.99, $9.99 and $4.99 and "Elevate Subscription" at $7.99 and $21.99; periods are not labelled on the listing. [V] A search summary of the listing reads these as $39.99 per year and $9.99 per month with a 7-day trial and a limited free tier. [S] Source: https://apps.apple.com/us/app/elevate-brain-training-games/id875063456
- **Strengths:** Very high store rating (4.8 from about 549K ratings on the US App Store) [V]; strong design; practical skills (writing, estimation) rather than abstract games.
- **Weaknesses / complaints:** Billing and subscription-status confusion in reviews; a reviewer asking for more visual-spatial and abstract reasoning content [V]; Trustpilot average reported as 3.2 from 13 reviews (tiny sample) [S]. No competition and no explanation of method beyond short tips.
- **ELO/rankings:** No (personal proficiency scores only). **1v1:** No. **Visual/interactive explanations:** No. **AI tutor:** No [U — none found]. **Roadmap/curriculum:** Partial (personalised daily plan, not a syllabus).

### 2.2 Lumosity (Lumos Labs)

- **What it is:** The best-known brain-training app: 40+ adaptive games grouped by speed, memory, attention, flexibility, problem-solving, math and word skills. [V]
- **Target user:** General adults, historically skewed older.
- **Core mechanics:** Daily personalised workout, a free 10-minute "Fit Test" baseline, comparison with your age group, progress tracking. [V]
- **Pricing:** US App Store lists "Lumosity Premium" at $11.99, $35.99, $54.99, $69.99 and $89.00, and "One Month Subscription" at $14.99; periods are otherwise not labelled. [V] Third-party sources disagree on the annual price ($59.99 to about $80). [S] Source: https://apps.apple.com/us/app/lumosity-brain-training-games/id577232024
- **Strengths:** Brand recognition; age-group percentile comparison (the closest thing in this category to DRAKU's percentile curve); 4.7 from about 132K ratings. [V]
- **Weaknesses / complaints:** Reviewers ask for clearer strategy tips and explanations, "especially when games don't reveal correct answers"; difficulty spikes that leave users feeling discouraged or "stupid" [V]; repetitive content and a tight free tier (reported as 3 games per day) [S]; credibility damage from the 2016 FTC settlement (see section 4).
- **ELO/rankings:** Percentile versus age group, no ELO, no public ranking. **1v1:** No. **Visual/interactive explanations:** No. **AI tutor:** No [U — none found]. **Roadmap/curriculum:** Partial (training program, not a syllabus).

### 2.3 Peak (PopReach / Synaptic Labs)

- **What it is:** Brain-training app with 45+ games and "Advanced Training" modules developed with universities (the listing names UCL and Brainways). [V]
- **Target user:** General adults.
- **Core mechanics:** Daily workouts, a sub-five-minute "Coffee Break" session, statistics, score comparison with friends and with peers by age and profession. [V]
- **Pricing:** US App Store lists "Peak Pro" at $3.99, $4.99, $11.99 and $34.99, plus "40% Off Peak Pro Monthly" $2.99 and "40% Off Peak Pro Yearly" $19.99; periods otherwise not labelled. [V] Source: https://apps.apple.com/us/app/peak-brain-training/id806223188
- **Strengths:** Variety; comparison by profession; 4.7 from about 146K ratings. [V]
- **Weaknesses / complaints:** Unskippable 30-second ads in the free version; generic developer replies [V]; reviewers elsewhere say the free tier is one workout a day and that the app seems to have stopped receiving updates [S].
- **ELO/rankings:** Peer comparison only. **1v1:** No (friend score comparison only). **Visual/interactive explanations:** No. **AI tutor:** No [U — none found]. **Roadmap/curriculum:** No.

### 2.4 Brilliant.org

- **What it is:** Interactive learning platform with 40+ courses in math, logic, programming, data, science and AI, built around manipulating models rather than watching lectures. [V]
- **Target user:** Self-motivated teens and adults; homeschool families; people refreshing technical skills. [V]
- **Core mechanics:** Bite-size interactive lessons, skill checks at the end of each concept, unit checks, personalised practice on weak skills. An AI tutor called **Koji** asks guiding questions and offers alternative explanations without just revealing the answer. [V] Streaks and leagues exist [U — not confirmed on the page read].
- **Pricing:** Brilliant's help pages say price varies by plan, length and country and do not state a number. [V] A search summary of a Brilliant page gives $240 per year or $30 per month in the US; third-party sites give about $24.99 per month or about $150 per year. [S] Free tier: two concepts per day and a limited Koji preview. [V] Sources: https://brilliant.org/resources/choosing-brilliant/is-brilliant-worth-it/ and https://brilliant.org/help/pricing-and-plans/how-much-does-brilliant-premium-cost/
- **Strengths:** The gold standard for "poke it to understand it" explanations. This is the bar DRAKU's interactive animations will be compared against.
- **Weaknesses / complaints:** Price; auto-renewal without the promised reminder and refused refunds (recurring on Trustpilot); some users find lessons too easy and shallow [S]. No speed training, no rating, no opponent, and not aimed at timed tests.
- **ELO/rankings:** No. **1v1:** No. **Visual/interactive explanations:** Yes (best in class). **AI tutor:** Yes (Koji). **Roadmap/curriculum:** Yes (structured courses and paths).

### 2.5 Duolingo Math

- **What it is:** A Math course inside the main Duolingo app. Launched as a separate iOS app on 26 October 2022 with an elementary track and an intermediate "everyday skills" track. [V] Later folded into the main app; an App Store story describes the curriculum as running from arithmetic to linear algebra, and there is an adult "Brain Training" style track for mental math. [S]
- **Target user:** Mainly children and casual adult refreshers.
- **Core mechanics:** Duolingo's path, streak, XP, weekly leagues, daily and friend quests; interactive widgets such as a settable clock. [V]
- **Pricing:** The Math course is free. [V at launch; S today] Super Duolingo is reported at roughly $12.99 to $13.99 per month. [S] Source: https://blog.duolingo.com/duolingo-launches-math-app/
- **Strengths:** Best-in-class habit loop and distribution; free.
- **Weaknesses / complaints:** Content is basic for a 16 to 25 audience preparing for selection tests; leagues reward volume (XP), not skill; general Duolingo complaints about path changes and billing. [S] Whether lessons explain mistakes well could not be confirmed either way. [U]
- **ELO/rankings:** XP leagues, not skill rating. **1v1:** No. **Visual/interactive explanations:** Partial (interactive widgets). **AI tutor:** Not in Math [U]. **Roadmap/curriculum:** Yes (linear path).

### 2.6 Zetamac Arithmetic Game

- **What it is:** A bare one-page web speed drill: solve as many +, −, ×, ÷ problems as you can before the timer ends. Durations 30, 60, 120, 300 or 600 seconds; the page describes it as a two-minute drill. [V] Source: https://arithmetic.zetamac.com/
- **Target user:** De facto standard for quant-trading interview prep. Community score bands on default settings (for example 50+ as a target for trading roles) are folklore, not official cut-offs. [S]
- **Core mechanics:** One timer, one score. Answers auto-submit when correct. [S]
- **Pricing:** Free, no sign-up. [V]
- **Strengths:** Zero friction; the score is a shared cultural benchmark ("what's your Zetamac?"). This is proof that students will brag about a mental-math number.
- **Weaknesses:** No accounts, no leaderboard, no history, no explanations, no technique teaching, arithmetic only. [V — none of these appear on the page]
- **ELO/rankings:** No. **1v1:** No. **Explanations:** No. **AI tutor:** No. **Roadmap:** No.

### 2.7 Chess.com Puzzle Rush (mechanic reference)

- **What it is:** Timed puzzle mode. 3-minute and 5-minute formats where you solve increasingly hard puzzles and the run ends after three wrong answers; an untimed Survival mode; and **Puzzle Battle**, a head-to-head version where both players get the same puzzle sequence. [S, from Chess.com news and support pages]
- **Pricing / limits:** Free (Basic) members get 3 rated puzzles per day, and Puzzle Rush and Puzzle Battle five times on the first day then once per day; Gold and above are unlimited. [V] Source: https://support.chess.com/en/articles/8562418-what-are-the-differences-between-membership-types . Gold price reported by a third-party tracker as $6.99 per month or $83.88 per year. [U — check https://www.chess.com/membership]
- **What to borrow:** Difficulty ramp inside one run; three strikes; "same sequence for both players" for fair duels; one free run a day as a natural daily ritual and paywall; separate rating per mode; post-run review of the puzzles you missed.
- **ELO/rankings:** Yes (Elo/Glicko-style puzzle ratings and leaderboards). **1v1:** Yes. **Explanations:** Move-by-move analysis, not conceptual teaching. **AI tutor:** A coaching feature exists on Chess.com [U]. **Roadmap:** Lessons exist separately.

### 2.8 Monkeytype (UX reference)

- **What it is:** Open-source (GPLv3) minimalist typing test with many test modes, accounts that store speed history, and heavy customisation (themes, sounds, caret, live WPM display, command line). [S, from the project's repository mirrors and release notes]
- **Pricing:** Free. Ad policy on the official site was not confirmed in this session. [U]
- **What to borrow:** The test starts the instant you type, with no modal and no countdown; a clean result screen with one big number plus accuracy, consistency and a per-second graph; instant restart with one key; personal bests per mode; leaderboards per mode [U for the last two — widely known but not re-verified]. The lesson for DRAKU's quick-math mode: time-to-first-problem should be under two seconds.
- **ELO / 1v1 / explanations / AI / roadmap:** None relevant.

### 2.9 Prodigy Math and Mathletics (low relevance)

- **What they are:** Curriculum-aligned math for school children. Prodigy is a fantasy RPG where battles are won by answering questions; Mathletics is a school and home practice platform with live arithmetic races.
- **Target user:** Roughly ages 6 to 14, sold to parents and schools. Not DRAKU's audience.
- **Pricing:** Prodigy Math memberships reported at $58.95 to $118.95 per year depending on tier; Prodigy's own pages show inconsistent figures. [S] Mathletics home reported around $99 per year for one student, currency varying by region. [S]
- **Relevance:** Prodigy shows that a pet or avatar that grows with progress works as a retention loop (relevant to the dragon). Common criticism of Prodigy is that the game overshadows the math and that membership upsell is aggressive. [U]
- **ELO:** No. **1v1:** Prodigy has player battles, Mathletics has live races [U]. **Explanations:** Limited. **AI tutor:** [U]. **Roadmap:** Yes (school curriculum).

### 2.10 JobTestPrep

- **What it is:** Paid preparation packs ("PrepPacks") for specific employer and test-publisher assessments (SHL, Korn Ferry, Watson Glaser and so on).
- **Target user:** Job applicants facing a specific named test in the next days or weeks. This is DRAKU's motivation segment exactly.
- **Core mechanics:** Timed mock tests, score reports, written explanations and study guides.
- **Pricing:** Three licence lengths: short (3 to 7 days), medium (7 to 30 days), long (1 month to 1 year); one-time payments with no auto-renewal; prices are shown per product page and are not listed centrally. [V] Source: https://www.jobtestprep.co.uk/plans-faqs . A US page mentions adding another pack for $29 and a Trustpilot reviewer mentions a £99 three-pack. [S]
- **Strengths:** Test-specific accuracy (reviewers say mocks closely match the real test); Trustpilot score reported as 4.5. [S]
- **Weaknesses / complaints:** Access problems, packs "disappearing", unreachable support and refund disputes on Trustpilot [S]; expensive for students; solitary, unsocial, no game loop; written explanations only.
- **ELO/rankings:** No. **1v1:** No. **Visual/interactive explanations:** No (text, some video [U]). **AI tutor:** No [U]. **Roadmap:** Partial (per-test study plan).

### 2.11 AssessmentDay

- **What it is:** UK practice-test packs: numerical (50+ tests), verbal (40+), inductive (25+), logical, critical thinking, situational judgement and more; a bundle of 170+ tests. Online timed tests plus downloadable PDFs with worked solutions, unlimited retakes. [V] Source: https://www.assessmentday.co.uk/buy/buy-all.htm
- **Target user:** UK graduates and interns.
- **Pricing:** Not shown on the page as fetched. [U] Free sample tests exist (for example a 12-question, 12-minute numerical test). [S]
- **Strengths:** Realistic format; trusted by university careers services. [S]
- **Weaknesses:** Static PDFs and worked-solution documents; no adaptivity, no social layer, no teaching of underlying speed techniques.
- **ELO / 1v1 / interactive explanations / AI tutor:** No. **Roadmap:** No.

### 2.12 Practice Aptitude Tests

- **What it is:** Aptitude, employer-specific and publisher-specific practice tests with solutions and a performance dashboard.
- **Pricing:** Basic is free forever (one test per format). Pro is **£39 per year** or **£29 per month**, including all packages, full solutions and explanations, and peer comparison. [V] Source: https://www.practiceaptitudetests.com/upgrade/
- **Strengths:** Clear pricing; peer comparison; wide employer coverage.
- **Weaknesses:** The monthly price nearly equals the annual price, which pushes a commitment; mock-test format only; text explanations.
- **ELO:** No (peer comparison). **1v1:** No. **Interactive explanations:** No. **AI tutor:** No [U]. **Roadmap:** No.

### 2.13 Matiks (closest direct competitor)

- **What it is:** India-based competitive platform for mental math, puzzles, memory and logic, positioned like "Chess.com for mental math". [V via TechCrunch]
- **Target user:** Teens and young adults, mostly in India, with traction in the US, South Korea and Japan. [V via TechCrunch]
- **Core mechanics:** Live 1v1 math duels against friends or random players, cross-math and number puzzles, timed challenges, daily workouts, adaptive difficulty, global leaderboards, streaks, quests, clubs and leagues. [V via App Store listing] A user review describes ratings grouped by game type. [V] Whether the rating is literally Elo is not stated. [U]
- **Scale and funding:** Daily users grew from about 22,000 to over 300,000 by September 2026; 2.2 million monthly active users; $10M pre-Series A led by General Catalyst in October 2026; $13.5M+ raised in total. All company-reported. [V via TechCrunch] Source: https://techcrunch.com/2026/10/26/matiks-raises-10m-to-expand-its-math-and-puzzle-gaming-platform/
- **Pricing:** Free to download. "Matiks Pro" unlocks Game Insights, unlimited Post Duel Reviews, unlimited Flex and an extra streak shield; the US listing shows price points of $19.99 and $54.00 (monthly), $50.00 (quarterly) and $47.99 to $59.99 (yearly), which is internally inconsistent. "Pi" currency bundles at $2 to $15. [V, listing as shown] Source: https://apps.apple.com/app/id6738620563
- **Strengths:** Real network effects, fast growth, funding, the full competitive loop already built.
- **Weaknesses / complaints:** Rating system confusing because skill does not transfer between games sharing one rating; an unfulfilled tournament prize; a phishing-email concern raised by a user [V, small review sample]. No teaching content: the closest thing is paywalled "post duel reviews" and "tips and tricks". No career or test framing. Only 566 ratings on the US App Store, so its Western presence is still thin. [V]
- **ELO/rankings:** Yes (per-category ratings and leaderboards). **1v1:** Yes. **Visual/interactive explanations:** No. **AI tutor:** No (its AI effort, Jelo, is for creating games). **Roadmap/curriculum:** No.

### 2.14 Other 1v1 / rated mental-math apps found

| App | What was found | Source | Status |
|---|---|---|---|
| **MathsArena** (iOS) | 1v1 against similar-skill opponents, first to 5 wins, Elo rating, global leaderboard, 3-second penalty for wrong answers | https://mwm.ai/apps/mathsarena/6768126350 | [S] |
| **Math Duel** (Android/iOS, Duel Games) | 1, 3 and 5-minute battles, Elo rating, ranks from Bronze to Grandmaster, 6 categories, 10 difficulty levels | https://play.google.com/store/apps/details?id=com.mathduel.app | [S] |
| **Mathelo.io** | "First ranked 1v1 math game"; question difficulty rises with Elo; free; launched 2024; negligible traction (5 upvotes on Product Hunt) | https://www.producthunt.com/products/mathelo-io | [V] |
| **QuickMaths – 1v1 Mental Math** (iOS) | Free real-time races, global leaderboard | https://iphoneaddict.fr/apps/jeux/quickmaths-1v1-mental-math-984.html | [S] |
| **MathMatic** (iPad) | Live 1v1, matchmaking, weekly leaderboards | https://apps.apple.com/us/app/-/id6756487257 | [S] |
| **MathMe** | Feed-style trainer with room-code duels | https://apps.apple.com/us/app/id6756212814 | [S] |
| **QuantVault daily challenge** | Daily arithmetic challenge on Zetamac default settings for quant candidates | https://quantvault.org/daily-challenge.html | [S] |

"Math Trainer" as a named 1v1 product could not be identified; several unrelated apps use the name. [U]

**Takeaway:** "Elo + 1v1 arithmetic" is now a commodity feature that solo developers ship. None of these apps explains anything, covers logic, patterns, memory and probability together under separate ratings, or addresses the selection-test use case.

### 2.15 Khan Academy / Khanmigo (AI tutor reference)

- **What it is:** Khan Academy is a free library of video lessons and mastery exercises. Khanmigo is its AI tutor and teaching assistant.
- **Target user:** School and university students, parents, teachers.
- **Core mechanics:** Socratic tutoring tied to Khan content (guides rather than gives the answer), writing and debate practice, coding feedback, career coaching. [V]
- **Pricing:** Teachers free; learners **$4 per month or $44 per year**; families the same price; districts on request. Sales tax excluded. [V] Source: https://khanmigo.ai/pricing
- **Strengths:** Sets the price anchor for an AI tutor at $4 per month, and sets the pedagogical norm (hint, do not tell).
- **Weaknesses:** A randomised trial in Tennessee middle schools is reported to show gains similar to Khan practice without AI, largely because students rarely used the tutor. [S — secondary review site, verify before citing] Chat-in-a-sidebar is easy to ignore; no game loop.
- **ELO:** No. **1v1:** No. **Visual explanations:** Video, and some interactive exercises. **AI tutor:** Yes. **Roadmap:** Yes (mastery courses).

**Design lesson from Khanmigo:** an AI tutor that waits in a chat box gets ignored. DRAKU's tutor should appear at the moment of failure (after a lost duel or a wrong answer) and be attached to the specific problem.

---

## 3. Feature comparison matrix

Legend: **Y** = yes, **P** = partial, **N** = no, **?** = unverified.

| Product | Skill rating (ELO-like) / rankings | 1v1 live battles | Visual / interactive solution explanations | AI tutor | Structured roadmap | Timed daily challenge | Covers logic + math + patterns + memory + probability | Aimed at 16–25 / selection tests | Free tier |
|---|---|---|---|---|---|---|---|---|---|
| **DRAKU (planned)** | Y (per skill, percentile curve) | Y | Y (video + interactive) | Y | Y | Y | Y | Y | TBD |
| Elevate | N (personal scores) | N | N | N? | P | Y (daily workout) | P (no probability) | N | Limited |
| Lumosity | P (age percentile) | N | N | N? | P | Y | P | N | Limited |
| Peak | P (peer comparison) | N | N | N? | N | Y | P | N | Limited |
| Brilliant | N | N | **Y** | **Y** (Koji) | **Y** | P (streak) | P (no speed or memory) | P | 2 concepts/day |
| Duolingo Math | P (XP leagues) | N | P | N? | Y | Y | N (math only) | N | Y |
| Zetamac | N | N | N | N | N | N | N (arithmetic only) | P (quant prep) | Y |
| Chess.com Puzzle Rush | **Y** | **Y** (Puzzle Battle) | P (analysis) | ? | P | Y | n/a (chess) | n/a | 1 run/day |
| Monkeytype | P (leaderboards?) | N | N | N | N | N | n/a (typing) | n/a | Y |
| Prodigy / Mathletics | N | P? | P | ? | Y | P | N | N (children) | Limited |
| JobTestPrep | N | N | N (written) | N? | P | N | P | **Y** | N (paid packs) |
| AssessmentDay | N | N | N (written, PDF) | N | N | N | P | **Y** | Samples |
| Practice Aptitude Tests | P (peer comparison) | N | N (written) | N? | N | N | P | **Y** | 1 test/format |
| **Matiks** | **Y** | **Y** | N (paid post-duel review) | N | N | Y | P (math, puzzle, memory, logic) | P | Y |
| MathsArena / Math Duel / Mathelo | Y | Y | N | N | N | ? | N (arithmetic) | N | Y |
| Khan Academy / Khanmigo | N | N | P (video) | **Y** | **Y** | N | P | P | Y (Khanmigo paid) |

No product has a "Y" in all of: rating, 1v1, interactive explanations, AI tutor. That four-way intersection is DRAKU's claim.

---

## 4. Scientific criticism of "brain training" (read before writing any copy)

1. **FTC v. Lumos Labs, 5 January 2016.** Lumosity agreed to pay $2 million to settle deceptive-advertising charges; a $50 million judgment was suspended because of the company's financial condition. The FTC said Lumosity claimed without adequate evidence that its games would (a) improve performance at school, at work and in everyday tasks, (b) delay age-related decline and protect against dementia and Alzheimer's, and (c) reduce impairment from conditions such as stroke, ADHD and PTSD. It also failed to disclose that some testimonials were solicited through prize contests. FTC quote: "Lumosity simply did not have the science to back up its ads." [V] https://www.ftc.gov/news-events/news/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges-its-brain-training-program
2. **Stanford Center on Longevity / Max Planck Institute consensus statement, 20 October 2014.** Cognitive scientists concluded that "claims promoting brain games are frequently exaggerated and at times misleading". [V] The signatory count is reported as about 70 (69 in one source, "more than 70" in another). [S] A counter-letter signed by 127 scientists disputed the statement, so the field is not unanimous. [S] https://longevity.stanford.edu/a-consensus-on-the-brain-training-industry-from-the-scientific-community-2
3. **Simons et al. (2016), "Do 'Brain-Training' Programs Work?", Psychological Science in the Public Interest.** Review of the literature cited by brain-training proponents. Conclusion: people improve on the tasks they practise, with little evidence of transfer to broader cognition or real-world outcomes; many studies had serious design flaws. [S, via the Association for Psychological Science and University of Illinois releases] https://www.psychologicalscience.org/news/releases/brain-training-claims-not-backed-by-science-report-shows.html

**What this means for DRAKU.** The safe and honest claim is *near transfer*: practising timed numerical and logical problems makes you faster and more accurate at those kinds of problems, and familiarity with the format reduces surprise on test day. That is a skills-and-practice claim (like typing speed or chess tactics), not a cognition claim. DRAKU has a real advantage here over Lumosity-style apps, because the thing practised (mental arithmetic, number series, probability questions) is the same kind of thing that is tested.

---

## 5. The gaps DRAKU can own

1. **"Why", not just "wrong".** Every competitive math app tells you that you lost; none shows you the trick that would have made you faster. Matiks sells post-duel review as a paid extra and Lumosity reviewers explicitly complain that games do not reveal correct answers. An interactive, manipulable explanation after every miss, plus an AI tutor attached to that exact problem, is unoccupied ground. Brilliant has the explanations but no speed, rating or opponent.
2. **Competitive practice for a real, dated, high-stakes event.** Test-prep sites own the motivation ("I have an SHL test on Friday") but deliver homework. Game apps own the fun but have no purpose beyond the leaderboard. Nobody offers "play ranked matches, and by the way this is the same skill your internship test measures". Stakes are documented: 140 applications per UK graduate vacancy and 101 per internship vacancy (section 8).
3. **A legible, honest skill profile.** One rating per skill (logic, quick math, patterns, memory, probability) with a percentile on a curve. Matiks users complain that one rating covers games that need different skills. Brain-training apps give opaque proprietary scores ("LPI", "EPQ"). A transparent Elo per skill, with the percentile clearly labelled as "among DRAKU players", is more trustworthy and more shareable.
4. **Skills breadth the duel apps lack.** The Elo arithmetic clones do arithmetic only. Probability and pattern recognition in a ranked, explained format appear nowhere in the set reviewed, and probability is central to quant and consulting interviews.
5. **An emotional companion instead of a cold scoreboard.** Lumosity reviewers describe feeling "stupid" after difficulty spikes. A dragon that grows with rating, plus explanations after losses, reframes losing as feeding the next evolution. Duolingo and Prodigy prove the mascot loop works; no competitor in the 16 to 25 skill-rating space has one.

**Where DRAKU should not try to compete:** exact replicas of specific employers' tests (JobTestPrep's moat is its test-specific library), breadth of curriculum (Brilliant, Khan), or raw player liquidity for matchmaking (Matiks). For the hackathon demo, bots or asynchronous "ghost" duels avoid the empty-lobby problem.

---

## 6. Positioning and headlines

### Positioning statement options

**A. Career-stakes angle (recommended).**
For students and recent graduates facing numerical and logical tests, DRAKU is the ranked training game that makes you faster at the problems recruiters actually set, and shows you why every answer works. Unlike brain-training apps, it teaches the method; unlike test-prep packs, you will want to open it every day.

**B. "Explained competition" angle.**
DRAKU is the first rated math-and-logic arena where every loss comes with a lesson. Play 1v1, see your Elo per skill, then poke the animated solution until it clicks. Matiks gives you the duel; Brilliant gives you the explanation; DRAKU gives you both.

**C. Skill-identity angle.**
DRAKU turns thinking speed into a visible, earned rank. Five skills, five ratings, one dragon that grows as you do. It measures what you practised, explains what you missed, and never pretends to measure your intelligence.

### Five landing-page headline options

1. **Get faster at the tests that stand between you and the offer.**
2. **Lose a duel. Learn the trick. Win the rematch.**
3. **Don't just get it right. Get why.**
4. **Your logic has a rating. Raise it.**
5. **Train like it's a game. Show up ready for the real test.**

Supporting sub-headline that stays inside the evidence: "Ranked 1v1 math and logic battles, with an interactive explanation and an AI tutor behind every problem. Practice makes you faster at these problems. We don't promise more than that."

---

## 7. Claims DRAKU must NOT make

| Do not say | Why | Say instead |
|---|---|---|
| "Increases your IQ", "makes you smarter", "boosts intelligence" | No accepted evidence of far transfer; this is the core of the Lumosity case | "Get faster and more accurate at logic and mental-math problems" |
| "Scientifically proven", "backed by neuroscience", "clinically tested" | DRAKU has no study of its own; citing general research to imply product efficacy is what the FTC penalised | "Built on well-known learning practices: retrieval practice, immediate feedback, spaced repetition" (only if actually implemented) |
| "Improves memory / focus / attention in everyday life" | Far-transfer claim | "Practise memory tasks and track your score over time" |
| Any health claim: ADHD, anxiety, ageing, dementia, "brain health" | Medical claims; explicitly cited by the FTC | Nothing. Avoid the topic |
| "Guaranteed to pass your SHL / aptitude test", "get the job", "X% of users got offers" | No outcome data; outcome guarantees are deceptive without proof | "Practise the kinds of numerical and logical questions employers commonly use" |
| "Your percentile in the world population", "top 5% of humans", "world ranking" implying a representative sample | The percentile is relative to DRAKU players, a self-selected group; a normal-curve graphic implies an IQ-style norm | "Top 5% of DRAKU players in Quick Math" and label the curve accordingly |
| "Official" or "identical to" SHL, Korn Ferry, Cubiks, etc. tests; using their logos | Trademark and misrepresentation risk | "Question styles similar to common numerical reasoning tests" |
| "AI tutor that is always right" / "never wrong" | LLMs make arithmetic and reasoning errors | "AI tutor that walks you through the solution" plus a "report a mistake" control; pre-verify worked solutions where possible |
| Invented testimonials, user counts, ratings or "as seen in" logos | Fabricated social proof; also cited by the FTC (undisclosed incentivised testimonials) | Real hackathon-tester quotes, labelled as such |
| "Brain training" as the product category headline | Carries the baggage above | "Skill training", "ranked practice", "logic and mental-math trainer" |
| "The only / the first 1v1 math battle app" | False: Matiks, MathsArena, Math Duel, Mathelo exist | "The ranked arena that explains every answer" |

---

## 8. Market and student statistics usable on a landing page

All figures below are **UK data** unless stated. Say so wherever they are shown.

### Verified in this session

| Statistic | Source | URL |
|---|---|---|
| UK employers received an average of **140 applications per graduate vacancy** in 2025, the highest since ISE began collecting the data in 1991 (it was 38 two decades ago) | Institute of Student Employers (ISE), Student Recruitment Survey 2025 | https://ise.org.uk/knowledge/insights/513/ise_top_10_stats_of_2025_you_need_to_know/ and https://ise.org.uk/knowledge/insights/552/the_application_explosion_key_insights_for_employers/ |
| **101 applications per internship vacancy** (up 16%) and **123 per undergraduate placement** (up 27%) | ISE, 2025 | https://ise.org.uk/knowledge/insights/513/ise_top_10_stats_of_2025_you_need_to_know/ |
| "Around **54 per cent of employers use psychometric and aptitude assessments in the first stage** of assessments" (ISE Student Recruitment Survey **2023**; note the year) | Stephen Isherwood, ISE joint chief executive, writing in Wonkhe, 31 October 2023 | https://wonkhe.com/blogs/the-state-of-student-recruitment-in-2023 |
| **One in ten students used AI to complete online tests or during interviews** (Prospects Early Careers Survey 2025) | Prospects Luminate | https://luminate.prospects.ac.uk/early-careers-recruitment-in-2025-integrity-inclusion-entry-standards |
| Lumosity paid **$2 million** to settle FTC deceptive-advertising charges (January 2016). Useful for a "we don't overclaim" section | US Federal Trade Commission | https://www.ftc.gov/news-events/news/press-releases/2016/01/lumosity-pay-2-million-settle-ftc-deceptive-advertising-charges-its-brain-training-program |
| Khanmigo costs **$4 per month** (price anchor for an AI tutor) | Khan Academy | https://khanmigo.ai/pricing |

### Seen in search summaries of primary pages, not opened directly — re-check before publishing

| Statistic | Source | URL |
|---|---|---|
| About **25% of adults** across participating OECD countries score at Level 1 or below in numeracy (Survey of Adult Skills 2023) | OECD | https://www.oecd.org/en/topics/adult-numeracy-skills.html |
| ISE 2025 survey covered **155 employers** | ISE | https://ise.org.uk/knowledge/research/491/ise_student_recruitment_survey_2025 |
| "The majority of graduate employers use psychometric tests at some stage of their selection process" (qualitative, no source cited on the page; the sentence itself was verified) | Loughborough University Careers | https://www.lboro.ac.uk/services/student-services/topics/employer-tests |

### Could not verify — do not use as stated

- **"Up to 75% of The Times Top 100 companies use psychometric testing."** Found on a Queen Mary University of London page (4 September 2026) that links to a CIPD page; the original study, year and method were not located. It is a widely repeated figure of unclear origin. https://www.qmul.ac.uk/sef/news/2026/items/before-your-interview-psychometric-tests-and-assessment-centres-.html
- **A current (2024 to 2026) ISE percentage for employers using psychometric or aptitude tests.** Not found. The full ISE 2025 report PDF returned HTTP 404 and the detailed dashboards appear to be members-only. The 2023 figure above is the most recent one confirmed.
- **Any figure on the share of students who fail numerical tests.** A University of Portsmouth paper titled "Falling at the first hurdle: undergraduate students' readiness to n[avigate graduate recruitment numeracy tests]" exists but returned HTTP 403, so its numbers are unknown. https://researchportal.port.ac.uk/en/publications/falling-at-the-first-hurdle-undergraduate-students-readiness-to-n/
- **Non-UK equivalents** (US, EU, Ukraine, etc.) were not researched. If the judges or users are not in the UK, label the figures "UK" or find local data.
- **Matiks user numbers** are company-reported via TechCrunch and should be cited as such.

---

## 9. Practical recommendations for the hackathon build and pitch

1. **Lead the demo with the post-loss explanation**, not the duel. The duel is the commodity; the "poke it" explanation is the differentiator, and it is also the AI-in-Education story the track asks for.
2. **Name Matiks in the pitch before a judge does**, and state the difference in one line: "Matiks tells you that you lost. DRAKU shows you why, then gives you a rematch."
3. **Label the percentile honestly** ("among DRAKU players"). This turns a compliance point into a trust feature, and the Lumosity story makes a memorable slide.
4. **Borrow the proven mechanics deliberately:** Puzzle Rush (three strikes, rising difficulty, same sequence for both players, one free run a day), Monkeytype (instant start, one-key restart, one big number on the result screen), Zetamac (a single shareable score on default settings), Duolingo (streak plus mascot).
5. **Price anchors if asked about a business model:** Khanmigo $4 per month; Practice Aptitude Tests £39 per year; Elevate about $40 per year; Brilliant far higher. A student tier between $4 and $6 per month, or a free core with paid deep explanations and test-style packs, is defensible.
6. **Guard the AI tutor against wrong math:** generate hints from a pre-computed, verified solution for each problem rather than letting the model solve it live, and include a "report a mistake" button.

---

## 10. Research limitations

- Reddit threads could not be opened; user-sentiment evidence is from App Store reviews (small visible samples), Trustpilot and secondary blogs.
- App-store in-app purchase lists do not label billing periods and mix regional and promotional price points.
- AssessmentDay, JobTestPrep and Chess.com prices were not visible on the pages fetched.
- Several feature absences (for example "no AI tutor" in Elevate, Lumosity, Peak, Duolingo Math and the test-prep sites) are "none found", not confirmed absence. They are marked with "?" in the matrix.
- Mathletics, Prodigy, Monkeytype and Chess.com details rely partly on background knowledge and are marked [U] or [S] where not re-checked.
