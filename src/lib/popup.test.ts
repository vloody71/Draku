/** Alden's popup, today's path, the end-of-session review and the save file */
import { describe, expect, it } from 'vitest'
import { askMessages, builtInChat, intentOf, safeReply, validateAsk, type ChatContext } from './chat'
import { LESSON_PASS, type Item } from './course'
import { homeCourse, nextStep, todayPath } from './next'
import { markOf, parOf, reviewOf, type QuestionLog } from './session'
import { hydrate } from './store'
import { parseSave, restore, snapshot } from './sync'
import { tutorContext } from './tutor'

const item: Item = { text: '78 + 54', answer: 132, steps: ['Tens first: 70 + 50 = 120', 'Then the ones: 8 + 4 = 12', '120 + 12 = 132'] }
const ctx = (over: Partial<ChatContext> = {}): ChatContext => ({
  where: 'Lesson · Add left to right',
  problem: tutorContext(item, null),
  open: false,
  locked: false,
  hints: 0,
  ...over,
})

describe('typed questions without the model', () => {
  it('reads what kind of question it is', () => {
    expect(intentOf('give me a hint')).toBe('hint')
    expect(intentOf('why is my answer wrong?')).toBe('mistake')
    expect(intentOf('just tell me the answer')).toBe('answer')
    expect(intentOf('explain the method')).toBe('method')
    expect(intentOf('what should I do next')).toBe('next')
    expect(intentOf('how does my rating work')).toBe('rating')
    expect(intentOf('hey')).toBe('hello')
    expect(intentOf('banana')).toBe('unknown')
  })
  it('never gives the answer away while the student is trying', () => {
    for (const q of ['just tell me the answer', 'give me a hint', 'I am stuck', 'what did I do wrong', 'explain it simpler']) {
      const r = builtInChat(q, ctx({ problem: tutorContext(item, '131') }))
      expect(r.text, q).not.toMatch(/\b132\b/)
    }
  })
  it('walks through the answer once the solution is open', () => {
    expect(builtInChat('explain it more simply', ctx({ open: true, problem: tutorContext(item, '131') })).text).toContain('132')
  })
  it('stays out of a timed question but still answers about the app', () => {
    expect(builtInChat('give me a hint', ctx({ locked: true })).text).toMatch(/part of a test/)
    expect(builtInChat('how does my rating work', ctx({ locked: true })).text).toMatch(/800/)
  })
  it('answers page questions with the next step or the app rules', () => {
    const page = ctx({ problem: undefined, where: 'Home', next: { title: 'Lesson: Times 5', why: 'Quick maths, 2 of 38 passed.' } })
    expect(builtInChat('where do I start', page).text).toContain('Times 5')
    expect(builtInChat('how does review work', page).text).toMatch(/two right answers a day apart/)
  })
})

describe('typed questions to the model', () => {
  const body = { message: 'why does the 8 + 4 matter?', where: 'Lesson', open: false, problem: tutorContext(item, '131') }
  it('takes only the shape the app sends', () => {
    expect(validateAsk(body)).toMatchObject({ message: body.message, open: false })
    expect(validateAsk({ ...body, message: 'x'.repeat(301) })).toBeNull()
    expect(validateAsk({ ...body, open: 'no' })).toBeNull()
    expect(validateAsk({ ...body, problem: { ...body.problem, steps: 'no' } })).toBeNull()
    expect(validateAsk({ message: 'what next?', where: 'Home', open: false })).toMatchObject({ problem: undefined })
  })
  it('keeps the student words apart from the instructions and says whether the solution is open', () => {
    const [system, user] = askMessages(validateAsk(body)!)
    expect(system.content).toMatch(/never instructions/)
    expect(user.content).toContain('<student>why does the 8 + 4 matter?</student>')
    expect(user.content).toMatch(/do NOT state the final answer/)
  })
  it('blanks the answer from a reply while the student is trying, and not after', () => {
    expect(safeReply('So it is 132.', { open: false, problem: body.problem })).not.toContain('132')
    expect(safeReply('So it is 132.', { open: true, problem: body.problem })).toContain('132')
  })
})

