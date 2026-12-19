import { useEffect, useState } from 'react'
import Dragon from '../components/Dragon'
import LadderJoin from '../components/me/LadderJoin'
import { accountsOn, useAccount } from '../lib/account'
import { stageFor } from '../lib/dragon'
import { arrowNav } from '../lib/keys'
import { fetchBoard, ladderBots, ladderRows } from '../lib/ladder'
import { RANKED_AFTER, type Board } from '../lib/ladder-format'
import { SKILLS, peak, useStore, type Skill } from '../lib/store'

/** what is known of one skill's ladder: undefined while it loads, 'failed' when the server could not be reached */
type Loaded = Board | 'failed' | undefined

export default function Ranks() {
  const s = useStore()
  const acc = useAccount()
  const [skill, setSkill] = useState<Skill>('math')
  const [boards, setBoards] = useState<Partial<Record<Skill, Loaded>>>({})
  /** goes up after joining, leaving or a retry, so the ladder is read again */
  const [round, setRound] = useState(0)

  useEffect(() => {
    if (!accountsOn) return
    let gone = false
    fetchBoard(skill).then(
      (b) => !gone && setBoards((all) => ({ ...all, [skill]: b })),
      () => !gone && setBoards((all) => ({ ...all, [skill]: 'failed' })),
    )
    return () => {
      gone = true
    }
  }, [skill, round])

  const loaded = boards[skill]
  const board = loaded === 'failed' ? null : (loaded ?? null)
  // the name is the same on every skill, so one ladder that has loaded is enough to know it
  const known = Object.values(boards).find((b): b is Board => !!b && b !== 'failed')
  const name = board?.name ?? known?.name ?? null
  const skillName = SKILLS.find((k) => k.id === skill)!.name
  const own = s.name === 'You' ? '' : s.name
  const rows = ladderRows(board, { name: name ?? (own || 'Guest'), rating: s.elo[skill], peak: peak(s) })
  const bots = ladderBots(board)
  const placed = rows.some((r) => r.me && r.pos !== null)
  const toGo = RANKED_AFTER - (s.practised[skill] ?? 0)

  /** show a new name, or its removal, at once while every ladder is read again */
  function renamed(to: string | null) {
    setBoards(board ? { [skill]: { ...board, name: to, rows: board.rows.flatMap((r) => (!r.me ? [r] : to === null ? [] : [{ ...r, name: to }])) } } : {})
    setRound((n) => n + 1)
  }
  function retry() {
    setBoards({})
    setRound((n) => n + 1)
  }

  return (
    <div className="page page--narrow">
      <header className="page__head">
        <div>
          <p className="eyebrow">Ranks</p>
          <h1>Rating ladder</h1>
        </div>
        <div className="seg" role="radiogroup" onKeyDown={arrowNav} aria-label="Skill">
          {SKILLS.map((k) => (
            <button
              key={k.id}
              role="radio"
              aria-checked={skill === k.id}
              tabIndex={skill === k.id ? 0 : -1}
              className={`seg__btn ${skill === k.id ? 'is-on' : ''}`}
              onClick={() => setSkill(k.id)}
            >
              {k.name}
            </button>
          ))}
        </div>
      </header>

      {(known || acc.state === 'guest') && <LadderJoin name={name} suggest={own} onChange={renamed} />}

      <p className="muted" role="status">
        {!accountsOn
          ? 'Accounts are off in this copy of DRAKU, so there are no other players here.'
          : loaded === 'failed'
            ? "The other players couldn't be loaded."
            : !board
              ? 'Loading the players…'
              : board.players === 0
                ? `Nobody has a ${skillName} place yet. The first one is open.`
                : `${board.players} ${board.players === 1 ? 'player has' : 'players have'} a ${skillName} place.`}{' '}
        {loaded === 'failed' && (
          <button className="link" onClick={retry}>
            Try again
          </button>
        )}
        {board && name !== null && !placed && toGo > 0 && (
          <b>
            Finish {toGo} more {skillName} {toGo === 1 ? 'session' : 'sessions'} to get yours.
          </b>
        )}
      </p>

      {(!accountsOn || loaded) && (
        <>
          <ol className="card ladder">
            {rows.map((r, i) => (
              <li key={r.me ? 'me' : r.name} className={`ladder__row ${r.me ? 'is-me' : ''}`} style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}>
                <span className="ladder__pos num">{r.pos ?? <span aria-label="No place">–</span>}</span>
                {/* a player's dragon follows the best rating they ever reached, so it never shrinks */}
                <Dragon stage={stageFor(r.peak).id} size={40} />
                <b className="ladder__name">{r.name}</b>
                {r.me ? <span className="tag tag--coral">YOU</span> : <span />}
                <span className="ladder__elo num">{r.rating}</span>
              </li>
            ))}
          </ol>

          {bots.length > 0 && (
            <section className="ladder__bots" aria-labelledby="ladder-bots">
              <h2 id="ladder-bots" className="page__h">
                Bots to measure yourself against
              </h2>
              <ul className="card ladder">
                {bots.map((b) => (
                  <li key={b.name} className="ladder__row ladder__row--bot">
                    <Dragon stage={stageFor(b.elo).id} size={30} />
                    <span className="ladder__name">{b.name}</span>
                    <span className="tag">BOT</span>
                    <span className="ladder__elo num">{b.elo}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  )
}
