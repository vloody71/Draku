/** rules that cross from one screen to another, each one broken at some point before it was written down here */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { COURSES } from './catalog'
import { made, type Item } from './course'
import { dailySet, playedSet } from './daily'
import { trailStats } from './insights'
import { FIRM_METHODS } from './methods'
import { planFor } from './plan'
import { MOCKS } from './prep'
import { DAY, PAST_KEPT, learningProgress, reviewQueue, settled, withMiss } from './mistakes'
import { estimationRound } from './fermi'
import { sprintFigure } from './figures'
import { build, roundMaker } from './prob'
import { compareTries, diagnose, traps } from './slips'
import { hydrate, store, utcDay } from './store'
import { NO_TRIES, afterWrong, solutionOpens } from './tries'
import { builtIn, givesAnswer, hintsIn, messages, tutorContext, validate, withoutAnswer } from './tutor'

const q = (text: string, answer: number, from = 'm1'): Item => ({ text, answer, steps: ['one', 'two'], from })
const ALL = [...COURSES.flatMap((c) => c.methods), ...FIRM_METHODS]

beforeEach(() => store.reset())

describe('a miss during review', () => {
  it('replaces the saved question, its answer and the skip with what was just asked', () => {
    let list = withMiss([], { item: q('10% of 50', 5), given: 'skipped' }, 1)
    list = settled(list, list[0].id, false, 2, { item: q('30% of 140', 42), given: '4.2' })
    expect(list).toHaveLength(1)
    expect(list[0]).toMatchObject({ kind: 'wrong', given: '4.2', wins: 0, at: 2, nextAt: 2, lapses: 1 })
    expect(list[0].item.text).toBe('30% of 140')
    expect(list[0].past).toEqual([{ at: 1, text: '10% of 50', given: 'skipped' }])
  })
  it('counts repeats, keeps a short history and leaves the other entries alone', () => {
    let list = withMiss([], { item: q('a', 1), given: '2' }, 1)
    list = withMiss(list, { item: q('other', 1, 'm2'), given: '3' }, 1)
    const id = list.find((m) => m.item.from === 'm1')!.id
    for (let i = 0; i < PAST_KEPT + 3; i++) list = settled(list, id, false, 10 + i, { item: q(`q${i}`, 1), given: `${i}` })
    const m = list.find((x) => x.id === id)!
    expect(m.past).toHaveLength(PAST_KEPT)
    expect(m.past![0].text).toBe(`q${PAST_KEPT + 1}`)
    expect(m.lapses).toBe(PAST_KEPT + 4)
    expect(list.find((x) => x.id !== id)).toMatchObject({ given: '3', lapses: 1 })
    expect(reviewQueue(list, 1)[0].id).toBe(id)
  })
  it('a right answer keeps the question that was missed', () => {
    const list = withMiss([], { item: q('a', 1), given: '2' }, 1)
    expect(settled(list, list[0].id, true, 5)[0]).toMatchObject({ given: '2', wins: 1, item: { text: 'a' } })
  })
})

describe('the rating line', () => {
  const review = { activity: 'review' as const, level: 1050, score: 1, questions: 1 }
  it('ends on the rating held now after a review, with one point for the whole sitting', () => {
    store.record('math', -10, { kind: 'test', label: 'mock' })
    store.nudge('math', review, 'Review', true)
    store.nudge('math', review, 'Review', false)
    store.nudge('prob', review, 'Review', true)
    const s = store.get()
    expect(s.elo.math).toBeGreaterThan(790)
    expect(s.trail.math).toEqual([800, 790, s.elo.math])
    expect(s.trail.prob).toEqual([800, s.elo.prob])
    expect(trailStats(s.trail.math, s.elo.math).last).toBe(s.elo.math)
    // the next sitting gets a point of its own
    store.nudge('math', review, 'Review', true)
    expect(store.get().trail.math).toHaveLength(4)
  })
  it('mends a save from an earlier build whose line stopped short', () => {
    const s = hydrate(JSON.stringify({ elo: { math: 793 }, trail: { math: [800, 790] } }))
    expect(s.trail.math).toEqual([800, 790, 793])
    expect(hydrate(JSON.stringify(s)).trail.math).toEqual([800, 790, 793])
  })
})

