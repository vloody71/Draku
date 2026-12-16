import { useMemo, useState } from 'react'
import { useScrollTop } from '../lib/scroll'
import { ArrowLeft, Briefcase, RotateCcw } from 'lucide-react'
import CoursePage from '../components/CoursePage'
import MissReview from '../components/MissReview'
import Practice, { type PracticeResult } from '../components/Practice'
import { PROB, roundMaker } from '../lib/prob'
import { store, useStore } from '../lib/store'

const ROUND = { count: 8, seconds: 600, rating: 1450 }

/** 8 hard and insane questions on a 10 minute clock, one try each */
function InterviewRound({ onExit }: { onExit: () => void }) {
  const [run, setRun] = useState(0)
  const [result, setResult] = useState<(PracticeResult & { delta: number }) | null>(null)
  useScrollTop(!!result)
  // a new shuffled deck of methods for every run
  const make = useMemo(() => roundMaker(), [run]) // eslint-disable-line react-hooks/exhaustive-deps

  function finish(r: PracticeResult) {
    const cur = store.get()
    const { delta } = store.rate(
      'prob',
      { activity: 'sprint', level: ROUND.rating, score: r.correct / ROUND.count, questions: ROUND.count },
      { kind: 'test', label: `Interview round · ${r.correct}/${ROUND.count}` },
      { bestRound: Math.max(cur.bestRound ?? 0, r.correct) },
      null,
      r.correct + r.wrong > 0,
    )
    setResult({ ...r, delta })
  }

  return (
    <div className="page page--narrow">
      <button className="link" onClick={onExit}>
        <ArrowLeft size={15} /> Back to training
      </button>
      <div className="card card--play lesson">
        <div className="pz__head">
          <span className="tag">Interview round</span>
          <span className="tag tag--coral num">8 in 10:00</span>
        </div>
        {!result ? (
          <Practice key={run} make={make} count={ROUND.count} seconds={ROUND.seconds} onMiss="skip" hint={PROB.entryHint} onDone={finish} />
        ) : (
          <div className="sprint__done">
            <p className="sprint__score">
              <b className="num">
                {result.correct}/{ROUND.count}
              </b>
              in {result.seconds}s
            </p>
            <p className="muted">Every question here has a lesson on the path that shows the idea behind it.</p>
            <p className={`delta ${result.delta >= 0 ? 'delta--up' : 'delta--down'}`}>
              Rating <b className="num">{result.delta >= 0 ? `+${result.delta}` : result.delta}</b>
            </p>
            <MissReview misses={result.misses} />
            <div className="arena__again">
              <button
                className="btn btn--coral"
                onClick={() => {
                  setResult(null)
                  setRun(run + 1)
                }}
              >
                <RotateCcw size={16} /> Another round
              </button>
              <button className="btn btn--ghost" onClick={onExit}>
                Back to training
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function ProbabilityPage() {
  const s = useStore()
  const [round, setRound] = useState(false)

  return (
    <CoursePage
      course={PROB}
      title="Probability"
      overlay={round ? <InterviewRound onExit={() => setRound(false)} /> : null}
      stats={[{ value: s.bestRound === null ? '—' : `${s.bestRound}/${ROUND.count}`, label: 'best interview round' }]}
      training={
        <div className="cols">
          <div className="card tile">
            <Briefcase size={22} className="coral" />
            <h3>Interview round: 8 questions, 10 minutes</h3>
            <p className="muted">
              Expected values, conditional probability, waiting times and the classic brainteasers, mixed. No hints and one try
              each, the way it goes in the room.
            </p>
            <p className="fine">
              Standard problem types that quant and trading interviews are known for, with our own numbers. They are not any firm’s
              actual questions.
            </p>
            <button className="btn btn--coral" onClick={() => setRound(true)}>
              Start the round
            </button>
          </div>
          <div className="card tile">
            <h3>How to use this</h3>
            <p className="muted">
              After a round, find the idea behind each question you missed in the Methods tab and step through a worked example
              before you try again.
            </p>
          </div>
        </div>
      }
    />
  )
}
