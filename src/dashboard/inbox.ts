import { killSwitchesFromRows } from '../config/kill-switches.ts'
import { routeEnquiry, type RoutedEnquiry } from '../community/intake.ts'

export type EnquiryLine = { from: string; text: string }

export type Enquiry = {
  channel: string
  personId: string
  person: string
  text: string
  externalId: string | null
  lines?: EnquiryLine[]
  more?: boolean
} & RoutedEnquiry

type GraphList<T> = { data?: T[] }
type GraphPerson = { id?: string; name?: string }
type GraphMessage = { id?: string; message?: string; text?: string; from?: GraphPerson; username?: string }
type GraphThread = {
  id?: string
  participants?: GraphList<GraphPerson>
  messages?: GraphList<GraphMessage>
}
type GraphPost = { comments?: GraphList<GraphMessage> }
type GraphPayload = {
  data?: GraphThread[]
  paging?: { cursors?: { after?: string } }
  error?: { message?: string }
}
type GraphPosts = {
  data?: GraphPost[]
  paging?: { cursors?: { after?: string } }
  error?: { message?: string }
}

const VERSION = 'v22.0'
const PAGE_LIMIT = '25'
const PAGE_COUNT = 4

function clean(value: string | undefined, max = 2000): string {
  return (value ?? '').replace(/EAA[A-Za-z0-9]+/g, '').slice(0, max)
}

function customerEnquiry(
  channel: string,
  personId: string,
  person: string,
  text: string,
  externalId: string | null,
): Enquiry {
  return { channel, personId, person, text, externalId, ...routeEnquiry(text) }
}

function failed(channel: string, text: string): Enquiry {
  return {
    channel,
    personId: '',
    person: channel,
    text,
    externalId: null,
    classification: 'UNKNOWN',
    status: 'ignored',
    suggestedReply: null,
    assignedTo: null,
  }
}

function threads(payload: GraphPayload, channel: string, ownIds: Set<string>): Enquiry[] {
  if (payload.error) {
    return [failed(channel, clean(payload.error.message) || 'Messages could not be loaded.')]
  }
  return (payload.data ?? []).flatMap((thread) => {
    const people = thread.participants?.data ?? []
    const person = people.find((item) => item.id && !ownIds.has(item.id))
    const latest = thread.messages?.data?.[0]
    if (!person?.id) return []
    return [customerEnquiry(channel, person.id, person.name || person.id, latest?.message || 'Attachment', thread.id ?? null)]
  })
}

function commentEnquiries(payload: GraphPosts, channel: string): Enquiry[] {
  if (payload.error) return []
  return (payload.data ?? []).flatMap((post) =>
    (post.comments?.data ?? []).flatMap((comment) => {
      const text = comment.message || comment.text
      if (!text) return []
      const id = comment.from?.id || ''
      const person = comment.from?.name || comment.username || channel
      return [customerEnquiry(channel, /^\d+$/.test(id) ? id : '', person, text, comment.id ?? null)]
    }),
  )
}

async function graphGet(
  url: URL,
  token: string,
  fetchImpl: typeof fetch,
): Promise<GraphPosts> {
  const response = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` } })
  const payload = await response.json() as GraphPosts
  if (!response.ok || payload.error) return { error: { message: 'Comments could not be loaded.' } }
  return payload
}

function conversationUrl(pageId: string, platform: string, after: string): URL {
  const url = new URL(`https://graph.facebook.com/${VERSION}/${pageId}/conversations`)
  url.searchParams.set('platform', platform)
  url.searchParams.set('fields', 'participants,messages.limit(1){message,from}')
  url.searchParams.set('limit', PAGE_LIMIT)
  if (after) url.searchParams.set('after', after)
  return url
}

