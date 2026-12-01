import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { escapeHtml } from './escape.ts'

const COOKIE = 'mcg_staff'

function configuredPassword(): string {
  return (process.env.DASHBOARD_PASSWORD ?? '').trim()
}

function mark(password: string): string {
  return createHmac('sha256', password).update('mcg-staff-v1').digest('base64url')
}

function sameSecret(given: string, expected: string): boolean {
  const left = createHash('sha256').update(given).digest()
  const right = createHash('sha256').update(expected).digest()
  return timingSafeEqual(left, right)
}

function cookieValue(header: string): string {
  for (const part of header.split(';')) {
    const split = part.indexOf('=')
    if (split === -1) continue
    if (part.slice(0, split).trim() === COOKIE) return part.slice(split + 1).trim()
  }
  return ''
}

function allowed(header: string, password: string): boolean {
  const got = cookieValue(header)
  const expected = mark(password)
  if (got.length !== expected.length) return false
  return timingSafeEqual(Buffer.from(got), Buffer.from(expected))
}

function safeNext(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/enter') || value.includes('\\')) return '/'
  return value.slice(0, 200)
}

function page(next: string | null, rejected: boolean): string {
  const note = rejected ? '<p style="color:#b3261e">That password is not right.</p>' : ''
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MCG Property</title><body style="margin:0;background:#f4f3f1;color:#1c1b1a;font-family:Inter,sans-serif"><main style="max-width:360px;margin:12vh auto;padding:24px"><h1 style="font-size:16px;margin:0 0 8px">MCG Property</h1><p style="color:#5f5d59">Enter the password to open the dashboard.</p>${note}<form method="post" action="/enter"><input type="hidden" name="next" value="${escapeHtml(safeNext(next))}"><label style="display:block;margin:16px 0 8px">Password<br><input type="password" name="password" autocomplete="current-password" required style="margin-top:6px;width:100%;box-sizing:border-box;padding:8px;border:1px solid #dcd9d5;border-radius:8px"></label><button type="submit" style="background:#2563eb;color:white;border:0;border-radius:8px;padding:8px 14px">Continue</button></form></main></body></html>`
}

function lockedPage(): string {
  return '<!doctype html><html lang="en"><meta charset="utf-8"><title>MCG Property</title><body style="margin:0;background:#f4f3f1;color:#1c1b1a;font-family:Inter,sans-serif"><main style="max-width:360px;margin:12vh auto;padding:24px"><h1 style="font-size:16px">MCG Property</h1><p>This page is locked.</p></main></body></html>'
}

export function bridgePath(path: string): boolean {
  return path === '/approvals/inbox' || path === '/approvals/inbox/chat' || path === '/approvals/inbox/media' || path === '/approvals/work'
}

export function staffMayEnter(
  request: IncomingMessage,
  response: ServerResponse,
  url: URL,
  read: (request: IncomingMessage, max?: number) => Promise<string>,
): boolean {
  if (process.env.VERCEL !== '1') return true
  const password = configuredPassword()
  const headers = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' }
  if (!password) {
    response.writeHead(503, headers)
    response.end(lockedPage())
    return false
  }
  if (request.method === 'POST' && url.pathname === '/enter') {
    void read(request, 2000)
      .then((body) => {
        const fields = new URLSearchParams(body)
        if (!sameSecret(fields.get('password') ?? '', password)) {
          response.writeHead(401, headers)
          response.end(page(fields.get('next'), true))
          return
        }
        response.writeHead(303, {
          location: safeNext(fields.get('next')),
          'set-cookie': `${COOKIE}=${mark(password)}; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=604800`,
          'cache-control': 'private, no-store',
        })
        response.end()
      })
      .catch(() => {
        response.writeHead(400, headers)
        response.end(page('/', false))
      })
    return false
  }
  const cookie = request.headers.cookie
  const header = Array.isArray(cookie) ? cookie.join('; ') : cookie ?? ''
  if (allowed(header, password)) return true
  response.writeHead(401, headers)
  response.end(page(`${url.pathname}${url.search}`, false))
  return false
}
