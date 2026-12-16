/** the Worker on its own with a stand-in for the model, so everything around the model is checked without an account */
import { describe, expect, it, vi } from 'vitest'
import { diagnose } from '../../src/lib/slips'
import { tutorContext, validate } from '../../src/lib/tutor'
import { problems } from '../problems'
import worker from './index'

const body = { action: 'hint', question: '78 + 54', given: '131', answer: '132', steps: ['Tens first: 70 + 50 = 120', '120 + 12 = 132'] }
const reply = (content: unknown) => ({ choices: [{ message: { content } }] })
const env = (run: (model: string, input: unknown) => Promise<unknown>, more = {}) => ({ AI: { run }, ...more })
const post = (data: unknown, origin = 'https://site.test') =>
  new Request('https://t.test/api/tutor', { method: 'POST', headers: { origin }, body: typeof data === 'string' ? data : JSON.stringify(data) })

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
