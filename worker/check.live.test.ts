/**
 * live check of the model, skipped unless TUTOR_URL is set
 *
 *   $env:TUTOR_URL = "https://draku-tutor.<name>.workers.dev"; npx vitest run worker/check.live.test.ts
 *
 * sends the 30 problems of problems.ts, each asked two ways, and writes every reply to worker/check-report.md for a
 * person to read. By itself it only catches mechanical failures: no reply, a reply far too long or too slow, or a
 * hint that gives the checked answer away.
 */
import { writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { givesAnswer, isTrying, tutorContext } from '../src/lib/tutor'
import { problems } from './problems'

const URL = process.env.TUTOR_URL?.replace(/\/$/, '')
/** sent as the calling site, so the check still works once ALLOWED_ORIGINS is limited to the site and this address */
const ORIGIN = process.env.TUTOR_ORIGIN ?? 'http://localhost:5193'
/** the Worker allows 5 calls a minute from one address */
const PAUSE = 13_000
/** the app stops waiting here and uses its own explanation */
const SLOW = 15_000

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

describe.skipIf(!URL)('Alden on the live model', () => {
  const list = problems()
  const asks = list.reduce((n, p) => n + p.actions.length, 0)
  it(
    'answers 30 different problems without giving a hint away',
    async () => {
      const { model } = (await (await fetch(`${URL}/api/health`)).json()) as { model: string }
      const rows: string[] = []
      const found: string[] = []
      for (const p of list) {
        const ctx = tutorContext(p.item, p.given)
        for (const action of p.actions) {
          const start = performance.now()
          let status = 'no connection'
          let text = ''
          try {
            const res = await fetch(`${URL}/api/tutor`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', origin: ORIGIN },
              body: JSON.stringify({ action, ...ctx, ...(action === 'hint' ? { level: 1 } : {}) }),
            })
            status = `HTTP ${res.status}`
            if (res.ok) text = String(((await res.json()) as { text?: string }).text ?? '')
          } catch {
            /* reported below as no reply */
          }
          const ms = performance.now() - start
          const words = text.split(/\s+/).filter(Boolean).length
          const flags = [
            !text && `no reply (${status})`,
            words > 140 && `${words} words`,
            ms > SLOW && `took ${Math.round(ms / 1000)} s, the app would not have waited`,
            isTrying(action) && givesAnswer(text, ctx) && 'states the answer, the app would have held it back',
          ].filter(Boolean)
          if (flags.length) found.push(`${p.id} / ${action}: ${flags.join(', ')}`)
          rows.push(
            `## ${p.subject} · ${p.id} · ${action}${flags.length ? ` · CHECK: ${flags.join(', ')}` : ''}`,
            '',
            `**Question:** ${ctx.question}  `,
            `**Student answered:** ${ctx.given}  `,
            `**Checked answer:** ${ctx.answer}  `,
            `**Checked steps:** ${ctx.steps.join(' → ')}  `,
            `**Slip found by the rules:** ${ctx.slip ?? 'none'}`,
            '',
            `> ${text.replace(/\n+/g, ' ') || '(nothing)'}`,
            '',
            `${words} words, ${(ms / 1000).toFixed(1)} s`,
            '',
            '- [ ] maths is right  - [ ] does not contradict the steps  - [ ] clear for a student',
            '',
          )
          await wait(PAUSE)
        }
      }
      const head = [
        '# Alden live check',
        '',
        `Server: ${URL}  `,
        `Model: ${model}  `,
        `Problems: ${list.length}, replies: ${asks}  `,
        `Flagged automatically: ${found.length}`,
        '',
        ...found.map((p) => `- ${p}`),
        '',
      ]
      writeFileSync('worker/check-report.md', [...head, ...rows].join('\n'), 'utf8')
      expect(found, 'see worker/check-report.md').toEqual([])
    },
    asks * (PAUSE + 30_000),
  )
})