describe('a mock assessment', () => {
  it('is one session and one feed for the dragon, while every section still moves its rating', () => {
    const energy = store.get().energy.value
    const perf = (score: number) => ({ activity: 'mock' as const, level: 1000, score, questions: 10 })
    const item = (label: string) => ({ kind: 'test' as const, label })
    const changes = store.rateSections(
      [
        { skill: 'math', perf: perf(0), item: item('Numerical') },
        { skill: 'patterns', perf: perf(1), item: item('Sequences') },
        { skill: 'patterns', perf: perf(1), item: item('Figures') },
      ],
      { mocks: { aptitude: 60 } },
    )
    const s = store.get()
    expect(s.sessions).toBe(1)
    expect(Object.values(s.days)).toEqual([1])
    expect(s.energy.value).toBe(energy + 20)
    expect(s.elo.math).toBe(800 + changes[0].delta)
    expect(s.elo.patterns).toBe(800 + changes[1].delta + changes[2].delta)
    expect(s.trail.patterns).toEqual([800, s.elo.patterns])
    expect(s.practised).toEqual({ math: 1, patterns: 1 })
    expect(s.history.map((h) => h.label)).toEqual(['Figures', 'Sequences', 'Numerical'])
    expect(s.mocks.aptitude).toBe(60)
    expect(s.peak).toBe(s.elo.patterns)
  })
})

describe('training means trying', () => {
  const perf = { activity: 'daily' as const, level: 800, score: 0, questions: 3 }
  const training = () => {
    const { sessions, streak, bestStreak, energy, days } = store.get()
    return { sessions, streak: streak.count, bestStreak, energy: energy.value, days: Object.values(days) }
  }
  it('a set with every question skipped is kept and rated, and feeds nothing', () => {
    const before = training()
    const day = utcDay()
    const change = store.rate('prob', perf, { kind: 'daily', label: 'x' }, {}, { day, part: 'prob' }, false)
    expect(training()).toEqual(before)
    expect(change.delta).toBeLessThan(0)
    expect(store.get().elo.prob).toBe(800 + change.delta)
    expect(store.get().daily.done).toEqual(['prob'])
    expect(store.get().history).toHaveLength(1)
  })
  it('one wrong answer is training', () => {
    store.rate('prob', perf, { kind: 'daily', label: 'x' })
    expect(training()).toEqual({ sessions: 1, streak: 1, bestStreak: 1, energy: 80, days: [1] })
  })
  it('a mock with nothing answered is no session either', () => {
    const before = training()
    store.rateSections([{ skill: 'math', perf: { ...perf, activity: 'mock' }, item: { kind: 'test', label: 'm' } }], { mocks: { aptitude: 0 } }, false)
    expect(training()).toEqual(before)
    expect(store.get().mocks.aptitude).toBe(0)
  })
})

describe('a review sitting', () => {
  it('is one session from its first answer, however it ends', () => {
    const at = store.reviewSitting(null, 0, 1)
    store.nudge('prob', { activity: 'review', level: 1050, score: 1, questions: 1 }, 'Review · x', true)
    expect(store.reviewSitting(at, 1, 2)).toBe(at)
    store.reviewSitting(at, 2, 3)
    const s = store.get()
    expect(s.sessions).toBe(1)
    expect(Object.values(s.days)).toEqual([1])
    expect(s.trail.prob).toHaveLength(2)
    expect(s.history.map((h) => h.label)).toEqual(['Review · x', 'Review · 2/3'])
    // a reload keeps it, and the next sitting is another one
    expect(hydrate(JSON.stringify(s)).sessions).toBe(1)
    store.reviewSitting(null, 1, 1)
    expect(store.get().sessions).toBe(2)
  })
})

