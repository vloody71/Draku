import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useLocation } from 'react-router-dom'
import { Bell, BellOff, Lock, Send, X } from 'lucide-react'
import { AldenMark } from '../Alden'
import { askAlden, askFree, aldenLive, type Reply } from '../../lib/alden'
import { findMethod } from '../../lib/catalog'
import type { ChatContext } from '../../lib/chat'
import { made, type Method } from '../../lib/course'
import { tutor, useTutor, type Focus } from '../../lib/focus'
import { dueOf, loadMistakes } from '../../lib/mistakes'
import { nextStep } from '../../lib/next'
import { SKINS, lookIn, needText, tally, unlocked } from '../../lib/looks'
import { store, useStore } from '../../lib/store'
import { NO_TRIES } from '../../lib/tries'
import { ACTION_LABEL, LIMITS, hintsIn, isTrying, tutorContext, type TutorAction } from '../../lib/tutor'
import { dismissTip, quiet, setQuiet } from '../../lib/tips'
import '../../styles/tutor.css'

type Kind = TutorAction | 'method' | 'example' | 'text'

interface Turn {
  ask: string
  kind: Kind
  reply: Reply | null
  /** what produced a built-in reply, for the line under it */
  about: 'steps' | 'app'
}

/** turns allowed in one conversation, a question's or a page's */
const PER_QUESTION = LIMITS.perProblem + 3
const PER_PAGE = 12

const PAGES: [RegExp, string][] = [
  [/^\/app\/?$/, 'Home'],
  [/^\/app\/review/, 'Review'],
  [/^\/app\/daily/, "Today's set"],
  [/^\/app\/math/, 'Quick maths'],
  [/^\/app\/tricks/, 'Olympiad tricks'],
  [/^\/app\/probability/, 'Probability'],
  [/^\/app\/logic/, 'Logic'],
  [/^\/app\/patterns/, 'Patterns'],
  [/^\/app\/memory/, 'Memory'],
  [/^\/app\/prep/, 'Test prep'],
  [/^\/app\/battle/, 'Battle'],
  [/^\/app\/ranks/, 'Ranks'],
  [/^\/app\/stats/, 'Stats'],
  [/^\/app\/profile/, 'Profile'],
]
const pageName = (path: string) => PAGES.find(([re]) => re.test(path))?.[1] ?? 'DRAKU'

/** what the bubble says when a page is opened, at most once a day per page */
const PAGE_TIP: Record<string, string> = {
  Home: 'Not sure where to start? Ask me what to do next.',
  Review: 'Ask me why a question keeps coming back.',
  Stats: 'Ask me how your rating is worked out.',
  "Today's set": 'Ask me how the daily set works.',
  'Quick maths': 'Open a lesson and ask me about any question in it.',
  Probability: 'Open a lesson and ask me about any question in it.',
  Patterns: 'Stuck on a pattern? Ask me for a hint.',
  Memory: 'Ask me how a memory technique works.',
}

const idea = (f: Focus | null): string | undefined => f?.method?.idea ?? findMethod(f?.item?.from)?.method.idea
const end = (s: string) => (/[.!?]$/.test(s) ? s : `${s}.`)

/** a worked example from the method, made fresh, written out in full */
function example(m: Method): string {
  const it = made(m)
  const steps = it.steps.map((s, i) => `${i + 1}) ${end(s)}`).join(' ')
  const answer = it.choices ? it.choices[it.answer] : (it.show ?? String(it.answer))
  return `Here is one: ${end(it.text)} ${steps} So the answer is ${answer}.`
}

