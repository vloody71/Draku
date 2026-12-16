import { useState } from 'react'
import { Check, X } from 'lucide-react'
import { arrowNav } from '../lib/keys'

/* ---------- Knights and liars, try every world ---------- */

type Kind = 'knight' | 'liar'

function KindPick({ who, value, onChange }: { who: string; value: Kind; onChange: (k: Kind) => void }) {
  return (
    <div className="xp-pick">
      <b>{who} is a</b>
      <div className="seg" role="radiogroup" onKeyDown={arrowNav} aria-label={`${who} is a`}>
        {(['knight', 'liar'] as Kind[]).map((k) => (
          <button key={k} role="radio" aria-checked={value === k} className={`seg__btn ${value === k ? 'is-on' : ''}`} onClick={() => onChange(k)}>
            {k}
          </button>
        ))}
      </div>
    </div>
  )
}

export function KnightsExplain() {
  const [a, setA] = useState<Kind>('knight')
  const [b, setB] = useState<Kind>('knight')
  const claim = a === 'liar' && b === 'liar'
  const fits = (a === 'knight') === claim
  return (
    <div className="xp">
      <p className="xp__lead">There are only four possible worlds. Try each one.</p>
      <div className="xp-picks">
        <KindPick who="A" value={a} onChange={setA} />
        <KindPick who="B" value={b} onChange={setB} />
      </div>
      <ul className="xp-claims">
        <li className={claim ? 'is-true' : 'is-false'}>
          <span className="xp-claims__icon">{claim ? <Check size={14} /> : <X size={14} />}</span>
          “We are both liars” is {claim ? 'true' : 'false'} in this world.
        </li>
        <li className={fits ? 'is-true' : 'is-false'}>
          <span className="xp-claims__icon">{fits ? <Check size={14} /> : <X size={14} />}</span>
          A is a {a}, so A must say something {a === 'knight' ? 'true' : 'false'}.
        </li>
      </ul>
      <p className={`xp__verdict ${fits ? 'is-ok' : ''}`}>
        {fits ? (
          <>
            <b>This world is consistent.</b> A lies, and the lie is that B is a liar too.
          </>
        ) : (
          'Contradiction: what A said does not match what A is. Cross this world out.'
        )}
      </p>
    </div>
  )
}

/* ---------- Socks, the worst possible luck ---------- */

const SOCK_COLOURS = ['#de7c66', '#8f1535', '#a39aa3', '#f3ece6', '#5a0f22', '#4b4f55']