export async function loadEnquiries(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<Enquiry[]> {
  const pageId = env.META_PAGE_ID
  const token = env.META_PAGE_ACCESS_TOKEN
  if (!pageId || !token) return []
  const ownIds = new Set([pageId, env.META_INSTAGRAM_ACCOUNT_ID].filter((id): id is string => Boolean(id)))
  const loadPlatform = async (platform: 'messenger' | 'instagram', channel: string): Promise<Enquiry[]> => {
    const collected: GraphThread[] = []
    let after = ''
    for (let page = 0; page < PAGE_COUNT; page += 1) {
      let payload: GraphPayload
      try {
        const response = await fetchImpl(conversationUrl(pageId, platform, after), { headers: { authorization: `Bearer ${token}` } })
        payload = await response.json() as GraphPayload
      } catch {
        return collected.length === 0 ? [failed(channel, 'Messages could not be loaded.')] : threads({ data: collected }, channel, ownIds)
      }
      if (payload.error) {
        return collected.length === 0
          ? [failed(channel, clean(payload.error.message, 240) || 'Messages could not be loaded.')]
          : threads({ data: collected }, channel, ownIds)
      }
      const batch = payload.data ?? []
      collected.push(...batch)
      const next = payload.paging?.cursors?.after ?? ''
      if (!next || batch.length === 0 || page === PAGE_COUNT - 1) break
      after = next
    }
    return threads({ data: collected }, channel, ownIds)
  }
  const [messenger, instagram] = await Promise.all([
    loadPlatform('messenger', 'Messenger'),
    loadPlatform('instagram', 'Instagram'),
  ])
  return [...messenger, ...instagram]
}

export async function loadComments(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<{ items: Enquiry[]; audit: string | null }> {
  const pageId = env.META_PAGE_ID
  const token = env.META_PAGE_ACCESS_TOKEN
  if (!pageId || !token) return { items: [], audit: null }
  const calls: { path: string; fields: string; channel: string }[] = [
    { path: `${pageId}/feed`, fields: 'comments.limit(25){id,message,from}', channel: 'Facebook comment' },
  ]
  if (env.META_INSTAGRAM_ACCOUNT_ID) {
    calls.push({
      path: `${env.META_INSTAGRAM_ACCOUNT_ID}/media`,
      fields: 'comments.limit(25){id,text,username}',
      channel: 'Instagram comment',
    })
  }
  const items: Enquiry[] = []
  let failed = false
  for (const call of calls) {
    let after = ''
    for (let page = 0; page < PAGE_COUNT; page += 1) {
      const url = new URL(`https://graph.facebook.com/${VERSION}/${call.path}`)
      url.searchParams.set('fields', call.fields)
      url.searchParams.set('limit', PAGE_LIMIT)
      if (after) url.searchParams.set('after', after)
      try {
        const payload = await graphGet(url, token, fetchImpl)
        if (payload.error) {
          failed = true
          break
        }
        items.push(...commentEnquiries(payload, call.channel))
        const next = payload.paging?.cursors?.after ?? ''
        const batch = payload.data ?? []
        if (!next || batch.length === 0 || page === PAGE_COUNT - 1) break
        after = next
      } catch {
        failed = true
        break
      }
    }
  }
  return { items, audit: failed ? 'Comments could not be loaded.' : null }
}

export async function loadEnquiryThread(
  item: Pick<Enquiry, 'channel' | 'externalId' | 'person'>,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<{ lines: EnquiryLine[]; more: boolean }> {
  const id = item.externalId
  const pageId = env.META_PAGE_ID
  const token = env.META_PAGE_ACCESS_TOKEN
  if (!id || !pageId || !token) return { lines: [], more: false }
  const ownIds = new Set([pageId, env.META_INSTAGRAM_ACCOUNT_ID].filter((id): id is string => Boolean(id)))
  const comment = item.channel === 'Facebook comment' || item.channel === 'Instagram comment'
  const edge = item.channel === 'Instagram comment' ? 'replies' : comment ? 'comments' : 'messages'
  const fields = item.channel === 'Instagram comment' ? 'text,username' : 'message,from'
  const lines: EnquiryLine[] = []
  let after = ''
  let more = false
  for (let page = 0; page < PAGE_COUNT; page += 1) {
    const url = new URL(`https://graph.facebook.com/${VERSION}/${encodeURIComponent(id)}/${edge}`)
    url.searchParams.set('fields', fields)
    url.searchParams.set('limit', PAGE_LIMIT)
    if (after) url.searchParams.set('after', after)
    let payload: GraphPayload
    try {
      const response = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` } })
      payload = await response.json() as GraphPayload
    } catch {
      break
    }
    if (payload.error) break
    const batch = (payload.data ?? []) as GraphMessage[]
    for (const row of batch) {
      const text = clean(row.message || row.text)
      if (!text) continue
      const fromId = row.from?.id
      const from = fromId && ownIds.has(fromId) ? 'MCG Property' : row.from?.name || row.username || item.person || 'Customer'
      lines.push({ from, text })
    }
    const next = payload.paging?.cursors?.after ?? ''
    if (!next || batch.length === 0) break
    if (page === PAGE_COUNT - 1) {
      more = true
      break
    }
    after = next
  }
  lines.reverse()
  return { lines, more }
}

export async function sendEnquiryReply(
  input: {
    personId: string
    text: string
    approved?: boolean
    staffSend?: boolean
    channel?: string
    commentId?: string | null
  },
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
  rows: readonly { name: string; enabled: boolean }[] = [],
): Promise<'sent' | 'not-sent'> {
  const flags = killSwitchesFromRows(rows)
  const text = input.text.trim().slice(0, 2000)
  if (!input.approved || !text) return 'not-sent'
  if (!input.staffSend && !flags.COMMUNITY_REPLY_ENABLED) return 'not-sent'
  const pageId = env.META_PAGE_ID
  const token = env.META_PAGE_ACCESS_TOKEN
  if (!pageId || !token) return 'not-sent'
  const comment = input.channel === 'Facebook comment' || input.channel === 'Instagram comment'
  if (comment) {
    if (!input.commentId) return 'not-sent'
    const edge = input.channel === 'Instagram comment' ? 'replies' : 'comments'
    const response = await fetchImpl(`https://graph.facebook.com/${VERSION}/${encodeURIComponent(input.commentId)}/${edge}`, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ message: text }),
    })
    return response.ok ? 'sent' : 'not-sent'
  }
  if (!/^\d+$/.test(input.personId)) return 'not-sent'
  const response = await fetchImpl(`https://graph.facebook.com/${VERSION}/${pageId}/messages`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      recipient: { id: input.personId },
      message: { text },
      messaging_type: 'RESPONSE',
    }),
  })
  return response.ok ? 'sent' : 'not-sent'
}
