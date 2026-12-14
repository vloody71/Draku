import { useState } from 'react'
import { askAlden, aldenLive, type Reply } from '../lib/alden'
import type { Item } from '../lib/course'
import { ACTION_LABEL, LIMITS, tutorContext, type TutorAction } from '../lib/tutor'

/** Alden's mark: a hooded figure in the app's own three colours. */
export function AldenMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 2c7 3 11 9 11 17v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-9C5 11 9 5 16 2z" fill="var(--wine)" />
      <path d="M16 9c4 2 6 5.500 6 10 0 4-2.700 7-6 7s-6-3-6-7c0-4.500 2-8 6-10z" fill="var(--bg)" />
      <circle cx="13.400" cy="18.500" r="1.300" fill="var(--coral)" />
      <circle cx="18.600" cy="18.500" r="1.300" fill="var(--coral)" />
    </svg>
  )
}

interface Props {
  item: Item
  /** what the student answered; null before any answer */
  given: string | number | null
  actions: TutorAction[]
}

/** The mentor's card under a problem: fixed questions to ask, and every reply labelled with where it came from. */
export default function Alden({ item, given, actions }: Props) {
  const [log, setLog] = useState<{ action: TutorAction; reply: Reply }[]>([])
  const [busy, setBusy] = useState<TutorAction | null>(null)
  const left = LIMITS.perProblem - log.length

  async function ask(action: TutorAction) {
    if (busy || left <= 0) return
    setBusy(action)
    const reply = await askAlden(tutorContext(item, given), action)
    setLog((l) => [...l, { action, reply }])
    setBusy(null)
  }

  return (
    <section className="alden" aria-label="Alden, your mentor">
      <header className="alden__head">
        <AldenMark />
        <b>Alden</b>
        <span className="tag">{aldenLive ? 'AI mentor' : 'Built-in mentor'}</span>
      </header>

      <div className="alden__log" role="log" aria-live="polite">
        {log.map(({ action, reply }, i) => (
          <div key={i} className="alden__turn">
            <p className="alden__q">{ACTION_LABEL[action]}</p>
            <p className="alden__a">{reply.text}</p>
            <p className="fine">
              {reply.source === 'model' ? 'Written by an AI model. It can be wrong: the steps above are the checked ones.' : `${reply.note ? `${reply.note} ` : ''}Built-in explanation from the checked steps.`}
            </p>
          </div>
        ))}
        {busy && <p className="alden__a alden__a--wait">Alden is thinking…</p>}
      </div>

      {left > 0 ? (
        <div className="alden__asks">
          {actions.map((a) => (
            <button key={a} className="btn btn--ghost btn--sm" disabled={!!busy} onClick={() => ask(a)}>
              {ACTION_LABEL[a]}
            </button>
          ))}
        </div>
      ) : (
        <p className="fine">That is {LIMITS.perProblem} questions on this problem. Try it again with the steps.</p>
      )}
      {!aldenLive && log.length === 0 && <p className="fine">The AI model is not connected in this build, so Alden answers from the app’s own checked steps.</p>}
    </section>
  )
}
