// API for member reports. Static files are served by Cloudflare; only /api/* reaches this worker.
import roster from '../src/data/members.json'
import { REPORT_REASONS } from '../src/lib/reportReasons'

interface Statement {
  bind(...values: unknown[]): Statement
  run(): Promise<unknown>
  first<T>(): Promise<T | null>
  all(): Promise<{ results: unknown[] }>
}

interface Env {
  DB: { prepare(sql: string): Statement }
  ADMIN_KEY: string
}

const MAX_PER_HOUR = 10
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

async function sha256(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

function website(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim() || value.length > 300) return null
  const text = value.trim()
  try {
    const url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
    return url.hostname.includes('.') ? url.href : null
  } catch {
    return null
  }
}

async function createReport(request: Request, env: Env): Promise<Response> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  const member = roster.members.find((m) => m.id === body?.memberId)
  const reason = String(body?.reason ?? '')
  if (!member || !Object.hasOwn(REPORT_REASONS, reason)) return json({ error: 'bad_request' }, 400)

  const site = reason === 'more_projects' ? website(body?.website) : null
  if (reason === 'more_projects' && !site) return json({ error: 'bad_website' }, 400)
  const note = reason === 'wrong_info' && typeof body?.note === 'string' ? body.note.trim().slice(0, 500) : null
  if (reason === 'wrong_info' && !note) return json({ error: 'bad_note' }, 400)

  const ip = await sha256(`${env.ADMIN_KEY}:${request.headers.get('cf-connecting-ip') ?? ''}`)
  const now = Date.now()
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM reports WHERE ip_hash = ? AND created_at > ?')
    .bind(ip, now - 3_600_000)
    .first<{ n: number }>()
  if ((recent?.n ?? 0) >= MAX_PER_HOUR) return json({ error: 'too_many' }, 429)

  await env.DB.prepare(
    'INSERT INTO reports (member_id, member_name, reason, website, note, ip_hash, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
  )
    .bind(member.id, member.name, reason, site, note, ip, now)
    .run()
  return json({ ok: true })
}

/** Site icons for the picture export, only for sites listed on the board. */
async function icon(domain: string): Promise<Response> {
  const host = (url: string) => new URL(url).hostname.replace(/^www\./, '')
  const listed = roster.members.some((m) => m.projects.some((p) => host(p.url) === domain))
  if (!listed) return json({ error: 'not_found' }, 404)
  const res = await fetch(`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=128`)
  // A site without an icon gets a 404 whose body is a placeholder globe: drop it.
  if (!res.ok) return json({ error: 'no_icon' }, 404)
  return new Response(res.body, {
    headers: { 'content-type': res.headers.get('content-type') ?? 'image/png', 'cache-control': 'public, max-age=86400' },
  })
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const { pathname, searchParams } = new URL(request.url)
    if (pathname === '/api/icon' && request.method === 'GET') return icon(searchParams.get('domain') ?? '')
    if (pathname === '/api/report' && request.method === 'POST') return createReport(request, env)

    if (pathname.startsWith('/api/admin/')) {
      if (pathname === '/api/admin/reports' && request.method === 'GET') {
        const { results } = await env.DB.prepare(
          'SELECT id, member_id, member_name, reason, website, note, created_at FROM reports ORDER BY id DESC LIMIT 500',
        ).all()
        return json({ reports: results })
      }
      const id = /^\/api\/admin\/reports\/(\d+)$/.exec(pathname)?.[1]
      if (id && request.method === 'DELETE') {
        await env.DB.prepare('DELETE FROM reports WHERE id = ?').bind(Number(id)).run()
        return json({ ok: true })
      }
    }
    return json({ error: 'not_found' }, 404)
  },
}
