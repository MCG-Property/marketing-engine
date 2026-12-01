import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { memoryStore, submitForApproval, type ApprovalDraft } from '../src/approval/queue.ts'
import { imagePrompt } from '../src/content/image-prompt.ts'
import { acceptableCaption, topicDraft, topicDrafts } from '../src/content/topic-draft.ts'
import { deskViewFromPath, escapeHtml, renderAdmin, renderDashboard } from '../src/dashboard/render.ts'
import { applyDashboardAction, dashboardUrl } from '../src/dashboard/serve.ts'
import { webHandler } from '../api/index.ts'

const empty = { reviews: [], checks: [] }
const today = renderDashboard()
const content = renderDashboard(memoryStore(), undefined, [], empty, [], 'content', 'pillars')
const drafts = renderDashboard(memoryStore(), undefined, [], empty, [], 'content', 'drafts')
const approvals = renderDashboard(memoryStore(), undefined, [], empty, [], 'approvals')
const enquiries = renderDashboard(memoryStore(), undefined, [], empty, [], 'enquiries')
const reviews = renderDashboard(memoryStore(), undefined, [], empty, [], 'reviews')
const visibility = renderDashboard(memoryStore(), undefined, [], empty, [], 'visibility')
const performance = renderDashboard(memoryStore(), undefined, [], empty, [], 'performance')
const settings = renderDashboard(memoryStore(), undefined, [], empty, [], 'settings')
const team = renderDashboard(memoryStore(), undefined, [], empty, [], 'settings', 'profile', 0, null, [], [], { sel: 'team' })
const composer = renderDashboard(memoryStore(), undefined, [], empty, [], 'content', 'pillars', 0, null, [], [], { new: '1' })
const staffPages = [today, content, drafts, approvals, enquiries, reviews, visibility, performance, settings]

test('a topic draft stays inside the six topics and rejects invented claims', () => {
  assert.equal(topicDrafts().length, 6)
  assert.equal(topicDraft('not a topic'), null)
  const tip = topicDraft('property and market education')
  assert.equal(tip?.image, '/content/sample-generated-tip.jpg')
  assert.equal(acceptableCaption('Clear the benches before the photographer arrives.'), true)
  assert.equal(acceptableCaption('Guide price $900,000'), false)
  assert.equal(acceptableCaption('Sold last week'), false)
})

test('each topic asks for a new generic still and not a listing photograph', () => {
  const prompt = imagePrompt('people and trust', 'Sample team profile.', 'soft morning light')
  assert.match(prompt, /people and trust/)
  assert.match(prompt, /soft morning light/)
  assert.match(prompt, /Exclude all text/)
  assert.match(prompt, /no person in the frame/)
  assert.match(imagePrompt('listings and property stories', 'Sample listing.', 'late afternoon light', 'Open home'), /Open home/)
  assert.equal(prompt.includes('37-43'), false)
  const made = topicDraft('Shoalhaven life')
  assert.ok(made)
  const page = renderDashboard(memoryStore(), undefined, [], empty, [], 'content', 'pillars', 0, {
    ...made,
    image: '/content/generated/0123456789abcdef.png',
    svg: '',
    still: 'generated',
  })
  assert.match(page, /src="\/content\/generated\/0123456789abcdef.png"/)
  assert.match(page, /New still from the image model/)
})

test('escapes profile text', () => {
  assert.equal(escapeHtml(`<b>"&`), '&lt;b&gt;&quot;&amp;')
})

