/**
 * Today's path through the app, worked out from saved progress by fixed rules, so every screen can say what
 * comes next. The order: choose a goal, fix what is due for review, the next lesson, today's set, then a battle.
 */
import { LESSON_PASS, currentLesson, passedCount } from './course'
import { DAILY_PARTS } from './daily'
import { COURSES } from './insights'
import { dailyDone, dayKey, utcDay, type GoalId, type HistoryItem, type State } from './store'

export type StepId = 'goal' | 'review' | 'lesson' | 'daily' | 'battle'

export interface Step {
  id: StepId
  title: string
  /** one line on why this step and what it involves */
  why: string
  to: string
  /** the button label */
  cta: string
  done: boolean
  /** a link to do more once it is done, such as the next lesson */
  more?: string
}

/** the course each goal starts in, by its name in COURSES */
const GOAL_COURSE: Record<GoalId, string> = { numerical: 'Quick maths', quant: 'Probability', abstract: 'Patterns · Figures', general: 'Quick maths' }

type Saved = Pick<State, 'goal' | 'lessons' | 'zoneTests' | 'history' | 'daily'>

/**
 * The course the path continues in, the goal's own until every lesson in it is passed. With several goals it is the
 * one with the fewest lessons passed, so the path moves between them.
 */
export function homeCourse(s: Saved) {
  const names = Array.isArray(s.goal) ? s.goal.map((g) => GOAL_COURSE[g]) : []
  const picked = COURSES.filter((c) => names.includes(c.name))
  const open = (picked.length ? picked : COURSES.slice(0, 1)).filter((c) => currentLesson(c.course, s))
  if (open.length) return open.reduce((a, b) => (passedCount(b.course, s) < passedCount(a.course, s) ? b : a))
  return COURSES.find((c) => currentLesson(c.course, s)) ?? picked[0] ?? COURSES[0]
}

const todays = (h: HistoryItem[], kind: HistoryItem['kind'], now: number) => h.find((x) => x.kind === kind && dayKey(new Date(x.t)) === dayKey(new Date(now)))
const today = (h: HistoryItem[], kind: HistoryItem['kind'], now: number) => !!todays(h, kind, now)
const link = (path: string, key: string, value: string) => `${path}${path.includes('?') ? '&' : '?'}${key}=${value}`

/** every step for today, in order, with which are done */
export function todayPath(s: Saved, wrongDue: number, now = Date.now()): Step[] {
  const steps: Step[] = []
  if (s.goal === null)
    steps.push({
      id: 'goal',
      title: 'Choose what you are training for',
      why: 'It picks your first lesson. You can change it any time.',
      to: '/app#goal',
      cta: 'Choose',
      done: false,
    })

  if (wrongDue > 0 || today(s.history, 'review', now))
    steps.push({
      id: 'review',
      title: wrongDue > 0 ? `Fix ${wrongDue} ${wrongDue === 1 ? 'mistake' : 'mistakes'}` : 'Mistakes fixed',
      why: wrongDue > 0 ? 'A short warm-up. Each one comes back as a new question of the same kind.' : 'Nothing else is due today.',
      to: '/app/review',
      cta: 'Start review',
      done: wrongDue === 0,
    })

  const home = homeCourse(s)
  const lesson = currentLesson(home.course, s)
  // a lesson done today names that lesson, with the next one as a link for more
  const did = todays(s.history, 'lesson', now)
  if (lesson || did) {
    const total = home.course.methods.length
    const passed = passedCount(home.course, s)
    steps.push({
      id: 'lesson',
      title: did ? `Lesson: ${did.label.split(' · ')[0]}` : `Lesson: ${lesson!.title}`,
      why: did
        ? !lesson
          ? 'Done today, and every lesson here is passed.'
          : did.label.startsWith(`${lesson.title} · `)
            ? `Tried today. ${LESSON_PASS} right first time passes it.`
            : `Done today. Up next on the path: ${lesson.title}.`
        : `${home.name}, ${passed} of ${total} passed. ${lesson!.idea}`,
      to: lesson ? link(home.path, 'lesson', lesson.id) : home.path,
      cta: passed === 0 ? 'Start lesson 1' : 'Start lesson',
      done: !!did,
      ...(did && lesson && { more: did.label.startsWith(`${lesson.title} · `) ? 'Try it again' : 'Next lesson' }),
    })
  }

  const done = dailyDone(s, utcDay(new Date(now)))
  const part = DAILY_PARTS.find((p) => !done.includes(p.id))
  steps.push({
    id: 'daily',
    title: "Today's set",
    why: `${done.length} of ${DAILY_PARTS.length} parts done. The same questions for every player, new at 00:00 UTC.`,
    to: part ? `/app/daily/${part.id}` : '/app/daily',
    cta: done.length ? 'Carry on' : 'Start the set',
    done: !part,
  })

  steps.push({
    id: 'battle',
    title: 'Race a bot',
    why: 'A short timed battle. The result moves the rating of the subject you pick.',
    to: '/app/battle',
    cta: 'Pick a battle',
    done: today(s.history, 'battle', now),
  })
  return steps
}

/** the first step not done yet, leaving out the one just finished, null once the day's path is complete */
export function nextStep(s: Saved, wrongDue: number, now = Date.now(), skip?: StepId): Step | null {
  return todayPath(s, wrongDue, now).find((x) => !x.done && x.id !== skip) ?? null
}
