import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { pathToFileURL } from 'node:url'
import { applyReply, memoryStore, type MemoryStore } from '../approval/queue.ts'
import { applyCommunityPost, emptyDesk } from '../community/desk.ts'
import { applyStaffReply, enquiryKey, prepareEnquiries } from '../community/prepare.ts'
import { whatsappNotice } from '../community/intake.ts'
import { bridgeAuthorized, bridgeRequest, chatMessage, decideBridge, listBridge, listChat, readDraftMedia, saveDraftMedia, submitBridge, submitChat } from '../approval/bridge.ts'
import { draftPrompt, draftTopicCaption, draftWithMarketingModel, generateStill, latestStaffText, notifyCindy } from '../community/remote.ts'
import { imageLights, imagePrompt } from '../content/image-prompt.ts'
import { topicDraft, type TopicDraft } from '../content/topic-draft.ts'
import { postType } from '../content/post-types.ts'
import {
  loadCommunityDesk,
  loadManualMetrics,
  loadStoredEnquiry,
  loadSwitchRows,
  markNoticeSent,
  markStaffReplyApplied,
  noticeWasSent,
  saveManualMetric,
  saveManualReviewRow,
  saveStoredEnquiry,
  saveVisibilityRow,
  staffReplyApplied,
} from '../community/store.ts'
import { canWrite, postedRole } from '../auth/roles.ts'
import { brandLogoPath } from '../config/brand.ts'
import { createAuditEvent } from '../domain/audit.ts'
import { parseManualMetric } from '../metrics/record.ts'
import { adapterFor } from '../providers/adapters.ts'
import { publishRun } from '../providers/publish-run.ts'
import { loadComments, loadEnquiries, loadEnquiryThread, sendEnquiryReply } from './inbox.ts'
import { bridgePath, staffMayEnter } from './gate.ts'
import { deskViewFromPath, renderAdmin, renderDashboard } from './render.ts'

export const DASHBOARD_HOST = '127.0.0.1'
export const DASHBOARD_PORT = 8787

const dashboardStore = memoryStore()
const desk = emptyDesk()
let latestTopic: (TopicDraft & { from: 'model' | 'template'; still: 'generated' | 'missed' }) | null = null

function storeStill(bytes: Buffer): string {
  const ext = bytes[0] === 0xff && bytes[1] === 0xd8 ? 'jpg' : 'png'
  const name = `${randomBytes(8).toString('hex')}.${ext}`
  const dir = join(tmpdir(), 'mcg-generated')
  mkdirSync(dir, { recursive: true })
  writeFileSync(join(dir, name), bytes)
  const preview = '/tmp/mcg-ui/content'
  if (existsSync(preview)) {
    mkdirSync(join(preview, 'generated'), { recursive: true })
    writeFileSync(join(preview, 'generated', name), bytes)
  }
  return `/content/generated/${name}`
}

export async function applyDashboardAction(
  store: MemoryStore,
  fields: { action: string; reply?: string; id?: string },
): Promise<'recorded' | 'not-sent'> {
  if (fields.action === 'decide') {
    applyReply(store, fields.reply ?? '', 'Cindy McGillivray')
    return 'recorded'
  }
  if (fields.action === 'send') {
    try {
      await publishRun({
        store,
        id: fields.id ?? '',
        actorRole: 'PUBLISH',
        adapter: adapterFor({}),
      })
      return 'recorded'
    } catch {
      return 'not-sent'
    }
  }
  throw new Error('unknown action')
}

function note(event: string): void {
  // shortcut: one row per event name. Keep a history when the admin view needs repeated failures.
  if (dashboardStore.audits.some((item) => item.event === event)) return
  dashboardStore.audits.push(createAuditEvent({
    event,
    objectType: 'dashboard',
    objectId: event,
    actor: 'dashboard',
    result: 'failed',
    metadata: {},
  }))
}

function refuse(response: { writeHead: (code: number, headers: Record<string, string>) => void; end: (body?: string) => void }): void {
  response.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' })
  response.end('Not allowed.')
}

function readRaw(request: IncomingMessage, max: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = []
    let size = 0
    request.on('data', (chunk: Buffer) => {
      size += chunk.length
      if (size > max) {
        request.destroy()
        reject(new Error('body too large'))
        return
      }
      chunks.push(chunk)
    })
    request.on('end', () => resolve(Buffer.concat(chunks)))
    request.on('error', reject)
  })
}
function readBody(request: IncomingMessage, max = 4096): Promise<string> {
  return readRaw(request, max).then((body) => body.toString('utf8'))
}