test('dashboard shows the marketing page and hides the engineering inventory', () => {
  assert.match(today, /Posts go out only after approval\./)
  assert.match(settings, /37-43 Kinghorne Street, Nowra NSW 2541/)
  assert.match(settings, /02 4418 1330/)
  assert.match(settings, /mcgproperty\.com\.au/)
  assert.match(settings, /Monday to Friday, 9am to 6pm/)
  assert.match(settings, /Real estate agency/)
  assert.match(settings, /Increase customer reach and land more leads/)
  assert.match(today, /href="\/content"/)
  assert.match(today, /href="\/approvals"/)
  assert.match(today, /href="\/enquiries"/)
  assert.match(today, /href="\/reviews"/)
  assert.match(today, /href="\/visibility"/)
  assert.match(today, /href="\/performance"/)
  assert.match(today, /aria-current="page"/)
  assert.match(content, /No campaign dates\. Marketing is ongoing\./)
  assert.match(content, /Team profile/)
  assert.match(content, /Upcoming/)
  assert.match(composer, /<select id="type" name="type"/)
  for (const label of ['New listing', 'Open home', 'Auction', 'Sold', 'Property feature', 'Market update', 'Property tip', 'Local spotlight', 'Team profile', 'Community event']) {
    assert.match(composer, new RegExp(`>${label}</option>`))
  }
  assert.match(composer, /Generate draft/)
  assert.match(composer, /Send for approval/)
  assert.equal(content.includes('beginPublish'), false)
  assert.equal(composer.includes('beginPublish'), false)
  assert.match(drafts, /Market update/)
  assert.match(drafts, /Drafting/)
  assert.match(today, /<a href="\/"[^>]*>MCG Property<\/a>/)
  assert.match(today, /Posting on/)
  assert.match(today, />Inbox</)
  assert.match(today, />Results</)
  assert.match(today, /href="\/ads"/)
  assert.match(today, /href="\/crew"/)
  assert.match(today, /href="\/settings"/)
  assert.equal(today.includes('/brand/logo-wide.jpg'), false)
  assert.match(team, /Cindy McGillivray/)
  assert.match(team, /Social media and branding/)
  assert.match(approvals, /New post/)
  assert.equal(approvals.includes('Y = Approve'), false)
  assert.match(enquiries, /Complaint/)
  assert.match(reviews, /No reviews yet\./)
  assert.match(visibility, /02 4418 1330/)
  assert.match(visibility, />Phone</)
  assert.match(performance, /not connected, so these are not results/)
  assert.match(performance, /href="\/performance\/report"/)
  assert.match(approvals, /WhatsApp connected/)
  assert.match(approvals, /No WhatsApp messages have arrived on this page yet\./)
  assert.equal(approvals.includes('name="action" value="whatsapp"'), false)
  assert.equal(content.includes('?item='), false)
  assert.equal(deskViewFromPath('/content/drafts').panel, 'drafts')
  assert.equal(deskViewFromPath('/content/pillars/2').item, 2)
  assert.equal(deskViewFromPath('/visibility/phone').panel, 'phone')
  assert.equal(deskViewFromPath('/channels').page, 'today')
  for (const page of staffPages) {
    if (page !== enquiries) assert.equal(page.includes('Send reply'), false)
    assert.equal(page.includes('action="/inbox"'), false)
    assert.equal(page.includes('Waiting for MCG'), false)
    assert.equal(page.includes('database host'), false)
    assert.equal(page.includes('unassigned'), false)
  }
  const title = (page: string) => [...page.matchAll(/<h1[^>]*>(.*?)<\/h1>/g)].map((match) => match[1])
  assert.deepEqual(title(today), ['Today'])
  assert.deepEqual(title(content), ['Content'])
  assert.deepEqual(title(drafts), ['Content'])
  assert.deepEqual(title(approvals), ['Approvals'])
  assert.deepEqual(title(enquiries), ['Inbox'])
  assert.deepEqual(title(reviews), ['Reviews'])
  assert.deepEqual(title(visibility), ['Visibility'])
  assert.deepEqual(title(performance), ['Results'])
})

test('rendered page has no secrets or operations jargon', () => {
  for (const page of staffPages) {
    for (const word of ['DATABASE_URL', 'token', 'cron', 'pg-boss', 'PUBLISHING_ENABLED']) {
      assert.equal(page.includes(word), false, word)
    }
    assert.equal(page.includes('/admin'), false)
    assert.equal(page.includes('inbox.failed'), false)
  }
})

