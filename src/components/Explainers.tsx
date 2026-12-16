import { useState } from 'react'
import { Check, X } from 'lucide-react'

/* ---------- Three chests, assume a chest and watch the statements flip ---------- */

const CHESTS = ['A', 'B', 'C'] as const
const CLAIMS: { by: string; text: string; holds: (gold: string) => boolean }[] = [
  { by: 'A', text: 'The gold is in this chest.', holds: (g) => g === 'A' },
  { by: 'B', text: 'The gold is not in this chest.', holds: (g) => g !== 'B' },
  { by: 'C', text: 'The gold is not in chest A.', holds: (g) => g !== 'A' },
]

export function ChestsExplain() {
  const [gold, setGold] = useState<string>('A')
  const truths = CLAIMS.map((c) => c.holds(gold))
  const count = truths.filter(Boolean).length
  return (
    <div className="xp">
      <p className="xp__lead">Suppose the gold is in… (tap a chest)</p>
      <div className="xp-chests">
        {CHESTS.map((c) => (
          <button key={c} className={`xp-chest ${gold === c ? 'is-on' : ''}`} onClick={() => setGold(c)}>
            <span className="xp-chest__lid" />
            <span className="xp-chest__box">{c}</span>
          </button>
        ))}
      </div>
      <ul className="xp-claims">
        {CLAIMS.map((c, i) => (
          <li key={c.by} className={truths[i] ? 'is-true' : 'is-false'}>
            <span className="xp-claims__icon">{truths[i] ? <Check size={14} /> : <X size={14} />}</span>
            <b>{c.by}:</b> {c.text}
          </li>
        ))}
      </ul>
      <p className={`xp__verdict ${count === 1 ? 'is-ok' : ''}`}>
        {count} true statement{count === 1 ? '' : 's'}.{' '}
        {count === 1 ? 'Exactly one, so this is the only world that fits.' : 'The rule says exactly one, so this cannot be it.'}
      </p>
    </div>
  )
}

/* ---------- Sequence, reveal the gaps one at a time ---------- */

const SEQ = [2, 6, 12, 20, 30, 42]

export function SequenceExplain() {
  const [shown, setShown] = useState(1)
  return (
    <div className="xp">
      <p className="xp__lead">Look at the gaps between the numbers.</p>
      <div className="xp-seq">
        {SEQ.map((n, i) => (
          <div key={n} className="xp-seq__item">
            {i > 0 && <span className={`xp-seq__gap ${i <= shown ? 'is-on' : ''}`}>+{n - SEQ[i - 1]}</span>}
            <span className={`xp-seq__n num ${i === SEQ.length - 1 ? (shown >= 5 ? 'is-answer' : 'is-hidden') : ''}`}>
              {i === SEQ.length - 1 && shown < 5 ? '?' : n}
            </span>
          </div>
        ))}
      </div>
      <button className="btn btn--ghost btn--sm" onClick={() => setShown((s) => (s >= 5 ? 1 : s + 1))}>
        {shown >= 5 ? 'Replay' : 'Reveal next gap'}
      </button>
      <p className="xp__verdict is-ok">
        The gaps grow by 2 each time: +4, +6, +8, +10, so the next is +12. You can also write each term as n × (n + 1).
      </p>
    </div>
  )
}

/* ---------- Two dice, every outcome on a grid ---------- */

export function DiceExplain() {
  const [sum, setSum] = useState(8)
  let hits = 0
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === sum) hits++
  return (
    <div className="xp">
      <p className="xp__lead">
        All 36 equally likely rolls. Lit cells add up to <b className="coral num">{sum}</b>.
      </p>
      <div className="xp-dice">
        {Array.from({ length: 36 }, (_, i) => {
          const a = Math.floor(i / 6) + 1
          const b = (i % 6) + 1
          return (
            <span key={i} className={`xp-dice__cell num ${a + b === sum ? 'is-on' : ''}`}>
              {a}+{b}
            </span>
          )
        })}
      </div>
      <label className="xp-range">
        Try another total
        <input type="range" min={2} max={12} value={sum} onChange={(e) => setSum(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        <b className="num">{hits}</b> of 36 cells are lit, so P(sum = {sum}) = <b className="num">{hits}/36</b>.
      </p>
    </div>
  )
}

/* ---------- Nine coins, pick the heavy one and watch two weighings find it ---------- */

export function CoinsExplain() {
  const [heavy, setHeavy] = useState(4)
  const [step, setStep] = useState(0)
  const group = Math.floor(heavy / 3)
  const first = group === 0 ? 'Left pan drops' : group === 1 ? 'Right pan drops' : 'It balances'
  const pos = heavy % 3
  const second = pos === 0 ? 'Left pan drops' : pos === 1 ? 'Right pan drops' : 'It balances'
  return (
    <div className="xp">
      <p className="xp__lead">Hide the heavy coin anywhere (tap one). Two weighings still find it.</p>
      <div className="xp-coins">
        {Array.from({ length: 9 }, (_, i) => {
          const g = Math.floor(i / 3)
          const dim = (step >= 1 && g !== group) || (step >= 2 && i !== heavy)
          return (
            <button
              key={i}
              className={`xp-coin num ${i === heavy ? 'is-heavy' : ''} ${dim ? 'is-dim' : ''} g${g}`}
              onClick={() => {
                setHeavy(i)
                setStep(0)
              }}
            >
              {i + 1}
            </button>
          )
        })}
      </div>
      <ol className="xp-steps">
        <li className={step >= 1 ? 'is-on' : ''}>
          Weigh coins 1–3 against 4–6. <b>{step >= 1 ? `${first}:` : ''}</b>{' '}
          {step >= 1 && `the heavy coin is in group ${group * 3 + 1}–${group * 3 + 3}.`}
        </li>
        <li className={step >= 2 ? 'is-on' : ''}>
          From that group, weigh one coin against another. <b>{step >= 2 ? `${second}:` : ''}</b>{' '}
          {step >= 2 && `it is coin ${heavy + 1}.`}
        </li>
      </ol>
      <button className="btn btn--ghost btn--sm" onClick={() => setStep((s) => (s >= 2 ? 0 : s + 1))}>
        {step === 0 ? 'First weighing' : step === 1 ? 'Second weighing' : 'Reset'}
      </button>
      <p className="xp__verdict is-ok">
        A balance has three outcomes, so each weighing cuts the suspects to a third: 9 → 3 → 1.
      </p>
    </div>
  )
}

/* ---------- Handshakes, draw every pair ---------- */

export function HandshakeExplain() {
  const [n, setN] = useState(6)
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2
    return [100 + 78 * Math.cos(a), 100 + 78 * Math.sin(a)]
  })
  const lines: [number[], number[]][] = []
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) lines.push([pts[i], pts[j]])
  return (
    <div className="xp">
      <p className="xp__lead">Each line is one handshake. Count the lines.</p>
      <svg viewBox="0 0 200 200" className="xp-shake">
        {lines.map(([a, b], i) => (
          <line key={`${n}-${i}`} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} style={{ animationDelay: `${i * 30}ms` }} />
        ))}
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="8" />
        ))}
      </svg>
      <label className="xp-range">
        People: <b className="num">{n}</b>
        <input type="range" min={2} max={10} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        Each of {n} people shakes {n - 1} hands, and every handshake is counted twice: {n} × {n - 1} ÷ 2 ={' '}
        <b className="num">{lines.length}</b>.
      </p>
    </div>
  )
}
