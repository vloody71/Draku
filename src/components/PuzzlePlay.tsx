import { useState, type ReactNode } from 'react'
import { Check, Lightbulb, X } from 'lucide-react'
import type { Puzzle } from '../lib/puzzles'
import { AldenMark } from './Alden'
import Ferry from './Ferry'
import Jugs from './Jugs'
import VideoSlot from './VideoSlot'

interface Props {
  puzzle: Puzzle
  /** fired on the first answer only (or when the lab is solved); `picked` is the option chosen, when there were options */
  onResult?: (correct: boolean, picked?: number) => void
  showVideo?: boolean
  footer?: ReactNode
}

/** Hints here are Alden's, like every other explanation in the app; the dragon reacts, the mentor teaches. */
export default function PuzzlePlay({ puzzle, onResult, showVideo = true, footer }: Props) {
  const [picked, setPicked] = useState<number | null>(null)
  const [hints, setHints] = useState(0)
  const [labDone, setLabDone] = useState(false)
  /** labs only: the player asked for the solution, which counts as a miss and keeps the path moving */
  const [gaveUp, setGaveUp] = useState(false)
  const answered = picked !== null
  const correct = picked === puzzle.answer

  function choose(i: number) {
    if (answered) return
    setPicked(i)
    onResult?.(i === puzzle.answer, i)
  }

  function labSolved() {
    if (!labDone) onResult?.(true)
    setLabDone(true)
  }

  return (
    <div className="pz">
      <div className="pz__head">
        <span className="tag">{puzzle.tag}</span>
        <span className="tag tag--coral num">{puzzle.rating}</span>
      </div>
      <h3 className="pz__title">{puzzle.title}</h3>
      <div className="pz__prompt">{puzzle.prompt}</div>

      {puzzle.lab === 'ferry' ? (
        <Ferry onSolved={labSolved} />
      ) : puzzle.lab === 'jugs' ? (
        <Jugs onSolved={labSolved} />
      ) : (
        <div className="pz__options">
          {puzzle.options?.map((o, i) => {
            const state = !answered ? '' : i === puzzle.answer ? 'is-right' : i === picked ? 'is-wrong' : 'is-dim'
            return (
              <button key={o} className={`pz__opt ${state}`} onClick={() => choose(i)} disabled={answered}>
                <span className="num">{o}</span>
                {answered && i === puzzle.answer && <Check size={16} />}
                {answered && i === picked && i !== puzzle.answer && <X size={16} />}
              </button>
            )
          })}
        </div>
      )}

      {puzzle.lab && gaveUp && !labDone && (
        <div className="pz__after">
          <p className="pz__result is-wrong" role="status">
            Counted as a miss. Here is one way through; try it above, replays are free.
          </p>
          <ol className="xp-steps">
            {puzzle.solution?.map((line) => (
              <li key={line} className="is-on">
                {line}
              </li>
            ))}
          </ol>
        </div>
      )}

      {!answered && !labDone && !gaveUp && (
        <div className="pz__hints">
          {puzzle.hints.slice(0, hints).map((h) => (
            <p key={h} className="pz__hint">
              <AldenMark size={18} /> {h}
            </p>
          ))}
          {hints > 0 && <p className="fine">Alden’s hints for this puzzle are written in advance, not generated.</p>}
          {hints < puzzle.hints.length && (
            <button className="link" onClick={() => setHints(hints + 1)}>
              <Lightbulb size={14} /> {hints === 0 ? 'Ask Alden for a hint' : 'Another hint'}
            </button>
          )}
          {puzzle.lab && onResult && (
            <button
              className="link"
              onClick={() => {
                setGaveUp(true)
                onResult(false)
              }}
            >
              Give up and see the solution
            </button>
          )}
        </div>
      )}

      {answered && (
        <div className="pz__after">
          <p className={`pz__result ${correct ? 'is-right' : 'is-wrong'}`} role="status">
            {correct ? 'Correct.' : 'Not this time.'} {puzzle.explain ? 'Now poke it until it is obvious:' : 'Here is the reasoning, step by step:'}
          </p>
          {puzzle.explain?.()}
          {!puzzle.explain && puzzle.solution && (
            <ol className="xp-steps">
              {puzzle.solution.map((line) => (
                <li key={line} className="is-on">
                  {line}
                </li>
              ))}
            </ol>
          )}
          {showVideo && <VideoSlot title={puzzle.title} />}
        </div>
      )}
      {(answered || labDone || gaveUp) && footer}
    </div>
  )
}
