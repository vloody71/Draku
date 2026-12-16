/**
 * Alden's server function, POST /api/tutor for the fixed questions under a problem and POST /api/ask for a
 * question typed in the popup
 * runs on Cloudflare Workers and calls a Workers AI model through the AI binding,
 * so there's no API key in the browser or in this repo
 *
 * accepts only the shapes the app sends (validate in src/lib/tutor.ts, validateAsk in src/lib/chat.ts)
 * a typed question is capped at 300 characters and always travels with the page it was asked on
 * never decides what's correct, the answer and the steps come from the app
 */
import { askMessages, safeReply, validateAsk } from '../../src/lib/chat'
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

/**
 * short names for the models we compare, so switching is one word in wrangler.toml
 * or on the command line, `npx wrangler deploy --var TUTOR_MODEL:glm`
 * a full Workers AI id ("@cf/...") works too
 * both ids were checked against the Workers AI catalogue on 16 December 2026
 */
const MODELS: Record<string, string> = {
  gemma: '@cf/google/gemma-4-26b-a4b-it',
  glm: '@cf/zai-org/glm-4.7-flash',
}
const modelFor = (name: string | undefined) => (name ? (MODELS[name.trim().toLowerCase()] ?? name.trim()) : MODELS.gemma)

// rough count, each running copy of the Worker keeps its own
const spent = { day: '', n: 0 }

function cors(req: Request, env: Env): Record<string, string> | null {
  const origin = req.headers.get('origin') ?? ''
  const allowed = (env.ALLOWED_ORIGINS ?? '*').split(',').map((s) => s.trim())
  if (!allowed.includes('*') && !allowed.includes(origin)) return null
  return {
    'access-control-allow-origin': allowed.includes('*') ? '*' : origin,
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    vary: 'origin',
  }
}

const json = (status: number, body: unknown, headers: Record<string, string>) =>
  new Response(JSON.stringify(body), { status, headers: { ...headers, 'content-type': 'application/json', 'cache-control': 'no-store' } })

/** the reply without any thinking left in it, empty when it was cut off part-way so the app uses its own explanation */
function textOf(out: unknown): string {
  const o = out as { response?: unknown; choices?: { message?: { content?: unknown }; finish_reason?: unknown }[] }
  const first = o?.choices?.[0]
  if (first?.finish_reason === 'length') return ''
  const t = first?.message?.content ?? o?.response
  return typeof t === 'string' ? t.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim() : ''
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const path = new URL(req.url).pathname
    const headers = cors(req, env)
    // which model is configured, for checking a deployment from anywhere without calling or spending anything
    if (req.method === 'GET' && path === '/api/health') return json(200, { ok: true, model: modelFor(env.TUTOR_MODEL) }, headers ?? {})
    if (!headers) return new Response('Forbidden', { status: 403 })
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers })
    if (req.method !== 'POST' || (path !== '/api/tutor' && path !== '/api/ask')) return json(404, { error: 'not_found' }, headers)

    const raw = await req.text()
    if (raw.length > 6000) return json(413, { error: 'too_large' }, headers)
    let body: unknown
    try {
      body = JSON.parse(raw)
    } catch {
      return json(400, { error: 'bad_json' }, headers)
    }
    const ask = path === '/api/ask' ? validateAsk(body) : null
    const ok = path === '/api/tutor' ? validate(body) : null
    if (!ok && !ask) return json(400, { error: 'bad_request' }, headers)

    const ip = req.headers.get('cf-connecting-ip') ?? 'unknown'
    if (env.LIMITER && !(await env.LIMITER.limit({ key: ip })).success) return json(429, { error: 'slow_down' }, headers)

    const today = new Date().toISOString().slice(0, 10)
    if (spent.day !== today) Object.assign(spent, { day: today, n: 0 })
    if (spent.n >= Number(env.DAILY_CAP ?? 300)) return json(429, { error: 'daily_cap' }, headers)
    spent.n += 1

    try {
      const out = await env.AI.run(modelFor(env.TUTOR_MODEL), {
        messages: ok ? messages(ok.ctx, ok.action) : askMessages(ask!),
        // the model may think before it answers, and thinking counts against this ceiling
        max_completion_tokens: 900,
        temperature: 0.3,
        // a 90-word explanation from checked steps needs no long thinking, and the student is waiting
        chat_template_kwargs: { enable_thinking: false },
      })
      const text = textOf(out).slice(0, LIMITS.reply)
      if (!text) return json(502, { error: 'empty' }, headers)
      // a typed question while the student is still trying never gets the answer back, the app uses its own reply
      if (ask && safeReply(text, ask) !== text) return json(502, { error: 'gave_answer' }, headers)
      return json(200, { text }, headers)
    } catch {
      // nothing about the request is logged since it holds a student's answer
      return json(502, { error: 'model_failed' }, headers)
    }
  },
}