describe('learning progress', () => {
  it('counts each kind once and follows it from found to mastered', () => {
    let list = withMiss([], { item: q('a', 1), given: '2' }, 1)
    list = withMiss(list, { item: q('b', 1, 'm2'), given: 'skipped' }, 1)
    expect(learningProgress(list, 2)).toEqual({ found: 1, corrected: 0, mastered: 0, ready: 1 })
    const id = list.find((m) => m.item.from === 'm1')!.id
    list = settled(list, id, true, 10)
    expect(learningProgress(list, 11)).toEqual({ found: 1, corrected: 1, mastered: 0, ready: 0 })
    list = settled(list, id, true, 10 + DAY)
    expect(learningProgress(list, 11 + DAY)).toEqual({ found: 1, corrected: 1, mastered: 1, ready: 0 })
    // missed again after it was mastered
    list = withMiss(list, { item: q('a2', 1), given: '3' }, 20 + DAY)
    expect(learningProgress(list, 21 + DAY)).toEqual({ found: 1, corrected: 0, mastered: 0, ready: 1 })
  })
})

describe('the plan after a mock', () => {
  const mock = MOCKS.find((m) => m.id === 'aptitude')!
  const rec = (correct: number, wrong: number, misses: { from: string; given: string }[] = []) => ({
    correct,
    wrong,
    seen: correct + wrong,
    seconds: 60,
    misses: misses.map((m) => ({ item: q('x', 1, m.from), given: m.given })),
  })
  it('puts the weakest section first and sends the student to the lesson they missed most', () => {
    const plan = planFor(mock, [rec(10, 8, [...Array(5).fill({ from: 'firm-div', given: '3' }), { from: 'firm-add', given: '1' }]), rec(8, 2), rec(9, 1)])
    expect(plan.rows.map((r) => [r.id, r.pct])).toEqual([
      ['numerical', 40],
      ['sequences', 80],
      ['figures', 90],
    ])
    expect(plan.next!.to).toBe('/app/math?lesson=div-factors')
    expect(plan.next!.why).toMatch(/got wrong most there \(5\)/)
    expect(plan.rows[0].advice).toMatch(/8 wrong, 7 not answered.*method/)
  })
  it('of two kinds missed equally often, picks the easier lesson', () => {
    const plan = planFor(mock, [
      rec(5, 5, [
        { from: 'firm-div', given: '3' },
        { from: 'firm-add', given: '1' },
      ]),
      rec(10, 0),
      rec(10, 0),
    ])
    expect(plan.next).toMatchObject({ to: '/app/math?lesson=add-ltr', why: expect.stringMatching(/a kind you got wrong there/) })
  })
  it('keeps a section with hardly any answers out of the ranking', () => {
    const plan = planFor(mock, [rec(0, 1), rec(5, 5, [{ from: 'seq-none', given: '1' }]), rec(10, 0)])
    expect(plan.thin.map((r) => r.id)).toEqual(['numerical'])
    expect(plan.rows[0].id).toBe('sequences')
    expect(plan.next!.to).toBe('/app/patterns?course=numbers')
  })
  it('makes no plan out of skips, and none when nothing was weak', () => {
    const none = planFor(mock, [rec(0, 0), rec(1, 0), rec(0, 2)])
    expect(none).toMatchObject({ rows: [], next: null })
    expect(planFor(mock, [rec(25, 0), rec(10, 0), rec(10, 0)]).next).toBeNull()
  })
  it('every question a mock can ask leads to a real lesson', () => {
    for (const m of MOCKS)
      m.sections.forEach((s, k) => {
        const make = s.maker()
        for (let i = 0; i < 60; i++) {
          const item = make()
          const plan = planFor(
            m,
            m.sections.map((x, j) =>
              j === k
                ? { correct: 0, wrong: x.count, seen: x.count, seconds: 1, misses: [{ item, given: 'x' }] }
                : { correct: x.count, wrong: 0, seen: x.count, seconds: 1, misses: [] },
            ),
          )
          const url = new URL(plan.next!.to, 'http://x')
          expect(
            ALL.some((l) => l.id === url.searchParams.get('lesson')),
            item.from,
          ).toBe(true)
        }
      })
  })
})