test('admin view keeps alerts and switches off the staff page', () => {
  const admin = renderAdmin(
    [{ event: 'inbox.failed', timestamp: '2026-11-20T00:00:00.000Z' }],
    [{ name: 'PUBLISHING_ENABLED', enabled: false }],
  )
  assert.match(admin, /inbox.failed/)
  assert.match(admin, /PUBLISHING_ENABLED: off/)
  assert.match(admin, /Worker stopped/)
  assert.equal(today.includes('inbox.failed'), false)
})

test('a real draft can be answered and a send does not go out', async () => {
  const store = memoryStore()
  const item: ApprovalDraft = {
    id: 'C104',
    status: 'DRAFT',
    currentVersion: 1,
    sample: false,
    template: 'PROPERTY TIP',
    title: 'Prepare the home',
    caption: 'Clear the benches.',
    schedule: null,
  }
  store.items.set(item.id, item)
  submitForApproval(store, 'C104')
  const queued = renderDashboard(store, undefined, [], empty, [], 'approvals')
  assert.match(queued, /MCG CONTENT APPROVAL #C104/)
  assert.match(queued, /Y = Approve/)
  assert.match(queued, /Facebook \+ Instagram/)
  assert.equal(queued.includes('PUBLISHING_ENABLED'), false)
  assert.equal(await applyDashboardAction(store, { action: 'decide', reply: 'Y C104' }), 'recorded')
  assert.equal(store.items.get('C104')?.status, 'APPROVED')
  assert.equal(await applyDashboardAction(store, { action: 'send', id: 'C104' }), 'not-sent')
  assert.equal(store.publications.length, 0)
})

test('worker entry starts the queue process and does not publish', () => {
  const worker = readFileSync(new URL('../src/queue/serve.ts', import.meta.url), 'utf8')
  assert.match(worker, /startWorker/)
  assert.equal(worker.includes('beginPublish'), false)
})

test('an approval request can be answered on the page and is not published', async () => {
  const previous = process.env.APPROVAL_BRIDGE_SECRET
  const previousDatabase = process.env.DATABASE_URL
  process.env.APPROVAL_BRIDGE_SECRET = 'test-bridge-secret'
  delete process.env.DATABASE_URL
  try {
    const denied = await webHandler(new Request('http://127.0.0.1/approvals/inbox', {
      method: 'POST',
      headers: { authorization: 'Bearer wrong', 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'C204', kind: 'post', channel: 'Facebook + Instagram', text: 'Clear the benches.' }),
    }))
    assert.equal(denied.status, 401)
    const workDenied = await webHandler(new Request('http://127.0.0.1/approvals/work', { method: 'POST' }))
    assert.equal(workDenied.status, 401)
    const posted = await webHandler(new Request('http://127.0.0.1/approvals/inbox', {
      method: 'POST',
      headers: { authorization: 'Bearer test-bridge-secret', 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'C204', kind: 'post', channel: 'Facebook + Instagram', text: 'Clear the benches.' }),
    }))
    assert.equal(posted.status, 200)
    const page = await webHandler(new Request('http://127.0.0.1/approvals'))
    const html = await page.text()
    assert.match(html, /C204/)
    assert.match(html, /Clear the benches\./)
    assert.equal(html.includes('test-bridge-secret'), false)
    assert.equal(html.includes('beginPublish'), false)
    const decided = await webHandler(new Request('http://127.0.0.1/approvals', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'action=bridge&id=C204&reply=Y',
    }))
    assert.equal(decided.status, 303)
    const listed = await webHandler(new Request('http://127.0.0.1/approvals/inbox', {
      headers: { authorization: 'Bearer test-bridge-secret' },
    }))
    const body = await listed.json() as { items: { id: string; decision: string | null }[] }
    assert.equal(body.items.find((item) => item.id === 'C204')?.decision, 'Y')
    const chat = await webHandler(new Request('http://127.0.0.1/approvals/inbox/chat', {
      method: 'POST',
      headers: { authorization: 'Bearer test-bridge-secret', 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'm204', role: 'request', text: 'Benches stay clear.' }),
    }))
    assert.equal(chat.status, 200)
    const shown = await webHandler(new Request('http://127.0.0.1/approvals'))
    const shownHtml = await shown.text()
    assert.match(shownHtml, /Benches stay clear\./)
    assert.match(shownHtml, /name="action" value="chat"/)
    assert.match(shownHtml, /id="whatsapp-log"/)
    const live = await webHandler(new Request('http://127.0.0.1/approvals/chat'))
    const liveBody = await live.json() as { lines: { text: string }[] }
    assert.equal(live.status, 200)
    assert.equal(liveBody.lines.some((line) => line.text === 'Benches stay clear.'), true)
    const still = Buffer.alloc(40, 7)
    const savedStill = await webHandler(new Request('http://127.0.0.1/approvals/inbox/media?id=C204', {
      method: 'POST',
      headers: { authorization: 'Bearer test-bridge-secret', 'content-type': 'image/png' },
      body: still,
    }))
    assert.equal(savedStill.status, 200)
    const picture = await webHandler(new Request('http://127.0.0.1/approvals/media/C204'))
    assert.equal(picture.status, 200)
    assert.equal(picture.headers.get('content-type'), 'image/png')
    assert.equal((await picture.arrayBuffer()).byteLength, 40)
    const withStill = await webHandler(new Request('http://127.0.0.1/approvals'))
    assert.match(await withStill.text(), /\/approvals\/media\/C204/)
  } finally {
    if (previous === undefined) delete process.env.APPROVAL_BRIDGE_SECRET
    else process.env.APPROVAL_BRIDGE_SECRET = previous
    if (previousDatabase === undefined) delete process.env.DATABASE_URL
    else process.env.DATABASE_URL = previousDatabase
  }
})

