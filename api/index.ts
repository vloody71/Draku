/**
 * The site's own server side on Vercel, one function for every /api path (vercel.json sends them all here).
 * Today it only answers /api/health, which says which settings are in place without showing any of them.
 * Accounts and saved progress are added here by the steps in docs/accounts.md. Until then those paths say so.
 */

/** settings the account side needs, checked by name only */
const NEEDED = ['DATABASE_URL', 'BETTER_AUTH_SECRET', 'BETTER_AUTH_URL', 'GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] as const

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })

export default {
  fetch(request: Request): Response {
    const path = new URL(request.url).pathname
    if (path === '/api/health') {
      const set = Object.fromEntries(NEEDED.map((k) => [k, !!process.env[k]]))
      return json(200, { ok: true, accounts: NEEDED.every((k) => set[k]), set })
    }
    if (path.startsWith('/api/auth/') || path === '/api/save') return json(501, { error: 'accounts_not_set_up', see: 'docs/accounts.md' })
    return json(404, { error: 'not_found' })
  },
}