describe('the daily set', () => {
  const day = utcDay()
  const perf = { activity: 'daily' as const, level: 800, score: 0, questions: 3 }
  it('pays its bonus for trying, not for skipping everything', () => {
    const skipped = store.rate('prob', perf, { kind: 'daily', label: 'x' }, {}, { day, part: 'prob' }, false)
    const tried = store.rate('math', perf, { kind: 'daily', label: 'x' }, {}, { day, part: 'math' }, true)
    expect(skipped.parts.some((p) => p.label === 'Daily challenge')).toBe(false)
    expect(tried.parts.some((p) => p.label === 'Daily challenge')).toBe(true)
    // both are finished: there is one go at each
    expect(store.get().daily.done).toEqual(['prob', 'math'])
  })
  it('keeps the questions a part was started with when the app changes mid-day', () => {
    const old = [q('old question 1', 1), q('old question 2', 2)]
    store.dailyAnswer(day, 'math', { given: '1', right: true }, old)
    // a later answer never swaps the saved questions
    store.dailyAnswer(day, 'math', { given: '9', right: false }, [q('new', 3)])
    const after = playedSet(day, hydrate(JSON.stringify(store.get())))
    const math = after.parts.find((p) => p.id === 'math')!
    expect(math.items.map((i) => i.text)).toEqual(['old question 1', 'old question 2'])
    expect(math.count).toBe(2)
    expect(after.parts.find((p) => p.id === 'prob')).toEqual(dailySet(day).parts.find((p) => p.id === 'prob'))
  })
  it('a save with answers but no questions still opens', () => {
    const s = hydrate(JSON.stringify({ daily: { day, done: [], answers: { math: [{ given: '1', right: true }] } } }))
    expect(playedSet(day, s)).toEqual(dailySet(day))
  })
})