function repoFile(relative: string): Buffer {
  const local = new URL(`../../${relative}`, import.meta.url)
  if (existsSync(local)) return readFileSync(local)
  return readFileSync(new URL(relative, pathToFileURL(`${process.cwd()}/`)))
}

export function dashboardUrl(request: { url?: string }): URL {
  const url = new URL(request.url ?? '/', 'http://127.0.0.1')
  if (url.pathname !== '/api' && url.pathname !== '/api/index') return url
  const next = url.searchParams.get('path')
  if (!next || !next.startsWith('/')) return url
  const rebuilt = new URL(next, 'http://127.0.0.1')
  url.searchParams.delete('path')
  for (const [key, value] of url.searchParams) rebuilt.searchParams.append(key, value)
  return rebuilt
}

function headerValue(request: IncomingMessage, name: string): string {
  const value = request.headers[name]
  return Array.isArray(value) ? value[0] ?? '' : value ?? ''
}

async function heldEnquiries() {
  const [enquiries, comments] = await Promise.all([
    loadEnquiries().catch(() => []),
    loadComments().catch(() => ({ items: [], audit: null })),
  ])
  return [...enquiries, ...comments.items]
}

async function enquiryWork(body: string): Promise<{ checked: number; key?: string; prompt?: string; saved?: boolean; notice?: string }> {
  const parsed = body.trim() ? JSON.parse(body) as { key?: unknown; reply?: unknown } : {}
  const key = typeof parsed.key === 'string' ? parsed.key.trim() : ''
  const reply = typeof parsed.reply === 'string' ? parsed.reply.trim().slice(0, 500) : ''
  const items = await heldEnquiries()
  if (key && reply && !/kill switch|publishing_enabled|community_reply/i.test(reply) && reply.length >= 8) {
    const item = items.find((entry) => enquiryKey(entry) === key && entry.status === 'draft')
    if (!item) return { checked: items.length, saved: false }
    const existing = await loadStoredEnquiry(key)
    if (existing?.suggestedReply) return { checked: items.length, saved: true }
    await saveStoredEnquiry(key, { ...item, suggestedReply: reply })
    await markNoticeSent(key)
    return {
      checked: items.length,
      saved: true,
      notice: whatsappNotice({ channel: item.channel, classification: item.classification, suggestedReply: reply }),
    }
  }
  for (const item of items) {
    if (item.status !== 'draft') continue
    const itemKey = enquiryKey(item)
    const existing = await loadStoredEnquiry(itemKey)
    if (existing?.suggestedReply || (existing && existing.status !== 'draft')) continue
    return { checked: items.length, key: itemKey, prompt: draftPrompt(item.text) }
  }
  return { checked: items.length }
}

