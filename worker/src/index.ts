/**
 * Alden's server function: POST /api/tutor.
 * Runs on Cloudflare Workers and calls a Workers AI model through the AI binding, so there is no API key
 * anywhere: not in the browser and not in this repository.
 *
 * It accepts only the fixed shape the app sends (see validate in src/lib/tutor.ts), never free text,
 * and never decides what is correct: the answer and the steps come from the app.
 */
import { LIMITS, messages, validate } from '../../src/lib/tutor'

interface Env {
  AI: { run(model: string, input: unknown): Promise<unknown> }
  /** optional Rate Limiting binding, see wrangler.toml */
  LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> }
  TUTOR_MODEL?: string
  /** comma-separated origins allowed to call this, or "*" */
  ALLOWED_ORIGINS?: string
  /** rough ceiling on model calls per day, to protect the free allowance */
  DAILY_CAP?: string
}

const DEFAULT_MODEL = '@cf/google/gemma-4-26b-a4b-it'

// Approximate by design: each running copy of the Worker counts on its own. It is a brake, not an invoice.
const spent = { day: '', n: 0 }

function cors(req: Request, env: Env): Record<string, string> | null {
  const origin = req.headers.get('origin') ?? ''
  const allowed = (env.ALLOWED_ORIGINS ?? '*').split(',').map((s) => s.trim())
  if (!allowed.includes('*') && !allowed.includes(origin)) return null
  return {
    'access-control-allow-origin': allowed.includes('*') ? '*' : origin,
    'access-control-allow-methods': 'POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    vary: 'origin',
  }
}

const json = (status: number, body: unknown, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' } })

function textOf(out: unknown): string {
  const o = out as { response?: unknown; choices?: { message?: { content?: unknown } }[] }
  const t = o?.choices?.[0]?.message?.content ?? o?.response
  return typeof t === 'string' ? t.trim() : ''
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const headers = cors(req, env)
    if (!headers) return new Response('Forbidden', { status: 403 })
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (req.method !== 'POST' || new URL(req.url).pathname !== '/api/tutor') return json(404, { error: 'not_found' }, headers)

    const raw = await req.text()
    if (raw.length > 6000) return json(413, { error: 'too_large' }, headers)
    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return json(400, { error: 'bad_json' }, headers)
    }
    const ok = validate(body)
    if (!ok) return json(400, { error: 'bad_request' }, headers)

    const ip = req.headers.get('cf-connecting-ip') ?? 'unknown'
    if (env.LIMITER && !(await env.LIMITER.limit({ key: ip })).success) return json(429, { error: 'slow_down' }, headers)

    const today = new Date().toISOString().slice(0, 10)
    if (spent.day !== today) Object.assign(spent, { day: today, n: 0 })
    if (spent.n >= Number(env.DAILY_CAP ?? 300)) return json(429, { error: 'daily_cap' }, headers)
    spent.n += 1

    try {
      const out = await env.AI.run(env.TUTOR_MODEL || DEFAULT_MODEL, {
        messages: messages(ok.ctx, ok.action),
        // the model may think before it answers, and thinking counts against this ceiling
        max_completion_tokens: 700,
        temperature: 0.3,
      })
      const text = textOf(out).slice(0, LIMITS.reply)
      if (!text) return json(502, { error: 'empty' }, headers)
      return json(200, { text }, headers)
    } catch {
      // nothing about the request is logged: it holds a student's answer
      return json(502, { error: 'model_failed' }, headers)
    }
  },
}