describe('what went wrong', () => {
  const sum = (text: string, answer: number) => q(text, answer)
  it.each([
    ['78 + 54', 132, '122', /carry/i, false],
    ['78 + 54', 132, '131', /last digit.*8 \+ 4/i, true],
    ['78 + 54', 132, '24', /subtracted/i, false],
    ['63 − 28', 35, '45', /borrow/i, false],
    ['23 × 14', 322, '212', /cross parts/i, false],
    ['23 × 14', 322, '3220', /size/i, false],
    ['47²', 2209, '1649', /40 × 7 are missing/, false],
    ['204 ÷ 17', 12, '13', /13 × 17 = 221/, true],
    ['15% of 320', 48, '15', /percentage itself/i, false],
    ['15% of 320', 48, '272', /what is left/i, false],
    ['15% of 320', 48, '4.8', /size/i, false],
  ])('%s = %s, answered %s', (text, answer, given, say, guess) => {
    const d = diagnose(sum(text, answer), given)
    expect(d?.say).toMatch(say)
    expect(d?.guess).toBe(guess)
  })
  it('percentages one after another', () => {
    const m = ALL.find((x) => x.id === 'pct-chain')!
    for (let i = 0; i < 200; i++) {
      const it = made(m)
      const [a, b] = [...it.text.matchAll(/(\d+)%/g)].map((x) => Number(x[1]))
      expect(diagnose(it, String(100 + a - b))?.say, it.text).toMatch(/added and subtracted|Only the/)
      expect(diagnose(it, String(it.answer))).toBeNull()
    }
    const same = {
      ...made(m),
      ...{
        text: 'Up 20%, then down 20%: final value as a % of the start',
        answer: 96,
        traps: [
          { value: 100, say: 'a' },
          { value: 100, say: 'b' },
        ],
      },
    }
    // two different slips fit the same number, so it is offered as a guess
    expect(diagnose(same, '100')?.guess).toBe(true)
  })
  it('conditional probability, typed as a fraction or a decimal', () => {
    const it = build.given(40, 20, 15, 5)
    expect(diagnose(it, '5/40')?.say).toMatch(/whole club/)
    expect(diagnose(it, '0.333')?.say).toMatch(/wrong way round/)
    expect(diagnose(it, '1/4')).toBeNull()
    expect(diagnose(build.bayes(1, 90, 5), '0.9')?.say).toMatch(/catches a real case/)
    expect(diagnose(build.givenTotal(9, 'six'), '11/36')?.say).toMatch(/ignores the hint/)
  })
  it('says nothing when no rule fits, or there is no number to go on', () => {
    expect(diagnose(sum('78 + 54', 132), '11111')).toBeNull()
    expect(diagnose(sum('78 + 54', 132), 'skipped')).toBeNull()
    expect(diagnose(sum('78 + 54', 132), null)).toBeNull()
    expect(diagnose({ ...sum('x', 0), choices: ['a', 'b'] }, 1)).toBeNull()
  })
  it('never counts the right answer as a slip', () => {
    for (const m of ALL)
      for (let i = 0; i < 40; i++) {
        const it = made(m)
        for (const t of traps(it)) expect(Math.abs(t.value - it.answer), it.text).toBeGreaterThan(it.tol ?? 1e-6)
      }
  })
  it('reaches Alden with the latest attempt, not the first', () => {
    const it = sum('78 + 54', 132)
    const first = afterWrong(NO_TRIES, '11111')
    const second = afterWrong(first, '131')
    expect([solutionOpens(first), solutionOpens(second)]).toEqual([false, true])
    expect(tutorContext(it, second.latest).given).toBe('131')
    expect(tutorContext(it, '11111').slip).toBeUndefined()
    const ctx = tutorContext(it, '131')
    expect(builtIn(ctx, 'mistake')).toMatch(/You answered 131.*guess.*last digit/)
    const sent = validate(JSON.parse(JSON.stringify({ action: 'mistake', ...ctx })))!
    expect(sent.ctx.slip).toBe(ctx.slip)
    expect(messages(sent.ctx, 'mistake')[1].content).toContain('Likely slip')
    expect(validate({ action: 'mistake', ...ctx, slip: 'x'.repeat(401) })).toBeNull()
    // the app before this change sent no slip
    expect(validate({ action: 'why', question: 'q', given: '', answer: '1', steps: [] })).not.toBeNull()
  })
})

it('a timed round remembers the kind of each question, so a miss comes back as a fresh one', () => {
  for (const make of [roundMaker(), estimationRound(), sprintFigure])
    for (let i = 0; i < 20; i++) {
      const { from } = make()
      expect(
        ALL.some((m) => m.id === from),
        from,
      ).toBe(true)
    }
})

describe('the last two attempts', () => {
  it('says closer only when it is', () => {
    const it = q('78 + 54', 132)
    expect(compareTries(it, '11111', '131')).toMatch(/closer now: 1 away/)
    expect(compareTries(it, '131', '11111')).toBeNull()
    expect(compareTries(it, '131', '133')).toBeNull()
    expect(compareTries(it, '131', '131')).toMatch(/same answer/)
    expect(compareTries(it, null, '131')).toBeNull()
    expect(compareTries(it, 'skipped', '131')).toBeNull()
  })
  it('measures each kind of question its own way', () => {
    // a nearer last digit is no better than a far one
    expect(compareTries(q('Last digit of 7²⁰²⁵', 7), '1', '6')).toBeNull()
    expect(compareTries({ ...q('Which?', 2), choices: ['a', 'b', 'c'] }, 0, 1)).toBeNull()
    const guess = { ...q('How many?', 1000), within: 3 }
    expect(compareTries(guess, '1000000', '10000')).toMatch(/10 times out.*1,000 times/)
    expect(compareTries(guess, '10', '100000')).toBeNull()
    const tile = (n: number, fill: 'solid' | 'line', rot = 0) => ({ kind: 'shape' as const, shape: 'triangle' as const, n, rot, fill })
    const fig = { ...q('Which tile?', 0), options: [tile(2, 'solid'), tile(3, 'line', 90), tile(2, 'line')] }
    expect(compareTries(fig, 1, 2)).toMatch(/closer now: 1 detail off.*3 details/)
    expect(compareTries(fig, 2, 1)).toBeNull()
    const digits = { ...q('Type them back', 205649), study: { seconds: 3, style: 'digits' as const, lines: ['205649'] } }
    expect(compareTries(digits, '205694', '205648')).toMatch(/1 digit out/)
    expect(compareTries(digits, '105649', '200640')).toBeNull()
  })
  it('is told only with the solution open, and reaches the model', () => {
    const second = afterWrong(afterWrong(NO_TRIES, '11111'), '131')
    const ctx = tutorContext(q('78 + 54', 132), second.latest, second.before)
    expect(builtIn(ctx, 'why')).toContain('closer now')
    expect(builtIn(ctx, 'mistake')).not.toContain('closer now')
    const sent = validate(JSON.parse(JSON.stringify({ action: 'why', ...ctx })))!
    expect(messages(sent.ctx, 'why')[1].content).toContain('Progress between')
    expect(messages(sent.ctx, 'hint')[1].content).not.toContain('Progress between')
  })
})

