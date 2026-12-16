import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, Lightbulb } from 'lucide-react'
import { isRight, nextItem, parseAnswer, type Item, type Miss } from '../lib/course'
import { addMistake } from '../lib/mistakes'
import Alden from './Alden'
import FigureView, { TileView } from './FigureView'
import StudyView from './StudyView'

export interface PracticeResult {
  /** answered correctly on the first try */
  correct: number
  wrong: number
  /** questions reached before the end (all of them unless the clock ran out) */
  seen: number
  seconds: number
  /** first wrong answer to each question that was missed */
  misses: Miss[]
  /** help asked for after a miss, meaning Alden's hints and solutions opened by hand (the free steps of a guided question do not count) */
  helps?: number
}

interface Props {
  /** where fresh questions come from, unused when `items` is given */
  make?: () => Item
  /** a fixed list to play in order instead of fresh questions (the daily set) */
  items?: Item[]
  /** with `items`, the question to start on when the list was left part-way */
  start?: number
  /** the first answer to each question the moment it is given, whether it was right and what was given ('skipped' for a skip) */
  onAnswer?: (index: number, right: boolean, given: string | number) => void
  count: number
  /** optional time limit for the whole set */
  seconds?: number
  /** the first N questions offer "Show the steps" for free */
  guided?: number
  /** after a miss, show the steps and ask again (lessons) or move straight on (tests) */
  onMiss: 'explain' | 'skip'
  /** shown under the answer box, e.g. accepted formats */
  hint?: string
  /** save misses to the mistake bank, off inside the review itself */
  bank?: boolean
  onDone: (r: PracticeResult) => void
}

/** wrong answers to one lesson question before its solution opens by itself */
const TRIES = 2

