/**
 * What to practise after a mock assessment, worked out from that sitting alone by fixed rules.
 * A section with only a few answers says too little about a student, so it is named but never ranked.
 */
import type { SectionRecord } from './attempts'
import { findMethod } from './catalog'
import type { Zone } from './course'
import { COURSES } from './insights'
import { sectionPoints, type Mock, type Section } from './prep'

/** where each kind of section is trained */
const HOME: Record<string, string> = {
  numerical: '/app/math',
  sequences: '/app/patterns?course=numbers',
  probability: '/app/probability',
  figures: '/app/patterns',
}
/** the numerical-test questions belong to no course, so each points at the lesson that teaches its method */
const LESSON_FOR: Record<string, string> = {
  'firm-add': 'add-ltr',
  'firm-sub': 'sub-up',
  'firm-mul': 'cross',
  'firm-dec-mul': 'ltr-mul',
  'firm-div': 'div-factors',
  'firm-pct': 'pct-build',
}

export interface PlanRow {
  id: string
  name: string
  /** the section's score in per cent, the same number the report shows */
  pct: number
  right: number
  wrong: number
  /** skipped or not reached */
  left: number
  advice: string
}

export interface Plan {
  /** sections with enough answers to judge, weakest first */
  rows: PlanRow[]
  /** sections with too few answers */
  thin: PlanRow[]
  /** the one thing to do next, null when nothing was weak or nothing could be judged */
  next: { title: string; why: string; to: string } | null
}

const ZONES: Zone[] = ['easy', 'medium', 'hard', 'insane']

/** answers a section needs before its score means anything */
export const enoughFor = (count: number) => Math.max(3, Math.ceil(count * 0.2))

function advise(wrong: number, left: number) {
  if (wrong === 0 && left === 0) return 'Every question right.'
  if (wrong >= left) return `${wrong} wrong${left ? `, ${left} not answered` : ''}. Work on the method before the speed.`
  return `${left} not answered${wrong ? `, ${wrong} wrong` : ''}. Work on pace, starting with the kinds you find easy.`
}

/** the kind of question missed most in a section, wrong answers before skipped ones, with the lesson that teaches it */
function weakSpot(misses: SectionRecord['misses']) {
  for (const skipped of [false, true]) {
    const n = new Map<string, number>()
    for (const m of misses) {
      const id = m.item.from && (LESSON_FOR[m.item.from] ?? m.item.from)
      if (id && (m.given === 'skipped') === skipped) n.set(id, (n.get(id) ?? 0) + 1)
    }
    // of two kinds missed equally often, the easier lesson comes first
    const level = (id: string) => ZONES.indexOf(findMethod(id)?.method.zone ?? 'insane')
    for (const [id, times] of [...n].sort((a, b) => b[1] - a[1] || level(a[0]) - level(b[0]))) {
      const found = findMethod(id)
      const home = COURSES.find((c) => c.course === found?.course)
      if (found && home) return { title: found.method.title, times, skipped, to: `${home.path}${home.path.includes('?') ? '&' : '?'}lesson=${id}` }
    }
  }
  return null
}

export function planFor(mock: Pick<Mock, 'sections'>, results: SectionRecord[]): Plan {
  const row = (s: Section, r: SectionRecord): PlanRow => {
    const left = s.count - r.correct - r.wrong
    return {
      id: s.id,
      name: s.name,
      pct: Math.round((sectionPoints(s, r) / s.count) * 100),
      right: r.correct,
      wrong: r.wrong,
      left,
      advice: advise(r.wrong, left),
    }
  }
  const all = mock.sections.map((s, i) => ({
    row: row(s, results[i]),
    enough: results[i].correct + results[i].wrong >= enoughFor(s.count),
    misses: results[i].misses,
  }))
  const judged = all.filter((x) => x.enough).sort((a, b) => a.row.pct - b.row.pct || b.row.wrong - a.row.wrong)
  const weakest = judged[0]
  let next: Plan['next'] = null
  if (weakest && weakest.row.pct < 100) {
    const spot = weakSpot(weakest.misses)
    next = spot
      ? {
          title: spot.title,
          why: `${weakest.row.name} was your weakest section, and this is ${spot.times > 1 ? `the kind you ${spot.skipped ? 'skipped' : 'got wrong'} most there (${spot.times})` : `a kind you ${spot.skipped ? 'skipped' : 'got wrong'} there`}.`,
          to: spot.to,
        }
      : { title: weakest.row.name, why: `${weakest.row.name} was your weakest section.`, to: HOME[weakest.row.id] ?? '/app/math' }
  }
  return { rows: judged.map((x) => x.row), thin: all.filter((x) => !x.enough).map((x) => x.row), next }
}