describe('worked steps', () => {
  it('a product in a step really multiplies out', () => {
    const num = (s: string) =>
      s
        .split('/')
        .map(Number)
        .reduce((a, b) => a / b)
    const ids = ['p-no-replace', 'p-fair-price', 'p-and']
    let seen = 0
    for (const m of ALL.filter((x) => ids.includes(x.id)))
      for (let i = 0; i < 80; i++) {
        for (const s of made(m).steps) {
          const p = s.match(/([\d./]+) × ([\d./]+)(?: =)? ([=≈]? ?)([\d./]+)/)
          if (!p) continue
          seen++
          expect(Math.abs(num(p[1]) * num(p[2]) - num(p[4])), s).toBeLessThan(0.01)
        }
      }
    expect(seen).toBeGreaterThan(80)
  })
})

describe('nothing gives the answer away while the student is still trying', () => {
  it('finds it as a number of its own, not inside another', () => {
    const ctx = { question: '23 × 14', answer: '322' }
    expect(givesAnswer('So you get 322.', ctx)).toBe(true)
    expect(givesAnswer('Think of 3220 or 1.322 or 322/7', ctx)).toBe(false)
    expect(givesAnswer('That is -4 then', { question: 'change?', answer: '−4' })).toBe(true)
    expect(givesAnswer('It is 0.167', { question: 'P(six)?', answer: '1/6 ≈ 0.167' })).toBe(true)
    // the question already uses the number, so only a result counts
    const own = { question: 'Last digit of 2³, base 8', answer: '8' }
    expect(givesAnswer('Look at base 8 again', own)).toBe(false)
    expect(withoutAnswer('so it is 8', own)).toBe('so it is ?')
  })
  const dice = { question: 'You roll two fair dice. P(the total is 8)?', answer: '5/36 ≈ 0.139' }
  it.each([
    'The answer is 5/36.',
    'The probability is 0.139.',
    'The answer is 5 / 36.',
    'The answer is 5⁄36.',
    'The probability is 10/72.',
    'The probability is 13.89%.',
    'That is about 14%.',
    'Roughly 14 percent of the time.',
    'It happens five out of 36 times.',
    'It is five out of thirty-six.',
    'So 5 over 36, right?',
    'You want 5 ÷ 36 here.',
    'The decimal is 0.1389.',
    'Write \\frac{5}{36} and stop.',
  ])('catches 5/36 written as: %s', (text) => expect(givesAnswer(text, dice)).toBe(true))
  it.each([
    'Two dice give 36 equal outcomes.',
    'How many of the 36 pairs add up to 8?',
    'Compare it with 1/36 and 2/36.',
    'Your 4/36 misses a pair.',
    'One pair is 2 and 6. Which others work?',
    'It is less than 25%.',
  ])('lets an honest hint through: %s', (text) => expect(givesAnswer(text, dice)).toBe(false))
  it('reads whole numbers, estimates and percentages by value too', () => {
    const sum = { question: '78 + 54', answer: '132' }
    for (const t of ['It is 132.0', 'you get 264/2', '= 132']) expect(givesAnswer(t, sum), t).toBe(true)
    for (const t of ['Add 70 and 50 to get 120.', 'Try 264/2', 'What do 8 and 4 make?']) expect(givesAnswer(t, sum), t).toBe(false)
    expect(givesAnswer('That gives twelve.', { question: '204 ÷ 17', answer: '12' })).toBe(true)
    expect(givesAnswer('There is one step left.', { question: '17 − 16', answer: '1' })).toBe(false)
    expect(givesAnswer('About 2.4 million people.', { question: 'How many?', answer: '2,400,000' })).toBe(true)
    expect(givesAnswer('So 2400000 in all.', { question: 'How many?', answer: '2,400,000' })).toBe(true)
    expect(givesAnswer('The change is minus four.', { question: 'Change?', answer: '−4' })).toBe(true)
    const chain = { question: 'Up 20%, then down 20%: final value as a % of the start', answer: '96' }
    for (const t of ['It ends at 96%.', 'Multiply: 1.2 × 0.8 = 0.96']) expect(givesAnswer(t, chain), t).toBe(true)
    expect(givesAnswer('The second 20% is taken from 120, not 100.', chain)).toBe(false)
    // the question holds the same value, so only a result counts
    const coin = { question: 'P(heads) is 1/2. P(tails)?', answer: '1/2 ≈ 0.5' }
    expect(givesAnswer('Heads takes 1/2 of the whole.', coin)).toBe(false)
    expect(givesAnswer('so it is 50%', coin)).toBe(true)
  })
  it('in every course: no hint and no reply to a mistake holds the answer', () => {
    for (const m of ALL)
      for (let i = 0; i < 25; i++) {
        const it = made(m)
        if (it.study) continue
        const wrongs = [...traps(it).map((t) => String(t.value)), it.options || it.choices ? (it.answer === 0 ? 1 : 0) : String(it.answer + 1)]
        for (const w of wrongs) {
          const ctx = tutorContext(it, w)
          expect(givesAnswer(builtIn(ctx, 'mistake'), ctx), `${it.text} / ${w}`).toBe(false)
        }
        const ctx = tutorContext(it, null)
        for (let level = 1; level <= hintsIn(it.steps); level++) expect(givesAnswer(builtIn({ ...ctx, level }, 'hint'), ctx), it.text).toBe(false)
      }
  })
})

