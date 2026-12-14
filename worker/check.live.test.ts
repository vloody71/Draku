/**
 * A check of the live model, not a unit test: it is skipped unless TUTOR_URL is set.
 *
 *   $env:TUTOR_URL = "https://draku-tutor.<name>.workers.dev"; npx vitest run worker/check.live.test.ts
 *
 * It sends 30 problems from the app's own generators and writes every reply to worker/check-report.md for a
 * person to read. It can only catch the mechanical failures itself: no reply, a reply far too long, or a hint
 * that gives the checked answer away.
 */
import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { findMethod } from '../src/lib/catalog'
import { made } from '../src/lib/course'
import { tutorContext, type TutorAction } from '../src/lib/tutor'

const URL = process.env.TUTOR_URL?.replace(/\/$/, '')
/** ten kinds of question across the courses, each asked three ways */
const KINDS = ['firm-div', 'firm-pct', 'firm-dec-mul', 'add-ltr', 'x11', 'pct-chain', 'tr-telescope', 'tr-last-digit', 'firm-mul', 'firm-sub']
const ASKS: TutorAction[] = ['hint', 'mistake', 'why']
/** the Worker allows 5 calls a minute from one address */
const PAUSE = 13_000

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe.skipIf(!URL)('Alden on the live model', () => {
  it(
    'answers 30 real problems without giving a hint away',
    async () => {
      const rows: string[] = []
      const problems: string[] = []
      for (const id of KINDS) {
        const found = findMethod(id)
        expect(found, id).not.toBeNull()
        const item = made(found!.method)
        // a plausible wrong answer: one off in the last place
        const wrong = String(item.answer + 1)
        for (const action of ASKS) {
          const ctx = tutorContext(item, wrong)
          const res = await fetch(`${URL}/api/tutor`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action, ...ctx, ...(action === 'hint' ? { level: 1 } : {}) }),
          })
          const text = res.ok ? String(((await res.json()) as { text?: string }).text ?? '') : ''
          const words = text.split(/\s+/).filter(Boolean).length
          const leaks = action !== 'why' && new RegExp(`(^|[^\\d.])${ctx.answer.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\d])`).test(text)
          const flags = [!text && `no reply (HTTP ${res.status})`, words > 140 && `${words} words`, leaks && 'states the answer'].filter(Boolean)
          if (flags.length) problems.push(`${id} / ${action}: ${flags.join(', ')}`)
          rows.push(
            `## ${id} · ${action}${flags.length ? ` · CHECK: ${flags.join(', ')}` : ''}`,
            '',
            `**Question:** ${ctx.question}  `,
            `**Student answered:** ${ctx.given}  `,
            `**Checked answer:** ${ctx.answer}  `,
            `**Checked steps:** ${ctx.steps.join(' → ')}`,
            '',
            `> ${text.replace(/\n+/g, ' ') || '(nothing)'}`,
            '',
            '- [ ] maths is right  - [ ] does not contradict the steps  - [ ] clear for a student',
            '',
          )
          await wait(PAUSE)
        }
      }
      const head = [`# Alden live check`, '', `Server: ${URL}  `, `Replies: ${KINDS.length * ASKS.length}  `, `Flagged automatically: ${problems.length}`, '', ...problems.map((p) => `- ${p}`), '']
      writeFileSync('worker/check-report.md', [...head, ...rows].join('\n'), 'utf8')
      expect(problems, 'see worker/check-report.md').toEqual([])
    },
    KINDS.length * ASKS.length * (PAUSE + 20_000),
  )
})