export function handleDashboard(request: IncomingMessage, response: ServerResponse): void {
    const url = dashboardUrl(request)
    const path = url.pathname
    if (!bridgePath(path) && !staffMayEnter(request, response, url, readBody)) return
    if (path === '/approvals/inbox') {
      if (!bridgeAuthorized(headerValue(request, 'authorization'), process.env.APPROVAL_BRIDGE_SECRET)) {
        response.writeHead(401, { 'content-type': 'application/json; charset=utf-8' })
        response.end('{"error":"unauthorized"}')
        return
      }
      if (request.method === 'GET') {
        void Promise.all([listBridge(), listChat()])
          .then(([items, chat]) => {
            response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
            response.end(JSON.stringify({ items, chat }))
          })
          .catch(() => {
            response.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
            response.end('{"error":"unavailable"}')
          })
        return
      }
      if (request.method === 'POST') {
        void readBody(request, 12000)
          .then(async (body) => {
            const requested = bridgeRequest(JSON.parse(body) as unknown)
            if (!requested) {
              response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
              response.end('{"error":"invalid"}')
              return
            }
            const saved = await submitBridge(requested)
            if (!saved) {
              response.writeHead(503, { 'content-type': 'application/json; charset=utf-8' })
              response.end('{"error":"unavailable"}')
              return
            }
            response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
            response.end(JSON.stringify({ item: saved }))
          })
          .catch(() => {
            response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
            response.end('{"error":"invalid"}')
          })
        return
      }
      response.writeHead(405, { 'content-type': 'application/json; charset=utf-8' })
      response.end('{"error":"method"}')
      return
    }
    if (path === '/approvals/inbox/chat') {
      if (!bridgeAuthorized(headerValue(request, 'authorization'), process.env.APPROVAL_BRIDGE_SECRET)) {
        response.writeHead(401, { 'content-type': 'application/json; charset=utf-8' })
        response.end('{"error":"unauthorized"}')
        return
      }
      if (request.method !== 'POST') {
        response.writeHead(405, { 'content-type': 'application/json; charset=utf-8' })
        response.end('{"error":"method"}')
        return
      }
      void readBody(request, 12000)
        .then(async (body) => {
          const line = chatMessage(JSON.parse(body) as unknown)
          const saved = line ? await submitChat(line) : null
          if (!line) {
            response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
            response.end('{"error":"invalid"}')
            return
          }
          if (!saved) {
            response.writeHead(503, { 'content-type': 'application/json; charset=utf-8' })
            response.end('{"error":"unavailable"}')
            return
          }
          response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
          response.end(JSON.stringify({ line: saved }))
        })
        .catch(() => {
          response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
          response.end('{"error":"invalid"}')
        })
      return
    }
    if (request.method === 'GET' && path === '/approvals/chat') {
      void listChat()
        .then((lines) => {
          response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
          response.end(JSON.stringify({ lines }))
        })
        .catch(() => {
          response.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
          response.end('{"error":"unavailable"}')
        })
      return
    }
    const media = /^\/approvals\/media\/([A-Za-z0-9][A-Za-z0-9_-]{0,39})$/.exec(path)
    if (request.method === 'GET' && media?.[1]) {
      const id = media[1]
      void readDraftMedia(id)
        .then((file) => {
          if (!file) {
            response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
            response.end('That still is not here.')
            return
          }
          response.writeHead(200, { 'content-type': file.type, 'cache-control': 'private, max-age=300' })
          response.end(file.bytes)
        })
        .catch(() => {
          response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
          response.end('That still is not here.')
        })
      return
    }
    if (request.method === 'POST' && path === '/approvals/inbox/media') {
      if (!bridgeAuthorized(headerValue(request, 'authorization'), process.env.APPROVAL_BRIDGE_SECRET)) {
        response.writeHead(401, { 'content-type': 'application/json; charset=utf-8' })
        response.end('{"error":"unauthorized"}')
        return
      }
      const id = url.searchParams.get('id') ?? ''
      const type = headerValue(request, 'content-type').split(';')[0]?.trim() || 'image/jpeg'
      void readRaw(request, 1_500_000)
        .then(async (bytes) => {
          const saved = await saveDraftMedia(id, type, bytes)
          response.writeHead(saved ? 200 : 400, { 'content-type': 'application/json; charset=utf-8' })
          response.end(saved ? '{"saved":true}' : '{"error":"invalid"}')
        })
        .catch(() => {
          response.writeHead(400, { 'content-type': 'application/json; charset=utf-8' })
          response.end('{"error":"invalid"}')
        })
      return
    }
    if (request.method === 'POST' && path === '/approvals/work') {
      if (!bridgeAuthorized(headerValue(request, 'authorization'), process.env.APPROVAL_BRIDGE_SECRET)) {
        response.writeHead(401, { 'content-type': 'application/json; charset=utf-8' })
        response.end('{"error":"unauthorized"}')
        return
      }
      void readBody(request, 8000)
        .then((body) => enquiryWork(body))
        .then((result) => {
          response.writeHead(200, { 'content-type': 'application/json; charset=utf-8' })
          response.end(JSON.stringify(result))
        })
        .catch(() => {
          response.writeHead(500, { 'content-type': 'application/json; charset=utf-8' })
          response.end('{"error":"unavailable"}')
        })
      return
    }
    if (request.method === 'POST' && path === '/approvals') {
      void readBody(request)
        .then(async (body) => {
          const fields = new URLSearchParams(body)
          if ((fields.get('action') ?? '') === 'chat') {
            const text = (fields.get('reply') ?? '').trim()
            const line = chatMessage({ id: `page${randomBytes(4).toString('hex')}`, role: 'reply', text })
            const saved = line ? await submitChat(line) : null
            response.writeHead(303, { location: saved ? '/approvals?notice=chat-saved' : '/approvals?notice=bridge-not-saved' })
            response.end()
            return
          }
          if ((fields.get('action') ?? '') === 'bridge') {
            const saved = await decideBridge(fields.get('id') ?? '', fields.get('reply') ?? '')
            response.writeHead(303, { location: saved ? '/approvals?notice=bridge-saved' : '/approvals?notice=bridge-not-saved' })
            response.end()
            return
          }
          const result = await applyDashboardAction(dashboardStore, {
            action: fields.get('action') ?? '',
            reply: fields.get('reply') ?? '',
            id: fields.get('id') ?? '',
          })
          if (result === 'not-sent') note('publish.failed')
          response.writeHead(303, { location: result === 'not-sent' ? '/approvals?notice=not-sent' : '/approvals' })
          response.end()
        })
        .catch(() => {
          response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
          response.end('That reply was not recorded.')
        })
      return
    }
    if (request.method === 'OPTIONS' && path === '/content/generate') {
      response.writeHead(204, {
        'access-control-allow-origin': 'http://127.0.0.1:8799',
        'access-control-allow-methods': 'POST',
        'access-control-allow-headers': 'content-type',
      })
      response.end()
      return
    }
    if (request.method === 'POST' && path === '/content/generate') {
      void readBody(request)
        .then(async (body) => {
          const fields = new URLSearchParams(body)
          const local = topicDraft(fields.get('topic') ?? '')
          const type = postType(fields.get('type') ?? '')
          if (!local || !type) {
            response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
            response.end('Choose a topic and a type.')
            return
          }
          const model = await draftTopicCaption(local.topic, local.caption, type.label).catch(() => null)
          const caption = model ?? local.caption
          const roll = randomBytes(1)[0] ?? 0
          const light = imageLights[roll % imageLights.length] ?? 'soft morning light'
          const still = await generateStill(imagePrompt(local.topic, caption, light, type.label)).catch(() => null)
          const image = still ? storeStill(still.bytes) : ''
          latestTopic = {
            ...local,
            title: `${local.topic} · ${type.label}`,
            template: type.id,
            caption,
            image: image || '',
            svg: image ? '' : local.svg,
            from: model ? 'model' : 'template',
            still: image ? 'generated' : 'missed',
          }
          response.writeHead(200, {
            'content-type': 'text/html; charset=utf-8',
            'access-control-allow-origin': 'http://127.0.0.1:8799',
          })
          response.end(renderDashboard(dashboardStore, undefined, [], { reviews: [], checks: [] }, [], 'content', 'pillars', 0, latestTopic))
        })
        .catch(() => {
          response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
          response.end('That caption was not written.')
        })
      return
    }
    const generated = path.match(/^\/content\/generated\/([a-f0-9]{16})\.(png|jpg)$/)
    if (generated && request.method === 'GET') {
      const file = join(tmpdir(), 'mcg-generated', `${generated[1]}.${generated[2]}`)
      if (!existsSync(file)) {
        response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' })
        response.end('That still is not here.')
        return
      }
      response.writeHead(200, { 'content-type': generated[2] === 'png' ? 'image/png' : 'image/jpeg' })
      response.end(readFileSync(file))
      return
    }
    if (path === '/content/sample-generated-tip.jpg') {
      const body = repoFile('content/examples/sample-generated-tip.jpg')
      response.writeHead(200, { 'content-type': 'image/jpeg' })
      response.end(body)
      return
    }
    const logo = path.startsWith('/brand/') ? brandLogoPath(path.slice('/brand/'.length)) : undefined
    if (logo) {
      const name = logo.slice('/brand/'.length)
      const body = repoFile(`brand/${name}`)
      const type = name.endsWith('.png') ? 'image/png' : 'image/jpeg'
      response.writeHead(200, { 'content-type': type })
      response.end(body)
      return
    }
    if (request.method === 'POST' && path === '/inbox') {
      void readBody(request)
        .then(() => {
          response.writeHead(303, { location: '/enquiries?notice=inbox-not-sent' })
          response.end()
        })
        .catch(() => {
          response.writeHead(303, { location: '/enquiries?notice=inbox-not-sent' })
          response.end()
        })
      return
    }
    if (request.method === 'POST' && path === '/enquiries') {
      void readBody(request)
        .then(async (body) => {
          const fields = new URLSearchParams(body)
          const reply = (fields.get('reply') ?? '').trim()
          const channel = (fields.get('channel') ?? '').slice(0, 80)
          const personId = (fields.get('person') ?? '').slice(0, 80)
          const target = (fields.get('target') ?? '').slice(0, 120)
          const [enquiries, comments] = await Promise.all([
            loadEnquiries().catch(() => []),
            loadComments().catch(() => ({ items: [], audit: null })),
          ])
          const items = [...enquiries, ...comments.items]
          const match = fields.get('action') === 'reply'
            ? items.find((item) => item.channel === channel && item.personId === personId && (item.externalId ?? '') === target)
            : undefined
          const result = match
            ? await sendEnquiryReply({
              personId: match.personId,
              text: reply,
              approved: true,
              staffSend: true,
              channel: match.channel,
              commentId: match.externalId,
            })
            : 'not-sent'
          const index = match ? Math.max(items.indexOf(match), 0) : 0
          response.writeHead(303, { location: `/enquiries?item=${index}&notice=${result === 'sent' ? 'inbox-sent' : 'inbox-not-sent'}` })
          response.end()
        })
        .catch(() => {
          response.writeHead(303, { location: '/enquiries?notice=inbox-not-sent' })
          response.end()
        })
      return
    }
    if (request.method === 'POST' && path === '/metrics') {
      void readBody(request)
        .then(async (body) => {
          const fields = new URLSearchParams(body)
          if (!canWrite(postedRole(fields.get('role')))) {
            refuse(response)
            return
          }
          await saveManualMetric(parseManualMetric(fields))
          response.writeHead(303, { location: '/admin' })
          response.end()
        })
        .catch(() => {
          response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
          response.end('That was not recorded.')
        })
      return
    }
    if (request.method === 'POST' && (path === '/reviews' || path === '/visibility')) {
      void readBody(request)
        .then(async (body) => {
          const fields = new URLSearchParams(body)
          if (!canWrite(postedRole(fields.get('role')))) {
            refuse(response)
            return
          }
          applyCommunityPost(path, {
            text: fields.get('text'),
            field: fields.get('field'),
            observed: fields.get('observed'),
          }, desk)
          const review = desk.reviews.at(-1)
          const check = desk.checks.at(-1)
          if (path === '/reviews' && review) await saveManualReviewRow(review)
          if (path === '/visibility' && check) await saveVisibilityRow(check)
          response.writeHead(303, { location: path })
          response.end()
        })
        .catch(() => {
          response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' })
          response.end('That was not recorded.')
        })
      return
    }
    if (request.method === 'GET' && path === '/admin') {
      void loadSwitchRows()
        .then((switches) => {
          response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
          response.end(renderAdmin(dashboardStore.audits, switches))
        })
        .catch(() => {
          response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
          response.end(renderAdmin(dashboardStore.audits, []))
        })
      return
    }
    const notice = url.searchParams.get('notice') ?? undefined
    const view = deskViewFromPath(path)
    const queryItem = url.searchParams.get('item')
    const parsed = queryItem === null ? view.item : Number(queryItem)
    const item = Number.isInteger(parsed) && parsed >= 0 ? parsed : 0
    const search: Record<string, string> = {}
    for (const [key, value] of url.searchParams) if (key !== 'notice') search[key] = value
    const paint = (requests: Awaited<ReturnType<typeof listBridge>> = [], chat: Awaited<ReturnType<typeof listChat>> = []) => {
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store' })
      response.end(renderDashboard(dashboardStore, notice, [], desk, [], view.page, view.panel, item, latestTopic, requests, chat, search))
    }
    if (view.page !== 'approvals') {
      paint()
      return
    }
    void Promise.all([listBridge().catch(() => []), listChat().catch(() => [])])
      .then(([requests, chat]) => paint(requests, chat))
      .catch(() => paint())
}

export function startDashboard(): void {
  if (DASHBOARD_HOST !== '127.0.0.1') {
    throw new Error('dashboard host must be 127.0.0.1')
  }
  const server = createServer(handleDashboard)
  const appEnv = process.env.APP_ENV
  console.error(appEnv === 'local' || appEnv === 'test' || appEnv === 'production' ? `APP_ENV ${appEnv}` : 'APP_ENV missing')
  server.listen(DASHBOARD_PORT, DASHBOARD_HOST)
}

const entry = process.argv[1]
if (entry && entry.endsWith('serve.ts') && import.meta.url === pathToFileURL(entry).href) {
  startDashboard()
}