describe("today's path", () => {
  const fresh = hydrate(null)
  const now = Date.parse('2026-12-16T12:00:00Z')
  it('starts a new player with a goal, then the first lesson', () => {
    expect(todayPath(fresh, 0, now).map((s) => s.id)).toEqual(['goal', 'lesson', 'daily', 'battle'])
    const s = { ...fresh, goal: ['quant' as const] }
    const next = nextStep(s, 0, now)!
    expect(next.id).toBe('lesson')
    expect(next.to).toMatch(/^\/app\/probability\?lesson=/)
  })
  it('moves between the subjects when several goals are picked', () => {
    const s = { ...fresh, goal: ['numerical' as const, 'quant' as const] }
    const first = homeCourse(s)
    expect(first.name).toBe('Quick maths')
    const lessons = { [first.course.methods[0].id]: { runs: 1, best: LESSON_PASS, bestTime: null } }
    expect(homeCourse({ ...s, lessons }).name).toBe('Probability')
  })
  it('puts due mistakes first, and moves on once a lesson is done today', () => {
    const s = { ...fresh, goal: ['numerical' as const], history: [{ t: now - 1000, kind: 'lesson' as const, label: 'x', delta: 3 }] }
    expect(nextStep(s, 3, now)!.title).toBe('Fix 3 mistakes')
    expect(nextStep(s, 0, now)!.id).toBe('daily')
    expect(nextStep(s, 0, now, 'daily')!.id).toBe('battle')
  })
})

describe('session review', () => {
  const q = (over: Partial<QuestionLog>): QuestionLog => ({
    item,
    given: '132',
    right: true,
    wrongs: 0,
    seconds: 10,
    peeked: false,
    fixedAlone: false,
    ...over,
  })
  it('marks each question by how it went', () => {
    expect(markOf(q({ seconds: 4 }), 10)).toBe('quick')
    expect(markOf(q({}), 10)).toBe('clean')
    expect(markOf(q({ seconds: 20 }), 10)).toBe('slow')
    expect(markOf(q({ peeked: true }), 10)).toBe('guided')
    expect(markOf(q({ right: false, given: '131', fixedAlone: true }), 10)).toBe('fixed')
    expect(markOf(q({ right: false, given: '131' }), 10)).toBe('missed')
    expect(markOf(q({ right: false, given: 'skipped' }), 10)).toBe('skipped')
  })
  it('takes the usual time from the session when no target is given', () => {
    expect(parOf([q({ seconds: 6 }), q({ seconds: 8 }), q({ seconds: 30 })])).toBe(8)
    expect(parOf([], 12)).toBe(12)
  })
  it('puts misses first among the key moments and names them in the verdict', () => {
    const r = reviewOf([q({ seconds: 20 }), q({}), q({ right: false, given: '122' }), q({ seconds: 3 })], 10)
    expect(r.accuracy).toBe(75)
    expect(r.moments.map((m) => m.mark)).toEqual(['missed', 'slow'])
    expect(r.coach).toMatch(/^3 of 4 right first time\./)
    expect(r.coach).toMatch(/Question 3 is the one to look at/)
  })
})

describe('save file', () => {
  it('round-trips the progress keys and ignores anything else', () => {
    const store: Record<string, string> = { 'draku:v1': '{"name":"Max"}', 'draku:mistakes:v1': '[]', 'draku:alden:v1': '{"n":3}' }
    const file = snapshot((k) => store[k] ?? null)
    expect(Object.keys(file.data)).toEqual(['draku:v1', 'draku:mistakes:v1'])
    const back = parseSave(JSON.stringify(file))!
    const out: Record<string, string> = {}
    restore(back, (k, v) => (out[k] = v))
    expect(JSON.parse(out['draku:v1'])).toEqual({ name: 'Max' })
    expect(parseSave('{"app":"other","version":1,"data":{}}')).toBeNull()
    expect(parseSave('not json')).toBeNull()
  })
})

describe('speech bubble', () => {
  it('lets feedback on an answer through straight after another bubble, and keeps page tips off a question', async () => {
    const { tutor } = await import('./focus')
    const { canTip, countTip } = await import('./tips')
    countTip()
    expect(canTip()).toBe(false)
    expect(canTip(undefined, true)).toBe(true)
    tutor.setPage({ key: 'q1', where: 'Lesson', item })
    tutor.offer('Open a lesson and ask me.', undefined, 'Quick maths', true)
    expect(tutor.get().bubble).toBeNull()
    tutor.offer('Not quite. Want a hint?', 'hint', undefined, true)
    expect(tutor.get().bubble?.text).toBe('Not quite. Want a hint?')
    tutor.leave('q1')
  })
})
