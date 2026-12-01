import { timingSafeEqual } from 'node:crypto'
import { createPool } from '../queue/jobs.ts'

export type BridgeDecision = 'Y' | 'N' | 'C'

export type BridgeItem = {
  id: string
  kind: 'post' | 'enquiry'
  channel: string
  text: string
  decision: BridgeDecision | null
  reply: string | null
  image?: string
}

type Sql = {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[] }>
}

const memory = new Map<string, BridgeItem>()
const order: string[] = []
let pool: Sql | null | undefined

function database(): Sql | null {
  if (pool !== undefined) return pool
  const url = process.env.DATABASE_URL
  pool = url ? createPool(url) : null
  return pool
}

async function query(sql: Sql, text: string, values: unknown[]) {
  try {
    return await sql.query(text, values)
  } catch (error) {
    const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : 'unknown'
    console.error('approval bridge query failed', code)
    return null
  }
}

export function bridgeAuthorized(header: string | undefined, secret: string | undefined): boolean {
  const match = /^Bearer\s+(\S+)$/i.exec(header ?? '')
  const offered = match?.[1] ?? ''
  if (!secret || !offered) return false
  const left = Buffer.from(offered)
  const right = Buffer.from(secret)
  if (left.length !== right.length) return false
  return timingSafeEqual(left, right)
}

export function bridgeDecision(reply: string): { decision: BridgeDecision; reply: string | null } | null {
  const trimmed = reply.trim()
  if (!trimmed) return null
  if (/^(y|yes|approve)$/i.test(trimmed)) return { decision: 'Y', reply: null }
  if (/^(n|no|reject)$/i.test(trimmed)) return { decision: 'N', reply: null }
  const change = /^c\b/i.test(trimmed) ? trimmed.replace(/^c\b/i, '').trim() : trimmed
  if (!change) return null
  return { decision: 'C', reply: change.slice(0, 2000) }
}

export function bridgeRequest(input: unknown): Pick<BridgeItem, 'id' | 'kind' | 'channel' | 'text'> | null {
  if (!input || typeof input !== 'object') return null
  const record = input as Record<string, unknown>
  const id = typeof record.id === 'string' ? record.id.trim() : ''
  const kind = record.kind === 'post' || record.kind === 'enquiry' ? record.kind : null
  const channel = typeof record.channel === 'string' ? record.channel.trim().slice(0, 80) : ''
  const text = typeof record.text === 'string' ? record.text.trim().slice(0, 4000) : ''
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id) || !kind || !channel || !text) return null
  return { id, kind, channel, text }
}

function remember(item: BridgeItem): BridgeItem {
  if (!memory.has(item.id)) order.unshift(item.id)
  memory.set(item.id, item)
  return item
}

function fromRow(row: Record<string, unknown>): BridgeItem | null {
  const requested = bridgeRequest({
    id: row.id,
    kind: row.kind,
    channel: row.channel,
    text: row.body,
  })
  if (!requested) return null
  const decision = row.decision === 'Y' || row.decision === 'N' || row.decision === 'C' ? row.decision : null
  const reply = typeof row.reply === 'string' ? row.reply : null
  const image = row.has_media === true ? `/approvals/media/${requested.id}` : undefined
  return { ...requested, decision, reply, image }
}

export async function submitBridge(input: Pick<BridgeItem, 'id' | 'kind' | 'channel' | 'text'>): Promise<BridgeItem | null> {
  const sql = database()
  if (!sql) {
    const existing = memory.get(input.id)
    if (existing?.decision) return existing
    return remember({ ...input, decision: null, reply: null })
  }
  const saved = await query(
    sql,
    `insert into approval_request (id, kind, channel, body)
     values ($1, $2, $3, $4)
     on conflict (id) do update set
       kind = excluded.kind,
       channel = excluded.channel,
       body = excluded.body
     where approval_request.decision is null
     returning id, kind, channel, body, decision, reply`,
    [input.id, input.kind, input.channel, input.text],
  )
  const row = saved?.rows[0] ? fromRow(saved.rows[0]) : null
  if (row) return remember(row)
  const current = await query(
    sql,
    'select id, kind, channel, body, decision, reply from approval_request where id = $1',
    [input.id],
  )
  const existing = current?.rows[0] ? fromRow(current.rows[0]) : null
  return existing ? remember(existing) : null
}