test('the hosted handler returns the staff page', async () => {
  const response = await webHandler(new Request('http://127.0.0.1/?notice=not-sent'))
  const html = await response.text()
  assert.equal(response.status, 200)
  assert.match(html, /<h1[^>]*>Today<\/h1>/)
  assert.match(html, /Needs you/)
  assert.equal(html.includes('/admin'), false)
  const figures = await webHandler(new Request('http://127.0.0.1/performance'))
  assert.equal(figures.status, 200)
  assert.match(await figures.text(), /<h1[^>]*>Results<\/h1>/)
  const draftPage = await webHandler(new Request('http://127.0.0.1/content/drafts'))
  const draftHtml = await draftPage.text()
  assert.match(draftHtml, /<h1[^>]*>Content<\/h1>/)
  assert.match(draftHtml, /New post/)
  assert.equal(draftHtml.includes('beginPublish'), false)
})

test('a hosted rewrite keeps the visitor path', () => {
  const url = dashboardUrl({ url: '/api?path=/admin&notice=not-sent' })
  assert.equal(url.pathname, '/admin')
  assert.equal(url.searchParams.get('notice'), 'not-sent')
  assert.equal(url.searchParams.get('path'), null)
})

test('server source is loopback and the page module does not publish', () => {
  const server = readFileSync(new URL('../src/dashboard/serve.ts', import.meta.url), 'utf8')
  const view = readFileSync(new URL('../src/dashboard/render.ts', import.meta.url), 'utf8')
  assert.match(server, /127\.0\.0\.1/)
  assert.equal(server.includes('0.0.0.0'), false)
  assert.match(server, /server\.listen\(DASHBOARD_PORT, DASHBOARD_HOST\)/)
  assert.match(server, /canWrite\(postedRole/)
  assert.match(server, /path === '\/admin'/)
  assert.match(server, /path === '\/metrics'/)
  const api = readFileSync(new URL('../api/index.ts', import.meta.url), 'utf8')
  const hosted = readFileSync(new URL('../vercel.json', import.meta.url), 'utf8')
  assert.match(api, /handleDashboard/)
  assert.equal(hosted.includes('/api?path=/:path*'), true)
  assert.equal(hosted.includes('{src,brand,content/examples}/**'), true)
  for (const name of ['beginPublish', 'startWorker', 'createPool']) {
    assert.equal(view.includes(name), false, name)
    assert.equal(server.includes(name), false, name)
  }
})
