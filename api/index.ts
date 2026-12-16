/**
 * The site's own server side on Vercel, one function for every /api path (vercel.json sends them all here).
 * /api/auth/* is Better Auth: Google sign-in, the session, signing out and deleting an account.
 * /api/save keeps each player's progress, the same file "Download my progress" makes.
 * /api/health says which settings are in place without showing any of them.
 */
import { ORIGINS, auth, db } from '../server/auth.js'
import { parseSave } from '../src/lib/save-format.js'

/** settings the account side needs, checked by name only */
const NEEDED = ['DATABASE_URL', 'BETTER_AUTH_SECRET', 'BETTER_AUTH_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] as const

/** a save is a few kilobytes, even after years of play. Anything near this size is not one */
const MAX_SAVE = 1_000_000

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

async function save(request: Request): Promise<Response> {
  // a write has to come from the site itself, so another page cannot overwrite someone's progress with their cookie
  const origin = request.headers.get('origin')
  if (request.method !== 'GET' && origin && !ORIGINS.includes(origin)) return json(403, { error: 'wrong_origin' })

  const session = await auth.api.getSession({ headers: request.headers })
  if (!session) return json(401, { error: 'signed_out' })
  const user = session.user.id

  if (request.method === 'GET') {
    const { rows } = await db.query<{ data: unknown }>('select data from save where user_id = $1', [user])
    return rows.length ? json(200, rows[0].data) : json(404, { error: 'no_save' })
  }
  if (request.method === 'PUT') {
    const text = await request.text()
    if (text.length > MAX_SAVE) return json(413, { error: 'too_large' })
    const file = parseSave(text)
    if (!file) return json(400, { error: 'not_a_save' })
    await db.query(
      `insert into save (user_id, data) values ($1, $2)
       on conflict (user_id) do update set data = excluded.data, version = save.version + 1, updated_at = now()`,
      [user, file],
    )
    return json(200, { ok: true, at: file.at })
  }
  return json(405, { error: 'method_not_allowed' })
}

export default {
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname
    if (path === '/api/health') {
      const set = Object.fromEntries(NEEDED.map((k) => [k, !!process.env[k]]))
      return json(200, { ok: true, accounts: NEEDED.every((k) => set[k]), set })
    }
    if (path.startsWith('/api/auth/')) return auth.handler(request)
    if (path === '/api/save') return save(request)
    return json(404, { error: 'not_found' })
  },
}