export async function decideBridge(id: string, reply: string): Promise<BridgeItem | null> {
  const decision = bridgeDecision(reply)
  if (!decision || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id)) return null
  const sql = database()
  if (!sql) {
    const existing = memory.get(id)
    if (!existing) return null
    if (existing.decision) return existing
    return remember({ ...existing, decision: decision.decision, reply: decision.reply })
  }
  const saved = await query(
    sql,
    `update approval_request
     set decision = $2, reply = $3, decided_at = now()
     where id = $1 and decision is null
     returning id, kind, channel, body, decision, reply`,
    [id, decision.decision, decision.reply],
  )
  const row = saved?.rows[0] ? fromRow(saved.rows[0]) : null
  if (row) return remember(row)
  const current = await query(
    sql,
    'select id, kind, channel, body, decision, reply from approval_request where id = $1',
    [id],
  )
  const existing = current?.rows[0] ? fromRow(current.rows[0]) : null
  return existing ? remember(existing) : null
}

export type ChatLine = {
  id: string
  role: 'request' | 'reply'
  text: string
}

const chatMemory = new Map<string, ChatLine>()
const chatOrder: string[] = []

export function chatMessage(input: unknown): ChatLine | null {
  if (!input || typeof input !== 'object') return null
  const record = input as Record<string, unknown>
  const id = typeof record.id === 'string' ? record.id.trim() : ''
  const role = record.role === 'request' || record.role === 'reply' ? record.role : null
  const text = typeof record.text === 'string' ? record.text.trim().slice(0, 4000) : ''
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id) || !role || !text) return null
  return { id, role, text }
}

function rememberChat(line: ChatLine): ChatLine {
  if (!chatMemory.has(line.id)) chatOrder.push(line.id)
  chatMemory.set(line.id, line)
  return line
}

function chatFromRow(row: Record<string, unknown>): ChatLine | null {
  return chatMessage({ id: row.id, role: row.role, text: row.body })
}

export async function submitChat(input: ChatLine): Promise<ChatLine | null> {
  const sql = database()
  if (!sql) return rememberChat(chatMemory.get(input.id) ?? input)
  const saved = await query(
    sql,
    `insert into approval_chat (id, role, body)
     values ($1, $2, $3)
     on conflict (id) do nothing
     returning id, role, body`,
    [input.id, input.role, input.text],
  )
  const row = saved?.rows[0] ? chatFromRow(saved.rows[0]) : null
  if (row) return rememberChat(row)
  const current = await query(sql, 'select id, role, body from approval_chat where id = $1', [input.id])
  const existing = current?.rows[0] ? chatFromRow(current.rows[0]) : null
  return existing ? rememberChat(existing) : null
}

export async function listChat(): Promise<ChatLine[]> {
  const sql = database()
  if (!sql) return chatOrder.map((id) => chatMemory.get(id)).filter((line): line is ChatLine => Boolean(line)).slice(-40)
  const found = await query(
    sql,
    `select id, role, body
     from (
       select id, role, body, created_at
       from approval_chat
       order by created_at desc
       limit 40
     ) recent
     order by created_at asc`,
    [],
  )
  if (!found) return []
  return found.rows.map(chatFromRow).filter((line): line is ChatLine => Boolean(line))
}

export async function listBridge(): Promise<BridgeItem[]> {
  const sql = database()
  if (!sql) return order.map((id) => memory.get(id)).filter((item): item is BridgeItem => Boolean(item)).slice(0, 30)
  const found = await query(
    sql,
    `select id, kind, channel, body, decision, reply, (media is not null) as has_media
     from approval_request
     order by created_at desc
     limit 30`,
    [],
  )
  if (!found) return []
  return found.rows.map(fromRow).filter((item): item is BridgeItem => Boolean(item))
}

const mediaMemory = new Map<string, { type: string; bytes: Buffer }>()

export async function saveDraftMedia(id: string, type: string, bytes: Buffer): Promise<boolean> {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id)) return false
  if (type !== 'image/jpeg' && type !== 'image/png') return false
  if (bytes.length < 32 || bytes.length > 1_500_000) return false
  const sql = database()
  if (!sql) {
    const existing = memory.get(id)
    if (!existing) return false
    mediaMemory.set(id, { type, bytes })
    existing.image = `/approvals/media/${id}`
    return true
  }
  const saved = await query(
    sql,
    'update approval_request set media = $2, media_type = $3 where id = $1 returning id',
    [id, bytes, type],
  )
  return Boolean(saved?.rows[0])
}

export async function readDraftMedia(id: string): Promise<{ type: string; bytes: Buffer } | null> {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,39}$/.test(id)) return null
  const sql = database()
  if (!sql) return mediaMemory.get(id) ?? null
  const found = await query(sql, 'select media, media_type from approval_request where id = $1', [id])
  const row = found?.rows[0]
  const type = row?.media_type === 'image/png' ? 'image/png' : 'image/jpeg'
  const bytes = row?.media
  if (!Buffer.isBuffer(bytes) || bytes.length < 32) return null
  return { type, bytes }
}