/** the buttons offered for what is on screen, the ones already used are left out */
function chips(f: Focus | null, thread: Turn[], page: string): { label: string; kind: Kind; text?: string }[] {
  const used = (k: Kind) => thread.some((t) => t.kind === k)
  if (f?.item) {
    const it = f.item
    if (f.locked) return [{ label: 'How is this rated?', kind: 'text', text: 'How does my rating work?' }]
    const tries = f.tries ?? NO_TRIES
    const hints = thread.filter((t) => t.kind === 'hint').length
    if (f.open)
      return [
        ...(tries.latest !== null && !used('why') ? [{ label: ACTION_LABEL.why, kind: 'why' as const }] : []),
        ...(!used('simpler') ? [{ label: ACTION_LABEL.simpler, kind: 'simpler' as const }] : []),
        ...(idea(f) && !used('method') ? [{ label: 'What is the method?', kind: 'method' as const }] : []),
      ]
    // a hint for a memory question would be the thing to remember
    if (it.study) return idea(f) && !used('method') ? [{ label: 'How does this technique work?', kind: 'method' }] : []
    return [
      ...(hints < hintsIn(it.steps) ? [{ label: hints ? 'Another hint' : ACTION_LABEL.hint, kind: 'hint' as const }] : []),
      ...(tries.wrongs > 0 && !used('mistake') ? [{ label: ACTION_LABEL.mistake, kind: 'mistake' as const }] : []),
      ...(idea(f) && !used('method') ? [{ label: 'Remind me of the method', kind: 'method' as const }] : []),
    ]
  }
  if (f?.method)
    return [
      ...(!used('method') ? [{ label: 'Explain this method', kind: 'method' as const }] : []),
      { label: used('example') ? 'Another example' : 'Show me an example', kind: 'example' },
    ]
  const faq = [
    { label: 'What should I do next?', kind: 'text' as const, text: 'What should I do next?' },
    { label: 'How does review work?', kind: 'text' as const, text: 'How does review work?' },
    { label: 'How is my rating worked out?', kind: 'text' as const, text: 'How does my rating work?' },
    { label: 'How does the daily set work?', kind: 'text' as const, text: 'How does the daily set work?' },
  ]
  const first = page === 'Review' ? 1 : page === "Today's set" ? 3 : page === 'Stats' ? 2 : 0
  // a question already asked, typed or tapped, is not offered again
  const norm = (x: string) =>
    x
      .toLowerCase()
      .replace(/[^a-z ]/g, '')
      .trim()
  const asked = new Set(thread.map((t) => norm(t.ask)))
  return [faq[first], ...faq.filter((_, i) => i !== first)].filter((c) => !asked.has(norm(c.label)) && !asked.has(norm(c.text))).slice(0, 3)
}

