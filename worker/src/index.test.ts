/** the Worker on its own with a stand-in for the model, so everything around the model is checked without an account */
import { describe, expect, it, vi } from 'vitest'
import { diagnose } from '../../src/lib/slips'
import { tutorContext, validate } from '../../src/lib/tutor'
import { problems } from '../problems'
import worker, { DailyCount } from './index'

const body = { action: 'hint', question: '78 + 54', given: '131', answer: '132', steps: ['Tens first: 70 + 50 = 120', '120 + 12 = 132'] }
const reply = (content: unknown) => ({ choices: [{ message: { content } }] })
/** the shared daily count as Cloudflare runs it, one object for every copy of the Worker, kept in memory */
const counter = () => {
  const data = new Map<string, unknown>()
  const storage = {
    get: async <T>(k: string) => data.get(k) as T | undefined,
    put: async (e: Record<string, unknown>) => void Object.entries(e).forEach(([k, v]) => data.set(k, v)),
    deleteAll: async () => data.clear(),
  }
  const one = new DailyCount({ storage })
  return { idFromName: (n: string) => n, get: () => ({ fetch: (url: string, init: RequestInit) => one.fetch(new Request(url, init)) }), data }
}
const env = (run: (model: string, input: unknown) => Promise<unknown>, more = {}) => ({
  AI: { run },
  ALLOWED_ORIGINS: 'https://site.test',
  DAILY: counter(),
  ...more,
})
const post = (data: unknown, origin = 'https://site.test', ip = '1.2.3.4') =>
  new Request('https://t.test/api/tutor', {
    method: 'POST',
    headers: { origin, 'cf-connecting-ip': ip },
    body: typeof data === 'string' ? data : JSON.stringify(data),
  })

describe('tutor Worker', () => {
  it('says which model is set, by short name or full id, without calling it', async () => {
    const run = vi.fn()
    const health = async (TUTOR_MODEL?: string) => (await worker.fetch(new Request('https://t.test/api/health'), env(run, { TUTOR_MODEL }))).json()
    expect(await health()).toEqual({ ok: true, model: '@cf/google/gemma-4-26b-a4b-it' })
    expect(await health('glm')).toEqual({ ok: true, model: '@cf/zai-org/glm-4.7-flash' })
    expect(await health('@cf/x/y')).toEqual({ ok: true, model: '@cf/x/y' })
    expect(run).not.toHaveBeenCalled()
  })
  it('passes the problem on and returns the text, in either reply shape', async () => {
    const run = vi.fn(async () => reply(' What do 8 and 4 make? ') as unknown)
    const res = await worker.fetch(post(body), env(run))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ text: 'What do 8 and 4 make?' })
    expect(JSON.stringify(run.mock.calls[0])).toContain('78 + 54')
    const old = await worker.fetch(
      post(body),
      env(async () => ({ response: 'Hi' })),
    )
    expect(await old.json()).toEqual({ text: 'Hi' })
  })
  it('drops leftover thinking and refuses a reply that was cut off', async () => {
    const ask = async (out: unknown) =>
      worker.fetch(
        post(body),
        env(async () => out),
      )
    expect(await (await ask(reply('<think>132, easy</think>Add the ones.'))).json()).toEqual({ text: 'Add the ones.' })
    expect((await ask(reply('<think>still going'))).status).toBe(502)
    expect((await ask({ choices: [{ message: { content: 'Add the' }, finish_reason: 'length' }] })).status).toBe(502)
  })
  it('answers only the sites it is told to', async () => {
    const e = env(async () => reply('x'), { ALLOWED_ORIGINS: 'https://site.test, http://localhost:5193' })
    const ok = await worker.fetch(post(body), e)
    expect(ok.headers.get('access-control-allow-origin')).toBe('https://site.test')
    expect((await worker.fetch(post(body, 'https://other.test'), e)).status).toBe(403)
    // opened straight in a browser there is no origin, and the check page still has to work
    expect((await worker.fetch(new Request('https://t.test/api/health'), e)).status).toBe(200)
  })
  it('answers no site at all when none is listed, and a "*" in the list opens nothing', async () => {
    const run = vi.fn(async () => reply('x') as unknown)
    for (const ALLOWED_ORIGINS of [undefined, '*', ' * ']) {
      const res = await worker.fetch(post(body), env(run, { ALLOWED_ORIGINS }))
      expect(res.status).toBe(403)
      expect(res.headers.get('access-control-allow-origin')).toBeNull()
    }
    const preflight = new Request('https://t.test/api/tutor', { method: 'OPTIONS', headers: { origin: 'https://other.test' } })
    expect((await worker.fetch(preflight, env(run))).status).toBe(403)
    expect(run).not.toHaveBeenCalled()
  })
  it('turns away a question longer than any the app makes', async () => {
    const run = vi.fn(async () => reply('x') as unknown)
    expect((await worker.fetch(post({ ...body, question: 'x'.repeat(701) }), env(run))).status).toBe(400)
    expect((await worker.fetch(post({ ...body, question: 'x'.repeat(700) }), env(run))).status).toBe(200)
    expect(run).toHaveBeenCalledTimes(1)
  })
  it('keeps one daily count for every copy of the Worker, per address and in total', async () => {
    const run = vi.fn(async () => reply('x') as unknown)
    const DAILY = counter()
    // two copies of the Worker share the one count
    const a = env(run, { DAILY, CLIENT_DAILY_CAP: '2', DAILY_CAP: '3' })
    const b = env(run, { DAILY, CLIENT_DAILY_CAP: '2', DAILY_CAP: '3' })
    expect((await worker.fetch(post(body), a)).status).toBe(200)
    expect((await worker.fetch(post(body), b)).status).toBe(200)
    expect(await (await worker.fetch(post(body), a)).json()).toEqual({ error: 'daily_cap' })
    // another address still has its own, until the total is reached
    expect((await worker.fetch(post(body, undefined, '5.6.7.8'), b)).status).toBe(200)
    expect((await worker.fetch(post(body, undefined, '9.9.9.9'), a)).status).toBe(429)
    expect(run).toHaveBeenCalledTimes(3)
    // the address itself is never stored
    expect(JSON.stringify([...DAILY.data])).not.toContain('1.2.3.4')
  })
  it('starts the count again on a new day', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    try {
      const e = env(async () => reply('x'), { CLIENT_DAILY_CAP: '1' })
      vi.setSystemTime(new Date('2026-12-17T23:59:00Z'))
      expect((await worker.fetch(post(body), e)).status).toBe(200)
      expect((await worker.fetch(post(body), e)).status).toBe(429)
      vi.setSystemTime(new Date('2026-12-18T00:01:00Z'))
      expect((await worker.fetch(post(body), e)).status).toBe(200)
    } finally {
      vi.useRealTimers()
    }
  })
  it('calls no model when the shared count is missing or fails', async () => {
    const run = vi.fn(async () => reply('x') as unknown)
    expect((await worker.fetch(post(body), env(run, { DAILY: undefined }))).status).toBe(503)
    const broken = { idFromName: () => 'x', get: () => ({ fetch: () => Promise.reject(new Error('down')) }) }
    expect((await worker.fetch(post(body), env(run, { DAILY: broken }))).status).toBe(503)
    expect(run).not.toHaveBeenCalled()
  })
  it('refuses bad requests and reports failures, so the app can fall back', async () => {
    const fine = env(async () => reply('x'))
    expect((await worker.fetch(post('{'), fine)).status).toBe(400)
    expect((await worker.fetch(post({ ...body, action: 'chat' }), fine)).status).toBe(400)
    expect((await worker.fetch(post('x'.repeat(7000)), fine)).status).toBe(413)
    expect(
      (
        await worker.fetch(
          post(body),
          env(async () => reply('')),
        )
      ).status,
    ).toBe(502)
    expect(
      (
        await worker.fetch(
          post(body),
          env(() => Promise.reject(new Error('down'))),
        )
      ).status,
    ).toBe(502)
    expect(
      (
        await worker.fetch(
          post(body),
          env(async () => reply('x'), { LIMITER: { limit: async () => ({ success: false }) } }),
        )
      ).status,
    ).toBe(429)
  })
})

