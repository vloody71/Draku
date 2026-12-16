import { useState } from 'react'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { LESSON_PASS, LESSON_SIZE, lessonDone, lessonState, made, zoneInfo, type Course, type Method } from '../lib/course'
import { useTutorFocus } from '../lib/focus'
import { parFor } from '../lib/path'
import type { Change } from '../lib/rating'
import { useScrollTop } from '../lib/scroll'
import { store, useStore } from '../lib/store'
import MyDragon from './MyDragon'
import MethodCard from './MethodCard'
import Practice, { type PracticeResult } from './Practice'
import RatingChange from './path/RatingChange'
import SessionReview from './review/SessionReview'

interface Props {
  course: Course
  method: Method
  /** skip the explanation and go straight to the questions */
  startAt?: 'learn' | 'practice'
  onExit: () => void
  onOpen: (m: Method) => void
  /** what to offer after a pass, defaults to the next lesson in the course */
  next?: { title: string; go: () => void } | null
}

/** one node of the path, learn the method then three guided questions and seven on your own */
export default function Lesson({ course, method, startAt = 'learn', onExit, onOpen, next }: Props) {
  const s = useStore()
  const [phase, setPhase] = useState<'learn' | 'practice' | 'done'>(startAt)
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(PracticeResult & { change: Change }) | null>(null)
  const zone = zoneInfo(course, method.zone)
  // every phase starts at the top (questions, result, the method again)
  useScrollTop(`${phase}${run}`)
  // on the method screen Alden can explain the method or show an example, the questions register themselves
  useTutorFocus(phase === 'learn' ? { key: `learn:${method.id}`, where: `Lesson · ${method.title}`, method } : null)

  function finish(r: PracticeResult) {
    const cur = store.get()
    const prev = cur.lessons[method.id]
    const passed = r.correct >= LESSON_PASS
    const change = store.rate(
      course.skill,
      {
        activity: 'lesson',
        level: zone.rating,
        score: r.correct / LESSON_SIZE,
        questions: LESSON_SIZE,
        seconds: r.seconds,
        par: parFor(course, method.zone, LESSON_SIZE, true),
        helps: r.helps ?? 0,
        newTheory: passed && !lessonDone(method.id, cur),
        repeats: prev?.runs ?? 0,
      },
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
    setResult({ ...r, change })
    setPhase('done')
  }

  const after = course.methods[course.methods.indexOf(method) + 1]
  const go = next !== undefined ? next : after && lessonState(course, after, s) !== 'locked' ? { title: after.title, go: () => onOpen(after) } : null
  const passed = result && result.correct >= LESSON_PASS

  return (
    <div className={`page page--narrow cpage sk-${course.skill}`}>
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to the path
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag tag--skill">{zone.name} · lesson</span>
          <span className="tag num">{zone.rating}</span>
        </div>
        <h2 className="lesson__title">{method.title}</h2>

        {phase === 'learn' && <MethodCard method={method} cta="Start the questions" onPractise={() => setPhase('practice')} />}

        {phase === 'practice' && (
          <Practice
            key={run}
            make={() => made(method)}
            count={LESSON_SIZE}
            guided={3}
            onMiss="explain"
            hint={course.entryHint}
            where={`Lesson · ${method.title}`}
            onDone={finish}
          />
        )}

        {phase === 'done' && result && (
          <div className="sprint__done">
            <MyDragon size={96} cheer={!!passed} />
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{LESSON_SIZE}
              </b>
              right first time
            </p>
            <p className="muted">{passed ? `Lesson passed in ${result.seconds}s.` : `You need ${LESSON_PASS} to pass. Use the steps and go again.`}</p>
            <RatingChange change={result.change} />
            <SessionReview
              log={result.log}
              seconds={result.seconds}
              par={parFor(course, method.zone, LESSON_SIZE, true) / LESSON_SIZE}
              step="lesson"
              showNext={!(passed && go)}
            />
            <div className="arena__again">
              {passed && go && (
                <button className="btn btn--skill" onClick={go.go}>
                  Next: {go.title} <ArrowRight size={16} />
                </button>
              )}
              <button
                className={`btn ${passed ? 'btn--ghost' : 'btn--skill'}`}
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