/** Alden in the corner of every page: a button, a speech bubble now and then, and a panel to ask him anything */
export default function TutorDock() {
  const { pathname } = useLocation()
  const t = useTutor()
  const focus = t.pinned ?? t.page
  const page = pageName(pathname)
  const key = focus?.key ?? `page:${pathname}`
  const [threads, setThreads] = useState<Record<string, Turn[]>>({})
  const thread = threads[key] ?? []
  const [busy, setBusy] = useState(false)
  const [draft, setDraft] = useState('')
  const bubble = t.bubble
  const [mute, setMute] = useState(quiet)
  /** the skin picker under the header, opened by pressing Alden's avatar */
  const [skins, setSkins] = useState(false)
  const s = useStore()
  const look = lookIn(s)
  const counts = tally(s)
  const input = useRef<HTMLInputElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const logEnd = useRef<HTMLDivElement>(null)
  const limit = focus?.item ? PER_QUESTION : PER_PAGE
  const left = limit - thread.length

  // a question pinned from a finished test belongs to that page, and the panel closes on a new page
  useEffect(() => {
    tutor.unpin()
    tutor.setOpen(false)
    tutor.dropBubble()
  }, [pathname])

  useEffect(() => {
    logEnd.current?.scrollIntoView({ block: 'nearest' })
  }, [thread.length, busy])

  // a request can arrive in the same moment a question is pinned, so these read the latest threads, not this render's
  const all = useRef(threads)
  useEffect(() => {
    all.current = threads
  })
  function push(k: string, turn: Turn) {
    all.current = { ...all.current, [k]: [...(all.current[k] ?? []), turn] }
    setThreads(all.current)
  }
  function answer(k: string, reply: Reply) {
    const list = [...(all.current[k] ?? [])]
    list[list.length - 1] = { ...list[list.length - 1], reply }
    all.current = { ...all.current, [k]: list }
    setThreads(all.current)
  }

  function chatContext(f: Focus | null): ChatContext {
    const tries = f?.tries ?? NO_TRIES
    const wrong = dueOf(loadMistakes(), 'wrong', Date.now()).length
    const next = nextStep(store.get(), wrong)
    return {
      where: f?.where ?? page,
      problem: f?.item ? tutorContext(f.item, tries.latest, tries.before) : undefined,
      open: !!f?.open,
      locked: !!f?.locked,
      idea: idea(f),
      hints: (all.current[f?.key ?? `page:${pathname}`] ?? []).filter((x) => x.kind === 'hint').length,
      ...(next && { next: { title: next.title, why: next.why } }),
    }
  }

  async function run(kind: Kind, label: string, text?: string) {
    const f = tutor.focus()
    const k = f?.key ?? `page:${pathname}`
    const before = all.current[k] ?? []
    if (busy || before.length >= (f?.item ? PER_QUESTION : PER_PAGE)) return
    const about = f?.item || f?.method ? 'steps' : 'app'
    push(k, { ask: label, kind, reply: null, about })
    setBusy(true)
    let reply: Reply
    if (kind === 'method') {
      const m = idea(f)
      reply = {
        text: m
          ? `The idea: ${end(m)}${f?.item && !f.open ? ' Try the next step with that in mind.' : ''}`
          : 'This one has no method written down. Ask me for a hint instead.',
        source: 'builtin',
      }
    } else if (kind === 'example') {
      reply = f?.method ? { text: example(f.method), source: 'builtin' } : { text: 'Open a lesson and I can show you an example.', source: 'builtin' }
    } else if (kind === 'text') {
      reply = await askFree(text ?? label, chatContext(f))
      if (reply.action && isTrying(reply.action) && !f?.open) f?.onHelp?.()
    } else if (f?.item && !f.locked) {
      const tries = f.tries ?? NO_TRIES
      const ctx = tutorContext(f.item, tries.latest, tries.before)
      const hints = before.filter((x) => x.kind === 'hint').length
      reply = await askAlden(kind === 'hint' ? { ...ctx, level: hints + 1 } : ctx, kind)
      if (isTrying(kind) && !f.open) f.onHelp?.()
    } else {
      reply = { text: 'I can’t help with this question while it is part of a test. Anything you miss is in the review at the end.', source: 'builtin' }
    }
    answer(k, reply)
    setBusy(false)
  }

  // a button next to the question asks through the store, and the latest run answers it
  const latest = useRef(run)
  useEffect(() => {
    latest.current = run
  })
  useEffect(
    () =>
      tutor.listen((r) => {
        if (r.text) void latest.current('text', r.text, r.text)
        else if (r.action) void latest.current(r.action, r.action === 'method' ? 'What is the method?' : ACTION_LABEL[r.action])
      }),
    [],
  )

  const idleKey = focus?.item && !focus.locked && !focus.open && !focus.item.study && (focus.tries?.wrongs ?? 0) === 0 ? focus.key : null
  useEffect(() => {
    if (!idleKey || t.open) return
    const id = setTimeout(() => tutor.offer('Stuck on this one? I can give you a hint.', 'hint'), 40_000)
    return () => clearTimeout(id)
  }, [idleKey, t.open])

  useEffect(() => {
    const tip = PAGE_TIP[page]
    if (!tip || t.open || focus) return
    const id = setTimeout(() => tutor.offer(tip, undefined, page), 8000)
    return () => clearTimeout(id)
    // once per page visit, focus changes inside the page do not restart it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page])

  useEffect(() => {
    if (!bubble) return
    const id = setTimeout(() => tutor.dropBubble(), 14_000)
    return () => clearTimeout(id)
  }, [bubble])

  function openPanel(fromButton: boolean) {
    tutor.setOpen(true)
    if (fromButton) setTimeout(() => input.current?.focus(), 30)
  }
  function close() {
    tutor.setOpen(false)
    button.current?.focus()
  }
  function send(e: FormEvent) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    setDraft('')
    void run('text', text, text)
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') close()
  }

  const offers = chips(focus, thread, page)
  const looking = focus?.item ? focus.item.text : focus?.method ? `${focus.method.title} (the method)` : page
  const placeholder = focus?.locked ? 'Part of a test, I will help afterwards' : focus?.item ? 'Ask about this question' : 'Ask me anything about training'

  return (
    <div className={`tdock ${t.open ? 'is-open' : ''}`}>
      {t.open && (
        <section className="tdock__panel" role="dialog" aria-modal="false" aria-labelledby="tdock-title" onKeyDown={onKey}>
          <header className="tdock__head">
            <button
              className="tdock__avatar"
              aria-expanded={skins}
              aria-label="Change Alden's look"
              title="Change Alden's look"
              onClick={() => setSkins(!skins)}
            >
              <AldenMark size={30} />
            </button>
            <div className="tdock__who">
              <b id="tdock-title">Alden</b>
              <small className="tdock__looking" title={looking}>
                {focus?.item || focus?.method ? 'Looking at: ' : 'On '}
                {looking}
              </small>
            </div>
            <span className="tag">{aldenLive ? 'AI mentor' : 'Built-in'}</span>
            <button
              className="tdock__icon"
              aria-pressed={mute}
              aria-label={mute ? 'Turn tips back on' : 'Stop tips popping up'}
              title={mute ? 'Turn tips back on' : 'Stop tips popping up'}
              onClick={() => {
                setQuiet(!mute)
                setMute(!mute)
              }}
            >
              {mute ? <BellOff size={16} /> : <Bell size={16} />}
            </button>
            <button className="tdock__icon" aria-label="Close Alden" onClick={close}>
              <X size={18} />
            </button>
          </header>

          {skins && (
            <div className="tdock__skins" role="group" aria-label="Alden's skins">
              {SKINS.map((k) => {
                const open = unlocked(k.need, counts)
                const on = look.skin === k.id
                return (
                  <button
                    key={k.id}
                    className={`tdock__skin ${on ? 'is-on' : ''}`}
                    disabled={!open}
                    aria-pressed={on}
                    title={open ? k.name : `${k.name}: ${needText(k.need)}`}
                    onClick={() => store.setLook({ skin: k.id })}
                  >
                    <AldenMark size={34} skin={k.id} />
                    <b>{k.name}</b>
                    {open ? null : (
                      <small>
                        <Lock size={10} aria-hidden="true" /> {needText(k.need)}
                      </small>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <div className="tdock__log" role="log" aria-live="polite">
            {thread.length === 0 && (
              <p className="tdock__hello">
                {focus?.locked
                  ? 'This question is part of a test, so I will stay out of it. Anything you miss shows up in the review at the end.'
                  : focus?.item
                    ? focus.open
                      ? 'The working is open. Ask me where it went wrong, or for a simpler version.'
                      : 'Ask me about this question. I will give you hints one step at a time and keep the answer back while you are trying.'
                    : focus?.method
                      ? 'Ask me about this method before you start the questions.'
                      : 'Ask me what to do next, or how anything in the app works. Inside a lesson I can help with the question itself.'}
              </p>
            )}
            {thread.map((turn, i) => (
              <div key={i} className="tdock__turn">
                <p className="tdock__q">{turn.ask}</p>
                {turn.reply ? (
                  <>
                    <p className="tdock__a">{turn.reply.text}</p>
                    <p className="tdock__src">
                      {turn.reply.source === 'model'
                        ? 'Written by an AI model. It can be wrong, the checked steps are the ones in the lesson.'
                        : `${turn.reply.note ? `${turn.reply.note} ` : ''}${turn.about === 'steps' ? 'From the app’s checked steps.' : 'Built-in answer.'}`}
                    </p>
                  </>
                ) : (
                  <p className="tdock__a tdock__a--wait">Alden is thinking…</p>
                )}
              </div>
            ))}
            <div ref={logEnd} />
          </div>

          {left > 0 ? (
            <>
              {offers.length > 0 && (
                <div className="tdock__chips">
                  {offers.map((c) => (
                    <button key={c.label} className="tdock__chip" disabled={busy} onClick={() => void run(c.kind, c.label, c.text)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              <form className="tdock__form" onSubmit={send}>
                <input
                  ref={input}
                  value={draft}
                  maxLength={300}
                  disabled={!!focus?.locked && !!focus.item}
                  placeholder={placeholder}
                  aria-label={placeholder}
                  onChange={(e) => setDraft(e.target.value)}
                />
                <button className="tdock__send" aria-label="Send" disabled={busy || !draft.trim()}>
                  <Send size={16} />
                </button>
              </form>
            </>
          ) : (
            <p className="tdock__src tdock__limit">That is {limit} questions here. Have another go, or open the full solution.</p>
          )}
          {!aldenLive && <p className="tdock__src">No AI model is connected yet, so I answer from the app’s own steps and rules.</p>}
        </section>
      )}

      {bubble && !t.open && (
        <div className="tdock__bubble" role="status">
          <button className="tdock__bubble-text" onClick={() => (bubble.action ? tutor.ask(bubble.action) : openPanel(true))}>
            {bubble.text}
          </button>
          <button
            className="tdock__icon"
            aria-label="Dismiss"
            onClick={() => {
              dismissTip()
              tutor.dropBubble()
            }}
          >
            <X size={14} />
          </button>
        </div>
      )}

      {!t.open && (
        <button
          ref={button}
          className={`tdock__btn ${bubble ? 'is-calling' : ''}`}
          aria-label="Ask Alden"
          aria-expanded={false}
          onClick={() => openPanel(true)}
        >
          <AldenMark size={30} />
        </button>
      )}
    </div>
  )
}