describe('typed questions, POST /api/ask', () => {
  const ask = (data: unknown) => new Request('https://t.test/api/ask', { method: 'POST', headers: { origin: 'https://site.test' }, body: JSON.stringify(data) })
  const problem = { question: '78 + 54', given: '131', answer: '132', steps: ['Tens first: 70 + 50 = 120', '120 + 12 = 132'] }
  it('passes the question and the page on, with the student words marked as theirs', async () => {
    const run = vi.fn(async () => reply('Look at the ones first.') as unknown)
    const res = await worker.fetch(ask({ message: 'where do I look?', where: 'Lesson', open: false, problem }), env(run))
    expect(await res.json()).toEqual({ text: 'Look at the ones first.' })
    expect(JSON.stringify(run.mock.calls[0])).toContain('<student>where do I look?</student>')
  })
  it('refuses a reply that gives the answer while the student is trying, and allows it once the solution is open', async () => {
    const leaky = env(async () => reply('It is 132.'))
    expect((await worker.fetch(ask({ message: 'answer?', where: 'Lesson', open: false, problem }), leaky)).status).toBe(502)
    expect((await worker.fetch(ask({ message: 'answer?', where: 'Lesson', open: true, problem }), leaky)).status).toBe(200)
  })
  it('turns away anything that is not the shape the app sends', async () => {
    const fine = env(async () => reply('x'))
    expect((await worker.fetch(ask({ message: 'x'.repeat(301), where: 'Home', open: false }), fine)).status).toBe(400)
    expect((await worker.fetch(ask({ message: 'hi', where: 'Home' }), fine)).status).toBe(400)
    expect((await worker.fetch(ask({ action: 'hint', ...problem }), fine)).status).toBe(400)
  })
})

describe('the problems for the live check', () => {
  it('are 30 different ones the Worker accepts, each with an answer that really is wrong', () => {
    const list = problems()
    expect(list).toHaveLength(30)
    expect(new Set(list.map((p) => p.item.text + JSON.stringify(p.item.figure ?? p.item.study ?? ''))).size).toBe(30)
    // the same every run, so two models are compared on the same problems
    expect(problems()).toEqual(list)
    for (const p of list) {
      expect(p.item.steps.length, p.id).toBeGreaterThan(0)
      expect(Number(p.given), p.id).not.toBe(p.item.answer)
      for (const action of p.actions) expect(validate(JSON.parse(JSON.stringify({ action, ...tutorContext(p.item, p.given) }))), p.id).not.toBeNull()
    }
    expect(list.filter((p) => diagnose(p.item, p.given)).length).toBeGreaterThan(10)
  })
})