export function SocksExplain() {
  const [colours, setColours] = useState(2)
  return (
    <div className="xp">
      <p className="xp__lead">Imagine the worst luck possible: every sock you pull is a new colour.</p>
      <div className="xp-socks">
        {Array.from({ length: colours }, (_, i) => (
          <span key={`${colours}-${i}`} className="xp-sock" style={{ background: SOCK_COLOURS[i], animationDelay: `${i * 70}ms` }} />
        ))}
        <span key={`${colours}-last`} className="xp-sock xp-sock--match" style={{ background: SOCK_COLOURS[0], animationDelay: `${colours * 70}ms` }} />
      </div>
      <label className="xp-range">
        Colours in the drawer: <b className="num">{colours}</b>
        <input type="range" min={2} max={6} value={colours} onChange={(e) => setColours(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        After {colours} socks you could still have one of each. The next sock has no new colour left to be, so{' '}
        <b className="num">{colours + 1}</b> always gives a pair. How many socks are in the drawer does not matter.
      </p>
    </div>
  )
}

/* ---------- Egg and nest, test a price ---------- */

export function EggExplain() {
  const [nest, setNest] = useState(10)
  const egg = nest + 100
  const total = nest + egg
  return (
    <div className="xp">
      <p className="xp__lead">Test the first number that pops into your head before you trust it.</p>
      <div className="xp-sum">
        <span className="xp-sum__cell">
          <small>Nest</small>
          <b className="num">{nest}</b>
        </span>
        <span className="xp-sum__op">+</span>
        <span className="xp-sum__cell">
          <small>Egg = nest + 100</small>
          <b className="num">{egg}</b>
        </span>
        <span className="xp-sum__op">=</span>
        <span className={`xp-sum__cell ${total === 110 ? 'is-ok' : 'is-bad'}`}>
          <small>Total</small>
          <b className="num">{total}</b>
        </span>
      </div>
      <label className="xp-range">
        Nest price
        <input type="range" min={0} max={20} value={nest} onChange={(e) => setNest(Number(e.target.value))} />
      </label>
      <p className={`xp__verdict ${total === 110 ? 'is-ok' : ''}`}>
        {total === 110 ? (
          <>
            <b>110 exactly.</b> Two nests plus 100 make 110, so one nest is 5.
          </>
        ) : (
          `The total is ${total}, not 110. ${nest === 10 ? 'The tempting answer, 10, overshoots by 10.' : 'Keep sliding.'}`
        )}
      </p>
    </div>
  )
}

/* ---------- Wildfire, run the days backwards ---------- */

export function WildfireExplain() {
  const [day, setDay] = useState(30)
  const lit = 64 / 2 ** (30 - day)
  return (
    <div className="xp">
      <p className="xp__lead">Start from the end and walk back. Each day earlier is half the fire.</p>
      <div className="xp-field">
        {Array.from({ length: 64 }, (_, i) => (
          <span key={i} className={`xp-field__cell ${i < lit ? 'is-on' : ''}`} />
        ))}
      </div>
      <label className="xp-range">
        Day <b className="num">{day}</b>
        <input type="range" min={24} max={30} value={day} onChange={(e) => setDay(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        On day {day} the fire covers <b className="num">{day === 30 ? 'the whole field' : `1/${2 ** (30 - day)} of the field`}</b>.
        Half the field is burning just one doubling before the end, on day 29, not day 15.
      </p>
    </div>
  )
}

/* ---------- Three caves, play it a few hundred times ---------- */

export function CavesExplain() {
  const [games, setGames] = useState(0)
  const [stay, setStay] = useState(0)
  function play() {
    let wins = 0
    for (let i = 0; i < 100; i++) {
      const treasure = Math.floor(Math.random() * 3)
      const pick = Math.floor(Math.random() * 3)
      if (treasure === pick) wins++
    }
    setGames(games + 100)
    setStay(stay + wins)
  }
  const sw = games - stay
  const pct = (n: number) => (games ? Math.round((n / games) * 100) : 0)
  return (
    <div className="xp">
      <p className="xp__lead">
        Your first pick is right 1 time in 3. The dragon never opens the treasure cave, so the other 2 times in 3 the
        treasure is behind the one cave it left shut.
      </p>
      <div className="xp-bars">
        <div className="xp-bar">
          <span>Stay wins</span>
          <i style={{ width: `${pct(stay)}%` }} />
          <b className="num">{games ? `${pct(stay)}%` : '—'}</b>
        </div>
        <div className="xp-bar xp-bar--coral">
          <span>Switch wins</span>
          <i style={{ width: `${pct(sw)}%` }} />
          <b className="num">{games ? `${pct(sw)}%` : '—'}</b>
        </div>
      </div>
      <div className="xp-row">
        <button className="btn btn--ghost btn--sm" onClick={play}>
          Play 100 games
        </button>
        {games > 0 && (
          <button
            className="link"
            onClick={() => {
              setGames(0)
              setStay(0)
            }}
          >
            Reset
          </button>
        )}
        <span className="chip">
          Games <b className="num">{games}</b>
        </span>
      </div>
      <p className="xp__verdict is-ok">
        These are random games, so the numbers wobble, but they settle near <b className="num">1/3</b> for staying and{' '}
        <b className="num">2/3</b> for switching.
      </p>
    </div>
  )
}

/* ---------- Overtaking, watch the places swap ---------- */

export function OvertakeExplain() {
  const [passed, setPassed] = useState(false)
  const order = passed ? ['Leader', 'You', 'Runner you passed'] : ['Leader', 'Runner in 2nd', 'You']
  return (
    <div className="xp">
      <p className="xp__lead">Overtaking someone means taking their place, not the place ahead of them.</p>
      <ol className="xp-race">
        {order.map((r, i) => (
          <li key={r} className={r === 'You' ? 'is-you' : ''}>
            <b className="num">{i + 1}</b> {r}
          </li>
        ))}
      </ol>
      <button className="btn btn--ghost btn--sm" onClick={() => setPassed(!passed)}>
        {passed ? 'Rewind' : 'Overtake'}
      </button>
      <p className="xp__verdict is-ok">
        You take the place of the runner you passed, so you are <b>second</b>. The leader is still ahead of you.
      </p>
    </div>
  )
}

/* ---------- Clock, the hour hand does not wait ---------- */

export function ClockExplain() {
  const [min, setMin] = useState(15)
  const minuteAngle = min * 6
  const hourAngle = 90 + min * 0.5
  const raw = Math.abs(hourAngle - minuteAngle)
  const gap = Math.min(raw, 360 - raw)
  const hand = (deg: number, len: number) => {
    const r = ((deg - 90) * Math.PI) / 180
    return { x2: 100 + len * Math.cos(r), y2: 100 + len * Math.sin(r) }
  }
  return (
    <div className="xp">
      <p className="xp__lead">The hour hand does not sit on the 3. It creeps forward while the minutes pass.</p>
      <svg viewBox="0 0 200 200" className="xp-clock">
        <circle cx="100" cy="100" r="88" />
        {Array.from({ length: 12 }, (_, i) => {
          const a = hand(i * 30, 80)
          const b = hand(i * 30, 88)
          return <line key={i} className="xp-clock__tick" x1={a.x2} y1={a.y2} x2={b.x2} y2={b.y2} />
        })}
        <line className="xp-clock__hour" x1="100" y1="100" {...hand(hourAngle, 48)} />
        <line className="xp-clock__min" x1="100" y1="100" {...hand(minuteAngle, 72)} />
        <circle className="xp-clock__pin" cx="100" cy="100" r="5" />
      </svg>
      <label className="xp-range">
        Time{' '}
        <b className="num">
          3:{String(min).padStart(2, '0')}
        </b>
        <input type="range" min={0} max={59} value={min} onChange={(e) => setMin(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        Minute hand: {min} × 6° = {minuteAngle}°. Hour hand: 90° + {min} × 0.5° = {hourAngle}°. Angle between them:{' '}
        <b className="num">{gap}°</b>.
      </p>
    </div>
  )
}

/* ---------- Coin flips, list every outcome ---------- */

export function FlipsExplain() {
  const [n, setN] = useState(3)
  const all = Array.from({ length: 2 ** n }, (_, i) =>
    i
      .toString(2)
      .padStart(n, '0')
      .replace(/0/g, 'H')
      .replace(/1/g, 'T'),
  )
  return (
    <div className="xp">
      <p className="xp__lead">Counting “at least one” directly is messy. Count the single way it fails instead.</p>
      <div className="xp-flips">
        {all.map((o) => (
          <span key={o} className={`xp-flip num ${o.includes('H') ? 'is-on' : ''}`}>
            {o}
          </span>
        ))}
      </div>
      <label className="xp-range">
        Flips: <b className="num">{n}</b>
        <input type="range" min={1} max={5} value={n} onChange={(e) => setN(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        Only one outcome of {2 ** n} has no heads (all tails), so P(at least one head) = 1 − 1/{2 ** n} ={' '}
        <b className="num">
          {2 ** n - 1}/{2 ** n}
        </b>
        .
      </p>
    </div>
  )
}

/* ---------- Average speed, time does the weighting ---------- */

export function SpeedExplain() {
  const [d, setD] = useState(60)
  const out = d / 30
  const back = d / 60
  return (
    <div className="xp">
      <p className="xp__lead">Average speed is total distance over total time. Look at where the time goes.</p>
      <div className="xp-legs">
        <span className="xp-leg" style={{ flex: out }}>
          Out at 30 km/h · <b className="num">{out} h</b>
        </span>
        <span className="xp-leg xp-leg--coral" style={{ flex: back }}>
          Back · <b className="num">{back} h</b>
        </span>
      </div>
      <label className="xp-range">
        Distance each way: <b className="num">{d} km</b>
        <input type="range" min={30} max={180} step={30} value={d} onChange={(e) => setD(Number(e.target.value))} />
      </label>
      <p className="xp__verdict is-ok">
        {2 * d} km in {out + back} h = <b className="num">40 km/h</b>, whatever the distance. You spend twice as long at
        the slow speed, so the average sits closer to 30 than to 60.
      </p>
    </div>
  )
}
