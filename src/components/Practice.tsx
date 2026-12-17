import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, Lightbulb } from 'lucide-react'
import { isRight, nextItem, parseAnswer, type Item, type Miss } from '../lib/course'
import { tutor, useTutorFocus } from '../lib/focus'
import { addMistake } from '../lib/mistakes'
import type { QuestionLog } from '../lib/session'
import { spoken } from '../lib/spoken'
import { NO_TRIES, afterWrong, solutionOpens, type Tries } from '../lib/tries'
import { ACTION_LABEL, type TutorAction } from '../lib/tutor'
import { AldenMark } from './Alden'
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
  /** help asked for, meaning Alden's hints and explanations before the solution is open and solutions opened by hand (the free steps of a guided question do not count) */
  helps?: number
  /** every question answered, in order, for the review at the end */
  log: QuestionLog[]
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
  /** what Alden calls this when he is asked about it, e.g. "Lesson · Times 5" */
  where?: string
  onDone: (r: PracticeResult) => void
}

/** the question on screen as it goes, until it is added to the log */
const freshQ = () => ({
  start: performance.now(),
  first: null as string | number | null,
  right: false,
  seconds: 0,
  peeked: false,
  helped: false,
  opened: false,
  logged: false,
})

/** a set of questions with typed answers (Enter submits, so a wrong answer is a real miss) or a tile to pick for figures */
export default function Practice({
  make,
  items,
  start = 0,
  onAnswer,
  count,
  seconds,
  guided = 0,
  onMiss,
  hint,
  bank = true,
  where = 'Practice',
  onDone,
}: Props) {
  const [idx, setIdx] = useState(items ? start : 0)
  const [item, setItem] = useState<Item>(() => (items ? items[start] : make!()))
  const [value, setValue] = useState('')
  /** wrong answers to the question on screen, the latest is the one Alden explains */
  const [tries, setTries] = useState<Tries>(NO_TRIES)
  const missed = tries.wrongs > 0
  /** wrong tiles already tried on this figure */
  const [tried, setTried] = useState<number[]>([])
  /** memory questions start with the material on screen, the question comes once it is hidden */
  const [studying, setStudying] = useState(() => !!item.study)
  const [steps, setSteps] = useState(false)
  const [shake, setShake] = useState(0)
  const [left, setLeft] = useState(seconds ?? 0)
  const tally = useRef({ correct: 0, wrong: 0, seen: 1, start: 0, over: false, misses: [] as Miss[], helps: 0, log: [] as QuestionLog[], q: freshQ() })
  const input = useRef<HTMLInputElement>(null)
  /** every question shown so far, so a set never asks the same one twice while the generator has others */
  const asked = useRef<Item[]>([])
  const done = useRef(onDone)
  /** the question on screen and its tries, for the log when the clock ends the set from an older render */
  const live = useRef({ item, tries })
  useEffect(() => {
    done.current = onDone
    live.current = { item, tries }
  })

  function finish() {
    const t = tally.current
    if (t.over) return
    logIt()
    t.over = true
    done.current({
      correct: t.correct,
      wrong: t.wrong,
      seen: t.seen,
      seconds: Math.round((performance.now() - t.start) / 1000),
      misses: t.misses,
      helps: t.helps,
      log: t.log,
    })
  }

  /** the first answer to the question on screen, timed from when it appeared */
  function first(given: string | number, right: boolean) {
    const q = tally.current.q
    if (q.first !== null) return
    Object.assign(q, { first: given, right, seconds: (performance.now() - q.start) / 1000, peeked: steps })
  }

  /** the question on screen goes into the log once it has an answer, so a question cut off by the clock is left out */
  function logIt() {
    const { q, log } = tally.current
    if (q.first === null || q.logged) return
    q.logged = true
    const { item: on, tries: got } = live.current
    log.push({
      item: on,
      given: q.first,
      right: q.right,
      wrongs: q.right || q.first === 'skipped' ? 0 : Math.max(1, got.wrongs),
      seconds: Math.round(q.seconds * 10) / 10,
      peeked: q.peeked,
      fixedAlone: !q.right && onMiss === 'explain' && !q.helped && !q.opened,
    })
  }

  /** hints and explanations asked for while the solution is closed count as help */
  function helped() {
    tally.current.helps += 1
    tally.current.q.helped = true
  }

  // Alden in the corner sees this question, and is kept out of timed and one-go questions
  useTutorFocus({ key: `${where}#${idx}:${item.text}`, where, item, tries, open: steps, locked: !!seconds || onMiss === 'skip', onHelp: helped })

  useEffect(() => {
    tally.current.start = performance.now()
  }, [])

  useEffect(() => {
    input.current?.focus()
    // a question is timed from when it can be answered, after any material to memorise is hidden
    if (!studying && tally.current.q.first === null) tally.current.q.start = performance.now()
  }, [idx, studying])

  useEffect(() => {
    if (!studying || !item.study) return
    const id = setTimeout(() => setStudying(false), item.study.seconds * 1000)
    return () => clearTimeout(id)
  }, [studying, item])

  /** the question to read aloud, set a moment after it shows so the live region is there first, even for question one */
  const [announced, setAnnounced] = useState<Item>()
  useEffect(() => {
    if (studying) return
    const id = setTimeout(() => setAnnounced(item), 100)
    return () => clearTimeout(id)
  }, [item, studying])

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
    // finish reads the question on screen and the tally through refs, so the first render's copy is current enough
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seconds])

  function advance() {
    if (idx + 1 >= count) return finish()
    logIt()
    tally.current.q = freshQ()
    tally.current.seen += 1
    asked.current.push(item)
    const next = items ? items[idx + 1] : nextItem(make!, asked.current)
    setIdx(idx + 1)
    setItem(next)
    setStudying(!!next.study)
    setValue('')
    setTries(NO_TRIES)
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
    first('skipped', false)
    onAnswer?.(idx, false, 'skipped')
    miss({ item, given: 'skipped' })
    advance()
  }

  function choose(i: number) {
    if (tried.includes(i)) return
    first(i, i === item.answer)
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
    }
    if (onMiss === 'skip') return advance()
    wrongAgain(i)
    setTried([...tried, i])
  }

  /** a wrong answer in a lesson, the first leaves the solution closed so the student can try again and the second opens it */
  function wrongAgain(given: string | number) {
    const next = afterWrong(tries, given)
    setTries(next)
    if (solutionOpens(next)) {
      setSteps(true)
      tally.current.q.opened = true
    }
    setShake((s) => s + 1)
    // the bubble by Alden's button offers help after the first wrong answer, not on a memory question where a hint would be the answer
    if (next.wrongs === 1 && !item.study) tutor.offer(pickable ? 'Not that one. Want a hint?' : 'Not quite. Want a hint?', 'hint', undefined, true)
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (parseAnswer(value) === null) return
    first(value, isRight(value, item))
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
    }
    if (onMiss === 'skip') return advance()
    wrongAgain(value)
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
      {/* the number makes each one new, some sets ask the same words twice running */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announced === item && <span key={idx}>{`Question ${idx + 1}. ${spoken(item.text)}`}</span>}
      </p>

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
                onChange={(e) =>
                  setValue(item.within ? e.target.value.replace(/[^\d.,a-zA-Z -]/g, '') : e.target.value.replace(/,/g, '.').replace(/[^\d./-]/g, ''))
                }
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

      {missed && !studying && (
        <p key={shake} className="prac__miss" role="status">
          {missLine}
        </p>
      )}

      {missed && steps && item.study && <StudyView study={item.study} />}

      {trying && !studying && item.study && (
        <button className="link" onClick={() => setStudying(true)}>
          <Eye size={14} /> Look at it again
        </button>
      )}

      {canPeek &&
        !studying &&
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
              if (missed) {
                tally.current.helps += 1
                tally.current.q.opened = true
              }
              setSteps(true)
            }}
          >
            <Lightbulb size={14} /> {missed ? 'Show the full solution' : 'Show the steps'}
          </button>
        ))}

      {/* a hint for a memory question would be the thing to remember, so Alden waits there until the solution is open */}
      {missed && !studying && onMiss === 'explain' && (steps || !item.study) && (
        <div className="prac__ask">
          <AldenMark size={22} />
          {(steps ? ['why', 'simpler'] : ['hint', 'mistake']).map((a) => (
            <button key={a} className="btn btn--ghost btn--sm" onClick={() => tutor.ask(a as TutorAction)}>
              {ACTION_LABEL[a as TutorAction]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
