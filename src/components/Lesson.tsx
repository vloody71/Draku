import { useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { LESSON_PASS, LESSON_SIZE, lessonState, zoneInfo, type Course, type Method } from '../lib/course'
import { eloDelta, store, useStore } from '../lib/store'
import MyDragon from './MyDragon'
import MethodCard from './MethodCard'
import Practice, { type PracticeResult } from './Practice'

interface Props {
  course: Course
  method: Method
  /** skip the explanation and go straight to the questions */
  startAt?: 'learn' | 'practice'
  onExit: () => void
  onOpen: (m: Method) => void
}

/** One node of the path: learn the method, three guided questions, seven on your own. */
export default function Lesson({ course, method, startAt = 'learn', onExit, onOpen }: Props) {
  const s = useStore()
  const [phase, setPhase] = useState<'learn' | 'practice' | 'done'>(startAt)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(PracticeResult & { delta: number }) | null>(null)
  const zone = zoneInfo(course, method.zone)

  function finish(r: PracticeResult) {
    const cur = store.get()
    const prev = cur.lessons[method.id]
    const passed = r.correct >= LESSON_PASS
    const delta = eloDelta(cur.elo[course.skill], zone.rating, r.correct / LESSON_SIZE, 16)
    store.record(
      course.skill,
      delta,
      { kind: 'lesson', label: `${method.title} · ${r.correct}/${LESSON_SIZE}` },
      {
        lessons: {
          ...cur.lessons,
          [method.id]: {
            runs: (prev?.runs ?? 0) + 1,
            best: Math.max(prev?.best ?? 0, r.correct),
            bestTime: passed ? Math.min(prev?.bestTime ?? Infinity, r.seconds) : (prev?.bestTime ?? null),
          },
        },
      },
    )
    if (course.skill === 'math' || course.skill === 'patterns' || course.skill === 'memory') store.markDaily(course.skill)
    setResult({ ...r, delta })
    setPhase('done')
  }

  const next = course.methods[course.methods.indexOf(method) + 1]
  const nextOpen = next && lessonState(course, next, s) !== 'locked'
  const passed = result && result.correct >= LESSON_PASS

  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to the path
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">{zone.name}</span>
          <span className="tag tag--coral num">{zone.rating}</span>
        </div>
        <h2 className="lesson__title">{method.title}</h2>

        {phase === 'learn' && <MethodCard method={method} cta="Start the questions" onPractise={() => setPhase('practice')} />}

        {phase === 'practice' && <Practice key={run} make={method.make} count={LESSON_SIZE} guided={3} onMiss="explain" hint={course.entryHint} onDone={finish} />}

        {phase === 'done' && result && (
          <div className="sprint__done">
            <MyDragon size={96} cheer={!!passed} />
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{LESSON_SIZE}
              </b>
              right first time
            </p>
            <p className="muted">
              {passed
                ? `Lesson passed in ${result.seconds}s.`
                : `You need ${LESSON_PASS} to pass. The steps are there to be used: go again.`}
            </p>
            <p className={`delta ${result.delta >= 0 ? 'delta--up' : 'delta--down'}`}>
              Rating <b className="num">{result.delta >= 0 ? `+${result.delta}` : result.delta}</b>
            </p>
            <div className="arena__again">
              {passed && nextOpen && (
                <button className="btn btn--coral" onClick={() => onOpen(next)}>
                  Next: {next.title} <ArrowRight size={16} />
                </button>
              )}
              <button
                className={`btn ${passed ? 'btn--ghost' : 'btn--coral'}`}
                onClick={() => {
                  setRun(run + 1)
                  setPhase('practice')
                }}
              >
                <RotateCcw size={16} /> Go again
              </button>
              <button className="btn btn--ghost" onClick={() => setPhase('learn')}>
                Review the method
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