/** a set of questions with typed answers (Enter submits, so a wrong answer is a real miss) or a tile to pick for figures */
export default function Practice({ make, items, start = 0, onAnswer, count, seconds, guided = 0, onMiss, hint, bank = true, onDone }: Props) {
  const [idx, setIdx] = useState(items ? start : 0)
  const [item, setItem] = useState<Item>(() => (items ? items[start] : make!()))
  const [value, setValue] = useState('')
  const [missed, setMissed] = useState(false)
  /** wrong answers to the question on screen, the solution opens by itself at TRIES */
  const [wrongs, setWrongs] = useState(0)
  /** wrong tiles already tried on this figure */
  const [tried, setTried] = useState<number[]>([])
  /** memory questions start with the material on screen, the question comes once it is hidden */
  const [studying, setStudying] = useState(() => !!item.study)
  const [steps, setSteps] = useState(false)
  const [shake, setShake] = useState(0)
  /** the first wrong answer to the question on screen, for the mentor */
  const [given, setGiven] = useState<string | number | null>(null)
  const [left, setLeft] = useState(seconds ?? 0)
  const tally = useRef({ correct: 0, wrong: 0, seen: 1, start: 0, over: false, misses: [] as Miss[], helps: 0 })
  const input = useRef<HTMLInputElement>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })

  function finish() {
    const t = tally.current
    if (t.over) return
    t.over = true
    done.current({ correct: t.correct, wrong: t.wrong, seen: t.seen, seconds: Math.round((performance.now() - t.start) / 1000), misses: t.misses, helps: t.helps })
  }

  useEffect(() => {
    tally.current.start = performance.now()
  }, [])

  useEffect(() => {
    input.current?.focus()
  }, [idx, studying])

  useEffect(() => {
    if (!studying || !item.study) return
    const id = setTimeout(() => setStudying(false), item.study.seconds * 1000)
    return () => clearTimeout(id)
  }, [studying, item])

  useEffect(() => {
    if (!seconds) return
    const end = performance.now() + seconds * 1000
    const id = setInterval(() => {
      const ms = end - performance.now()
      setLeft(Math.max(0, ms / 1000))
      if (ms <= 0) {
        clearInterval(id)
        finish()
      }
    }, 200)
    return () => clearInterval(id)
  }, [seconds])

  function advance() {
    if (idx + 1 >= count) return finish()
    tally.current.seen += 1
    const next = items ? items[idx + 1] : nextItem(make!, item)
    setIdx(idx + 1)
    setItem(next)
    setStudying(!!next.study)
    setValue('')
    setMissed(false)
    setWrongs(0)
    setGiven(null)
    setSteps(false)
    setTried([])
  }

  /** record a wrong or skipped answer for the review, and in the mistake bank when `bank` is set */
  function miss(m: Miss) {
    tally.current.misses.push(m)
    if (bank) addMistake(m)
  }

  /** timed tests only, leaves the question unanswered at no cost and it still shows up in the review */
  function skip() {
    onAnswer?.(idx, false, 'skipped')
    miss({ item, given: 'skipped' })
    advance()
  }

  function choose(i: number) {
    if (tried.includes(i)) return
    if (i === item.answer) {
      if (!missed) {
        tally.current.correct += 1
        onAnswer?.(idx, true, i)
      }
      return advance()
    }
    if (!missed) {
      tally.current.wrong += 1
      onAnswer?.(idx, false, i)
      miss({ item, given: i })
      setGiven(i)
    }
    if (onMiss === 'skip') return advance()
    wrongAgain()
    setTried([...tried, i])
  }

  /** a wrong answer in a lesson, the first leaves the solution closed so the student can try again and the second opens it */
  function wrongAgain() {
    setMissed(true)
    if (wrongs + 1 >= TRIES) setSteps(true)
    setWrongs(wrongs + 1)
    setShake((s) => s + 1)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (parseAnswer(value) === null) return
    if (isRight(value, item)) {
      if (!missed) {
        tally.current.correct += 1
        onAnswer?.(idx, true, value)
      }
      return advance()
    }
    if (!missed) {
      tally.current.wrong += 1
      onAnswer?.(idx, false, value)
      miss({ item, given: value })
      setGiven(value)
    }
    if (onMiss === 'skip') return advance()
    wrongAgain()
    setValue('')
  }

  // the steps of a memory question give the answer away, so they only open after a miss
  const canPeek = item.steps.length > 0 && ((idx < guided && !item.study) || missed)
  const pickable = item.options ?? item.choices
  /** missed with the solution still closed, the student is trying again */
  const trying = missed && !steps
  const missLine = trying
    ? item.study
      ? 'Not quite. Try once more from memory, or look at it again.'
      : pickable
        ? 'Not that one. Have another go, or ask Alden for a hint.'
        : 'Not quite. Have another go, or ask Alden for a hint.'
    : item.study
      ? 'Here it is again, with the technique.'
      : pickable
        ? 'Follow the steps, then pick the right one.'
        : 'Follow the steps, then type the answer.'

  return (
    <div className="prac">
      <div className="sprint__top">
        <span className="chip">
          Question{' '}
          <b className="num">
            {idx + 1}/{count}
          </b>
        </span>
        {seconds ? (
          <span className={`chip ${left < 20 ? 'chip--hot' : ''}`}>
            <b className="num">
              {Math.floor(left / 60)}:{String(Math.floor(left % 60)).padStart(2, '0')}
            </b>
          </span>
        ) : (
          idx < guided && !item.study && <span className="tag tag--coral">Guided</span>
        )}
      </div>
      <div className="sprint__clock">
        <span style={{ transform: `scaleX(${idx / count})` }} />
      </div>

      {studying && item.study ? (
        <div key={`s${idx}`} className="prac__study">
          <p className="sprint__kicker">
            <Eye size={14} /> Memorise this
          </p>
          <StudyView study={item.study} />
          <div className="study__clock" style={{ ['--t' as string]: `${item.study.seconds}s` }}>
            <span />
          </div>
          <button className="btn btn--ghost btn--sm" onClick={() => setStudying(false)}>
            I have it
          </button>
        </div>
      ) : (
        <>
      <p key={idx} className={`sprint__problem prac__problem num ${item.text.length > 24 || item.study ? 'is-long' : ''} ${item.study ? 'is-ask' : ''}`}>
        {item.text}
      </p>

      {item.figure && <FigureView key={`f${idx}`} figure={item.figure} />}
      {item.options ? (
        <div className={`fig-options ${item.study ? 'fig-options--big' : ''}`} role="group" aria-label="Choose a tile">
          {item.options.map((o, i) => (
            <button key={i} className={`fig-opt ${tried.includes(i) ? 'is-wrong' : ''}`} disabled={tried.includes(i)} onClick={() => choose(i)}>
              <TileView tile={o} />
            </button>
          ))}
        </div>
      ) : item.choices ? (
        <div className="pz__options prac__choices" role="group" aria-label="Choose an answer">
          {item.choices.map((c, i) => (
            <button key={c} className={`pz__opt ${tried.includes(i) ? 'is-wrong' : ''}`} disabled={tried.includes(i)} onClick={() => choose(i)}>
              {c}
            </button>
          ))}
        </div>
      ) : (
      <form className="prac__form" onSubmit={submit}>
        <input
          ref={input}
          className={`sprint__input num ${missed ? 'is-missed' : ''}`}
          inputMode={item.within || item.tol !== undefined || item.answer < 0 || !Number.isInteger(item.answer) ? 'text' : 'decimal'}
          autoComplete="off"
          aria-label="Your answer"
          value={value}
          onChange={(e) => setValue(item.within ? e.target.value.replace(/[^\d.,a-zA-Z -]/g, '') : e.target.value.replace(/,/g, '.').replace(/[^\d./-]/g, ''))}
        />
        <button className="btn btn--skill">Check</button>
      </form>
      )}
        </>
      )}

      {onMiss === 'skip' && !studying && (
        <button type="button" className="link prac__skip" onClick={skip}>
          Skip this one
        </button>
      )}

      {hint && !missed && <p className="fine">{hint}</p>}

      {missed && !studying && <p key={shake} className="prac__miss" role="status">{missLine}</p>}

      {missed && steps && item.study && <StudyView study={item.study} />}

      {trying && !studying && item.study && (
        <button className="link" onClick={() => setStudying(true)}>
          <Eye size={14} /> Look at it again
        </button>
      )}

      {canPeek && !studying &&
        (steps ? (
          <ol className="xp-steps prac__steps">
            {item.steps.map((s) => (
              <li key={s} className="is-on">
                {s}
              </li>
            ))}
          </ol>
        ) : (
          <button
            className="link"
            onClick={() => {
              if (missed) tally.current.helps += 1
              setSteps(true)
            }}
          >
            <Lightbulb size={14} /> {missed ? 'Show the full solution' : 'Show the steps'}
          </button>
        ))}

      {/* a hint for a memory question would be the thing to remember, so Alden waits there until the solution is open */}
      {missed && !studying && onMiss === 'explain' && (steps || !item.study) && (
        // a question to Alden while the solution is still closed counts as help, once it is open asking why is free
        <div
          className="prac__alden"
          onClickCapture={(e) => {
            const b = (e.target as HTMLElement).closest('button')
            if (b && !b.disabled && !steps) tally.current.helps += 1
          }}
        >
          <Alden key={idx} item={item} given={given} actions={steps ? ['why', 'simpler'] : ['hint', 'mistake']} />
        </div>
      )}
    </div>
  )
}