describe('Alden when the model is away or says too much', () => {
  const ctx = tutorContext(q('78 + 54', 132), '131')
  const ask = async (reply: () => Promise<unknown>, action: 'hint' | 'why' = 'hint') => {
    vi.resetModules()
    vi.stubEnv('VITE_TUTOR_URL', 'https://tutor.test')
    vi.stubGlobal('fetch', vi.fn(reply))
    const { askAlden } = await import('./alden')
    const out = await askAlden(ctx, action)
    vi.unstubAllEnvs()
    vi.unstubAllGlobals()
    return out
  }
  const ok = (text: string) => async () => ({ ok: true, status: 200, json: async () => ({ text }) })
  it('falls back to the checked steps and says so', async () => {
    for (const reply of [
      () => Promise.reject(new Error('offline')),
      async () => ({ ok: false, status: 502 }),
      async () => ({ ok: false, status: 429 }),
      ok(''),
    ]) {
      const r = await ask(reply)
      expect(r.source).toBe('builtin')
      expect(r.note).toBeTruthy()
      expect(r.text).toContain('Start here')
    }
  })
  it('holds back a hint that states the answer, but not an explanation that does', async () => {
    expect((await ask(ok('Easy: it is 132.'))).source).toBe('builtin')
    expect(await ask(ok('What do 8 and 4 make?'))).toEqual({ text: 'What do 8 and 4 make?', source: 'model' })
    expect((await ask(ok('The answer is 132 because of the carry.'), 'why')).source).toBe('model')
  })
})
