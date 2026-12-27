import { approvalMessage } from '../approval/message.ts'
import type { BridgeItem, ChatLine } from '../approval/bridge.ts'
import { memoryStore, type ApprovalDraft, type MemoryStore } from '../approval/queue.ts'
import { topicDrafts, type TopicDraft } from '../content/topic-draft.ts'
import { postTypes } from '../content/post-types.ts'
import { projectConfig } from '../config/project-config.ts'
import { calendar } from '../baseline/calendar.ts'
import { baselineMetrics } from '../baseline/metrics.ts'
import type { CommunityDesk } from '../community/desk.ts'
import { whatsappNotice } from '../community/intake.ts'
import type { ManualMetric } from '../metrics/record.ts'
import { monthlyReport } from '../metrics/report.ts'
import { trackingLink } from '../metrics/utm.ts'
import { escapeHtml } from './escape.ts'
import type { Enquiry } from './inbox.ts'
import { renderLook } from './look.ts'

export { escapeHtml }

export type DeskPage = 'today' | 'content' | 'approvals' | 'enquiries' | 'reviews' | 'visibility' | 'performance' | 'ads' | 'crew' | 'settings'

const visibilityFields = [
  ['businessName', 'Business name', projectConfig.businessName],
  ['address', 'Address', projectConfig.address],
  ['phone', 'Phone', projectConfig.phone],
  ['website', 'Website', projectConfig.website],
  ['openingHours', 'Hours', projectConfig.openingHours],
  ['primaryCategory', 'Category', projectConfig.primaryCategory],
] as const

function pathItem(value: string | undefined): number {
  if (value === undefined) return 0
  const parsed = Number(value)
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : 0
}

export function deskViewFromPath(path: string): { page: DeskPage; panel: string; item: number } {
  const bits = path.split('/').filter(Boolean)
  const head = bits[0] ?? ''
  if (head === 'channels') return { page: 'today', panel: 'channels', item: 0 }
  if (head === 'content') {
    if (bits[1] === 'ideas' || bits[1] === 'drafts' || bits[1] === 'pillars') {
      return { page: 'content', panel: bits[1], item: pathItem(bits[2]) }
    }
    return { page: 'content', panel: 'pillars', item: 0 }
  }
  if (head === 'approvals') return { page: 'approvals', panel: 'queue', item: pathItem(bits[1]) }
  if (head === 'enquiries') return { page: 'enquiries', panel: 'inbox', item: pathItem(bits[1]) }
  if (head === 'reviews') return { page: 'reviews', panel: 'reviews', item: pathItem(bits[1]) }
  if (head === 'visibility') {
    const known = visibilityFields.some((field) => field[0] === bits[1])
    return { page: 'visibility', panel: known ? bits[1] ?? 'phone' : 'phone', item: 0 }
  }
  if (head === 'performance') {
    if (bits[1] === 'report') return { page: 'performance', panel: 'report', item: 0 }
    if (bits[1] === 'facebook' || bits[1] === 'instagram') return { page: 'performance', panel: bits[1], item: 0 }
    return { page: 'performance', panel: 'figures', item: 0 }
  }
  if (head === 'ads') return { page: 'ads', panel: bits[1] ?? 'account', item: 0 }
  if (head === 'crew') return { page: 'crew', panel: bits[1] ?? 'writer', item: 0 }
  if (head === 'settings') return { page: 'settings', panel: bits[1] ?? 'profile', item: 0 }
  if (head === 'setup') return { page: 'today', panel: 'setup', item: 0 }
  return { page: 'today', panel: 'profile', item: 0 }
}

function channelLabel(channel: string): string {
  if (channel === 'facebook') return 'Facebook'
  if (channel === 'instagram') return 'Instagram'
  return channel
}

function list(values: readonly string[]): string {
  return `<ul>${values.map((value) => `<li>${escapeHtml(value)}</li>`).join('')}</ul>`
}

function chosen(length: number, item: number): number {
  if (length === 0) return -1
  if (!Number.isInteger(item) || item < 0 || item >= length) return 0
  return item
}

function at(base: string, index: number): string {
  return index === 0 ? base : `${base}/${index}`
}

function hint(label: string, text: string): string {
  return `<span class="hint"><button type="button" class="hint-mark" aria-label="${escapeHtml(label)}">?</button><span class="bubble" role="tooltip">${escapeHtml(text)}</span></span>`
}

function subnav(label: string, links: readonly { href: string; text: string; current: boolean; tip: string }[]): string {
  const tabs = links.map((link) => {
    const current = link.current ? ' aria-current="page"' : ''
    return `<a href="${link.href}" title="${escapeHtml(link.tip)}"${current}>${escapeHtml(link.text)}</a>`
  }).join('')
  return `<nav class="seg" aria-label="${escapeHtml(label)}">${tabs}</nav>`
}

function itemMenu(
  label: string,
  links: readonly { href: string; text: string; current: boolean }[],
  empty = '',
  className = '',
): string {
  const rows = links.length === 0
    ? `<p>${escapeHtml(empty)}</p>`
    : `<ul>${links.map((link) => {
      const current = link.current ? ' aria-current="page"' : ''
      return `<li><a href="${link.href}"${current}>${escapeHtml(link.text)}</a></li>`
    }).join('')}</ul>`
  const extra = `${className}${links.length === 0 ? ' empty' : ''}`
  return `<nav class="menu${extra ? ` ${extra.trim()}` : ''}" aria-label="${escapeHtml(label)}"><p class="rail-label">${escapeHtml(label)}</p>${rows}</nav>`
}

function split(menu: string, detail: string, title = '', tip = ''): string {
  const head = title === '' ? '' : `<div class="head"><h1>${escapeHtml(title)}</h1>${tip}</div>`
  return `<section class="col">${head}${menu}</section><section class="pane"><div class="pad">${detail}</div></section>`
}

const icons = {
  today: 'M8 5a3 3 0 1 0 0 6A3 3 0 1 0 8 5zM8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1',
  content: 'M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM2.5 6.5h11M5.5 1.5v2M10.5 1.5v2',
  approvals: 'M8 2a6 6 0 1 0 0 12A6 6 0 1 0 8 2zM5.5 8.2l1.8 1.8 3.3-3.6',
  enquiries: 'M2 9.5 4 3h8l2 6.5V13H2zM2 9.5h3.5l1 1.5h3l1-1.5H14',
  reviews: 'M8 2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4L2.2 6.3l4-.6z',
  visibility: 'M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14zM8 5a1.5 1.5 0 1 0 0 3A1.5 1.5 0 1 0 8 5z',
  performance: 'M3 13.5V9.5M8 13.5V3.5M13 13.5V6.5',
  ads: 'M2.5 6.5v3h2l5 3v-9l-5 3zM12 6a3 3 0 0 1 0 4',
  crew: 'M8 2.5l1.2 3.3L12.5 7 9.2 8.2 8 11.5 6.8 8.2 3.5 7l3.3-1.2zM12.5 11l.5 1.2 1.2.5-1.2.5-.5 1.3-.5-1.3-1.2-.5 1.2-.5z',
  settings: 'M2.5 4.5h3.5M9.5 4.5h4M2.5 11.5h6.5M12.5 11.5h1M7.75 3v3M10.75 10v3',
} as const

const navItems: readonly [DeskPage, string, string, string][] = [
  ['today', 'Today', '/', icons.today],
  ['content', 'Content', '/content', icons.content],
  ['approvals', 'Approvals', '/approvals', icons.approvals],
  ['enquiries', 'Inbox', '/enquiries', icons.enquiries],
  ['reviews', 'Reviews', '/reviews', icons.reviews],
  ['visibility', 'Visibility', '/visibility', icons.visibility],
  ['performance', 'Results', '/performance', icons.performance],
  ['ads', 'Ads', '/ads', icons.ads],
]

function glyph(path: string): string {
  return `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"></path></svg>`
}

function sideLink(current: DeskPage | 'none', id: DeskPage, label: string, href: string, path: string, extra = ''): string {
  const on = current === id
  return `<a href="${href}"${on ? ' aria-current="page"' : ''}>${glyph(path)}<span>${label}</span>${extra}</a>`
}

function sidebar(current: DeskPage | 'none', counts: { today: number; approvals: number; inbox: number }): string {
  const badge = (n: number) => n > 0 ? `<span class="count">${n}</span>` : ''
  const main = navItems.map(([id, label, href, path]) => {
    const extra = id === 'ads'
      ? '<span class="quiet">Setup</span>'
      : id === 'today' ? badge(counts.today) : id === 'approvals' ? badge(counts.approvals) : id === 'enquiries' ? badge(counts.inbox) : ''
    return sideLink(current, id, label, href, path, extra)
  }).join('')
  const lower = [
    sideLink(current, 'crew', 'AI crew', '/crew', icons.crew, '<span class="quiet">Off</span>'),
    sideLink(current, 'settings', 'Settings', '/settings', icons.settings),
  ].join('')
  return `<aside class="side"><nav aria-label="Main">
<div class="brand"><a href="/">MCG Property</a><div class="posting"><span class="dot" aria-hidden="true"></span>Posting off${hint('Posting', 'Nothing is posted while this is off. Approving a draft records the decision and does not send it.')}</div></div>
<div class="nav">${main}</div>
<div class="nav line">${lower}</div>
<div class="who"><span class="avatar" aria-hidden="true">MS</span><span><span class="name">MCG staff</span><span class="quiet">Write access</span></span>${hint('Access levels', 'Read can look. Write can save drafts, replies and figures. Publish can approve. An admin connects accounts.')}</div>
</nav></aside>`
}

function shell(title: string, body: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&amp;family=JetBrains+Mono:wght@400;600&amp;display=swap">
<style>
:root { color-scheme: light; }
body { margin: 0; background: #fff; color: #1c1b1a; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; font-size: 14px; line-height: 1.5; }
.app { min-height: 100vh; display: flex; flex-wrap: wrap; align-items: stretch; }
.side { flex: 1 1 216px; max-width: 260px; min-width: 0; background: #f4f3f1; border-right: 1px solid #e8e6e3; }
.col { flex: 1 1 320px; max-width: 420px; min-width: 0; background: #fff; border-right: 1px solid #e8e6e3; }
.side nav { min-height: 100%; display: flex; flex-direction: column; gap: 14px; padding: 14px 8px; box-sizing: border-box; }
.brand { padding: 2px 10px; }
.brand a { display: block; color: #1c1b1a; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; text-decoration: none; }
.posting { display: flex; align-items: center; gap: 6px; margin-top: 2px; font-size: 12px; color: #5f5d59; }
.dot { width: 7px; height: 7px; border-radius: 50%; background: #8b8884; }
.nav { display: flex; flex-wrap: wrap; gap: 2px; }
.nav.line { padding-top: 12px; border-top: 1px solid #e6e4e0; }
.nav a { flex: 1 1 160px; display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 0 10px; box-sizing: border-box; border-radius: 8px; color: #1c1b1a; font-weight: 500; text-decoration: none; }
.nav a[aria-current="page"] { background: #e6e4e0; font-weight: 600; }
.nav a[aria-current="page"] svg { stroke: #2563eb; }
.nav svg { flex: 0 0 auto; stroke: #8b8884; }
.count { display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; border-radius: 999px; background: #2563eb; color: #fff; font-size: 11px; font-weight: 600; }
.quiet { color: #5f5d59; font-size: 12px; font-weight: 400; }
.who { display: flex; align-items: center; gap: 10px; padding: 12px 10px 2px; border-top: 1px solid #e6e4e0; }
.avatar { width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: #e6e4e0; color: #57534e; font-size: 11px; font-weight: 600; }
.who .name { display: block; font-size: 13px; font-weight: 500; }
.pane { flex: 999 1 440px; min-width: 0; background: #fff; }
.head { display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 56px; padding: 0 16px; border-bottom: 1px solid #f0eeeb; }
.head h1 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.rows { max-height: calc(100vh - 112px); overflow-y: auto; }
.seg { display: flex; gap: 2px; margin: 10px 12px 4px; padding: 3px; border-radius: 8px; background: #f0eeeb; }
.seg a { flex: 1; display: inline-flex; align-items: center; justify-content: center; min-height: 30px; border-radius: 6px; color: #57534e; font-size: 13px; font-weight: 500; text-decoration: none; }
.seg a[aria-current="page"] { background: #fff; color: #1c1b1a; box-shadow: 0 1px 2px rgba(28, 27, 26, 0.12); }
.pad { display: flex; flex-direction: column; gap: 16px; max-width: 760px; padding: 20px 24px; }
.foot { display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 24px; border-top: 1px solid #f0eeeb; }
#whatsapp-log { max-height: 280px; overflow-y: auto; }

.split { flex: 999 1 640px; min-width: 0; display: flex; flex-wrap: wrap; }
.menu { flex: 1 1 320px; max-height: 100vh; overflow: auto; padding: 0; background: #fff; border: 0; border-radius: 0; }
.menu.inbox { max-height: calc(100vh - 112px); overflow-y: auto; }
.thread { max-height: min(52vh, 480px); overflow-y: auto; display: flex; flex-direction: column; gap: 8px; }
textarea, input, select { width: 100%; box-sizing: border-box; min-height: 36px; border: 1px solid #8f8b86; border-radius: 8px; background: #fff; color: #1c1b1a; font: inherit; padding: 8px 10px; }
textarea { min-height: 84px; resize: vertical; }
.rail-label { display: none; }
.menu ul { list-style: none; margin: 0; padding: 6px; display: flex; flex-direction: column; gap: 2px; }
.menu a, .menu span { display: flex; align-items: center; gap: 12px; min-height: 56px; padding: 10px; border-radius: 8px; color: #1c1b1a; font-size: 14px; font-weight: 500; text-decoration: none; }
.menu a::after { content: none; }
.menu a[aria-current="page"] { background: #eaf1fe; color: #1c1b1a; }
.menu p { margin: 0; padding: 14px 10px; color: #5f5d59; font-size: 13px; }
.title-row { display: flex; align-items: center; gap: 8px; }
.title-row h2, .pane h2 { margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em; }
.fine { margin: 0; color: #5f5d59; font-size: 12px; }
.hint { position: relative; display: inline-flex; }
.bubble { position: absolute; z-index: 5; left: 0; top: calc(100% + 2px); width: max-content; max-width: 260px; padding: 8px 10px; border-radius: 8px; background: #1c1b1a; color: #fff; font-size: 12px; font-weight: 400; line-height: 1.45; visibility: hidden; }
.hint:hover .bubble, .hint:focus-within .bubble { visibility: visible; }
button.hint-mark { width: 28px; height: 28px; min-height: 0; padding: 0; border: 0; border-radius: 6px; background: transparent; color: #8b8884; font-size: 13px; cursor: help; }
.detail, .pane, .sheet section { background: #fff; border: 0; border-radius: 0; box-shadow: none; }
.pane { flex: 999 1 440px; min-width: 0; }
.pad { display: flex; flex-direction: column; gap: 16px; max-width: 760px; padding: 20px 24px; box-sizing: border-box; }
.facts { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.facts li { display: grid; grid-template-columns: 9rem minmax(0, 1fr); gap: 8px; }
.facts span { color: #5f5d59; }
form { display: flex; flex-direction: column; gap: 10px; align-items: flex-start; max-width: 36rem; }
.actions { display: flex; flex-direction: row; flex-wrap: wrap; gap: 8px; align-items: center; }
.actions form { max-width: none; }
.sheet { display: flex; flex-direction: column; gap: 16px; padding: 16px; }
h2 { margin: 0 0 10px; font-size: 16px; font-weight: 600; }
h3 { margin: 16px 0 8px; font-size: 14px; }
p { margin: 0.4rem 0; }
a { color: #2563eb; }
img { max-width: 100%; height: auto; border-radius: 10px; }
figure { margin: 0; }
figcaption { margin-top: 6px; color: #5f5d59; font-size: 13px; }
pre, .item { background: #f7f6f4; border-radius: 10px; padding: 12px; }
pre { white-space: pre-wrap; font: inherit; margin: 0; }
.item p { margin: 0.2rem 0; }
form.stack, form.pair { display: flex; flex-direction: column; gap: 10px; max-width: 36rem; }
label { display: grid; gap: 4px; color: #1c1b1a; font-size: 13px; font-weight: 500; }
button, a.btn { display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #fff; font: inherit; font-weight: 500; text-decoration: none; cursor: pointer; }
button.ghost, a.ghost { border-color: #dcd9d5; background: #fff; color: #1c1b1a; }
button.danger { border: 0; background: transparent; color: #b3261e; }
button:disabled { border-color: #e6e4e0; background: #f0eeeb; color: #5f5d59; cursor: not-allowed; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; }
.pill { display: inline-flex; align-items: center; height: 22px; padding: 0 8px; border-radius: 999px; background: #fff3d6; color: #8a5a00; font-size: 12px; font-weight: 500; }
.pill.wait { background: #f0eeeb; color: #57534e; }
.pill.ok { background: #e7f4ea; color: #176c30; }
.pill.no { background: #fdeceb; color: #b3261e; }
#output { margin-top: 16px; }
#output figure, [data-topic] figure { margin: 12px 0; }
#output img, #output svg { width: min(100%, 320px); height: auto; border-radius: 10px; background: #111; }
button:focus-visible, a:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
.menu.empty { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 280px; text-align: center; }
@media (max-width: 800px) {
  .side, .col, .pane { max-width: 100%; }
  .menu.inbox, .rows { max-height: none; }
}
</style>
</head>
${body}
</html>`
}

function frame(
  current: DeskPage | 'none',
  name: string,
  _description: string,
  body: string,
  counts: { today: number; approvals: number; inbox: number } = { today: 0, approvals: 0, inbox: 0 },
): string {
  return shell(`MCG Property / ${name}`, `<body><div class="app">${sidebar(current, counts)}${body}</div></body>`)
}

function roleField(): string {
  return '<label>Access <select name="role"><option>READ</option><option>WRITE</option><option>PUBLISH</option><option>ADMIN</option></select></label><p class="fine">WRITE, PUBLISH, or ADMIN can save this. READ can only look.</p>'
}

function trackingLines(item: ApprovalDraft): string {
  return (['facebook', 'instagram'] as const).map((channel) => {
    const link = trackingLink(projectConfig.website, {
      id: item.id,
      channel,
      pillar: projectConfig.contentPillars[0] ?? '',
    })
    return `<p><a href="${escapeHtml(link)}">${channelLabel(channel)} tracking link</a></p>`
  }).join('')
}

function approvable(item: ApprovalDraft): boolean {
  return !item.sample && item.missing !== 'MISSING_SOURCE_DATA'
}

function profileDetail(): string {
  const website = projectConfig.website
  const facts: [string, string][] = [
    ['Address', escapeHtml(projectConfig.address)],
    ['Phone', `<a href="tel:${projectConfig.phone.replaceAll(' ', '')}">${escapeHtml(projectConfig.phone)}</a>`],
    ['Website', `<a href="${escapeHtml(website)}">${escapeHtml(website.replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a>`],
    ['Hours', escapeHtml(projectConfig.openingHours)],
    ['Category', escapeHtml(projectConfig.primaryCategory)],
  ]
  const rows = facts.map(([label, value]) => `<li><span>${escapeHtml(label)}</span>${value}</li>`).join('')
  return `<p>${escapeHtml(projectConfig.marketingGoal)}</p><p>These are the saved details for MCG Property.</p><ul class="facts">${rows}</ul><p>A Facebook and Instagram draft is prepared every six hours and waits on Approvals. Enquiry replies are drafted and held. Google reviews stay manual until Google approves access. Ads are not connected. Nothing is posted from this page.</p>`
}

function todayBody(panel: string, requests: readonly BridgeItem[] = [], enquiries: readonly Enquiry[] = []): string {
  const setup = panel === 'setup' || panel === 'channels'
  const waiting = [
    ...requests.filter((item) => !item.decision).map((item) => ({
      href: '/approvals',
      text: item.kind === 'post' ? `New post · ${item.channel}` : `Reply · ${item.channel}`,
    })),
    ...enquiries.filter((item) => item.status === 'draft' || item.status === 'escalated').slice(0, 12).map((item, index) => ({
      href: at('/enquiries', index),
      text: `${item.channel} · ${item.person}`,
    })),
  ]
  const tabs = `<div class="seg"><a href="/"${setup ? '' : ' aria-current="page"'}>Needs you</a><a href="/setup"${setup ? ' aria-current="page"' : ''}>Setup</a></div>`
  const menu = setup
    ? itemMenu('Setup', [
      { href: '/crew', text: 'Posting off', current: false },
      { href: '/ads', text: 'Ads are not connected', current: false },
      { href: '/reviews', text: 'Reviews stay manual', current: false },
    ])
    : itemMenu('Needs you', waiting.map((row) => ({ ...row, current: false })), 'Nothing needs you. New posts and replies appear here.')
  const detail = setup
    ? `<p>Posting is off. ${escapeHtml(projectConfig.channels.map(channelLabel).join(' and '))} drafts wait for a person. Approving records the decision and does not send it.</p><p>Ads are not connected.</p>`
    : profileDetail()
  return split(tabs + menu, detail, 'Today')
}

function scheduleBlock(): string {
  if (calendar.length === 0) return '<p>No campaign dates. Marketing is ongoing.</p>'
  return list(calendar.map((slot) => `${slot.date} — ${slot.title}`))
}

function topicPicture(draft: TopicDraft): string {
  const label = `${draft.title} — ${draft.template}`
  if (draft.image.startsWith('/content/generated/')) {
    return `<figure><img src="${escapeHtml(draft.image)}" alt="Generated still"><figcaption>${escapeHtml(draft.title)}</figcaption><p>New still from the image model. This is not a photograph of a property.</p></figure>`
  }
  if (draft.image) {
    return `<figure><img src="${escapeHtml(draft.image)}" alt="Sample property tip graphic"><figcaption>${escapeHtml(label)}</figcaption><p>Sample graphic. This is not a photograph of a property.</p></figure>`
  }
  if (draft.svg) {
    return `<figure>${draft.svg}<figcaption>${escapeHtml(label)}</figcaption><p>Graphic made from the words. This is not a photograph of a property.</p></figure>`
  }
  return '<p>No graphic for this topic.</p>'
}

function topicBlock(draft: TopicDraft): string {
  const label = `${draft.title} — ${draft.template}`
  return `<div hidden data-topic="${escapeHtml(draft.topic)}"><p>${escapeHtml(label)}</p><p>${escapeHtml(draft.caption)}</p>${topicPicture(draft)}</div>`
}

function contentBody(made: (TopicDraft & { from?: 'model' | 'template'; still?: 'generated' | 'missed' }) | null): string {
  const options = topicDrafts().map((draft) => {
    const selected = made?.topic === draft.topic ? ' selected' : ''
    return `<option value="${escapeHtml(draft.topic)}"${selected}>${escapeHtml(draft.topic)}</option>`
  }).join('')
  const types = postTypes.map((type) => {
    const selected = made?.template === type.id ? ' selected' : ''
    return `<option value="${escapeHtml(type.id)}"${selected}>${escapeHtml(type.label)}</option>`
  }).join('')
  const note = made?.from === 'model'
    ? '<p>Written for this topic.</p>'
    : made
      ? '<p>Sample caption. The text model was not reached.</p>'
      : ''
  const stillNote = made?.still === 'missed'
    ? '<p>The image model was not reached. No new still was generated.</p>'
    : ''
  const shown = made
    ? `<div id="output"><p>${escapeHtml(made.caption)}</p>${note}${stillNote}${made.still === 'generated' ? topicPicture(made) : ''}</div>`
    : '<div id="output" hidden></div>'
  const menu = itemMenu('Topics', topicDrafts().map((draft) => ({
    href: '/content',
    text: draft.topic,
    current: made?.topic === draft.topic,
  })))
  return split(menu, `<p>Choose a topic and a type, then generate a caption for Facebook and Instagram. Nothing is published.</p>
${scheduleBlock()}
<form class="pair" id="composer" method="post" action="/content/generate">
<label>Topic <select name="topic">${options}</select></label>
<label>Type <select name="type">${types}</select></label>
<button type="submit">Generate</button>
<button type="button" disabled title="Publishing is off, so this cannot post.">Publish to Facebook and Instagram</button>
</form>
<p class="fine">Publish stays off. This button cannot post to Facebook or Instagram.</p>
${shown}
${topicDrafts().map(topicBlock).join('')}
<script>
const form = document.getElementById('composer')
const output = document.getElementById('output')
form.addEventListener('submit', async (event) => {
  event.preventDefault()
  output.hidden = false
  output.textContent = 'Generating a new still…'
  const button = form.querySelector('button[type="submit"]')
  if (button) button.disabled = true
  const payload = new URLSearchParams(new FormData(form))
  const headers = { 'content-type': 'application/x-www-form-urlencoded' }
  try {
    let response = await fetch('/content/generate', { method: 'POST', headers, body: payload })
    if (!response.ok && location.port !== '8787') {
      response = await fetch('http://127.0.0.1:8787/content/generate', { method: 'POST', headers, body: payload })
    }
    if (!response.ok) { output.textContent = 'The image model was not reached. No new still was generated.'; return }
    const html = await response.text()
    if (html.indexOf('id="output"') !== -1) { document.open(); document.write(html); document.close() }
  } catch (error) { output.textContent = 'The image model was not reached. No new still was generated.' }
  if (button) button.disabled = false
})
</script>`, 'Content', hint('How generating works', 'Pick a topic and a type. Generate writes a caption for that pair and sends a new image prompt. Each press asks for a new still. Publish stays off.'))
}

function chatPanel(lines: readonly ChatLine[], notice: string | undefined): string {
  const rows = lines.length === 0
    ? '<p>No WhatsApp messages have arrived on this page yet.</p>'
    : lines.map((line) => `<article class="item"><p>${line.role === 'request' ? 'Hermes' : 'WhatsApp'}</p><p>${escapeHtml(line.text)}</p></article>`).join('')
  const result = notice === 'chat-saved' ? '<p>Your reply is on this page. Hermes copies it to WhatsApp.</p>' : ''
  const script = `<script>
async function refreshWhatsApp() {
  const log = document.getElementById('whatsapp-log')
  if (!log) return
  const response = await fetch('/approvals/chat', {signal: AbortSignal.timeout(15000)})
  if (!response.ok) throw new Error('Chat unavailable')
  const body = await response.json()
  const lines = Array.isArray(body.lines) ? body.lines : []
  log.replaceChildren()
  if (lines.length === 0) {
    const empty = document.createElement('p')
    empty.textContent = 'No WhatsApp messages have arrived on this page yet.'
    log.append(empty)
    return
  }
  for (const line of lines) {
    const article = document.createElement('article')
    article.className = 'item'
    const who = document.createElement('p')
    who.textContent = line.role === 'request' ? 'Hermes' : 'WhatsApp'
    const text = document.createElement('p')
    text.textContent = typeof line.text === 'string' ? line.text : ''
    article.append(who, text)
    log.append(article)
  }
}
let chatTimer, refreshing = false, failures = 0
let lastActive = Date.now(), lastAttempt = Date.now()
async function pollChat() {
  clearTimeout(chatTimer)
  if (document.hidden || !navigator.onLine || refreshing || Date.now() - lastActive >= 300000) return
  const delay = Math.min(240000, 30000 * 2 ** failures) - (Date.now() - lastAttempt)
  if (delay > 0) { chatTimer = setTimeout(pollChat, delay); return }
  refreshing = true
  lastAttempt = Date.now()
  try { await refreshWhatsApp(); failures = 0 }
  catch { failures = Math.min(failures + 1, 3) }
  finally { refreshing = false; chatTimer = setTimeout(pollChat, 30000 * 2 ** failures) }
}
function resumeChat() { lastActive = Date.now(); pollChat() }
for (const event of ['pointerdown', 'keydown', 'focus', 'online', 'pageshow']) window.addEventListener(event, resumeChat)
document.addEventListener('visibilitychange', resumeChat)
window.addEventListener('pagehide', () => clearTimeout(chatTimer))
pollChat()
</script>`
  return `<h3>WhatsApp</h3><p>Messages and Hermes replies refresh here every 30 seconds while active.</p><div id="whatsapp-log">${rows}</div>${result}<form class="stack" method="post" action="/approvals"><input type="hidden" name="action" value="chat"><label>Your reply ${hint('Where this reply goes', 'Hermes copies these words into the WhatsApp chat and the reply comes back here. This page does not publish and it does not message a customer.')} <input name="reply" placeholder="Your reply"></label><button type="submit">Save on this page</button></form>${script}`
}

function requestPanel(items: readonly BridgeItem[], notice: string | undefined): string {
  const rows = items.length === 0
    ? '<p>No requests yet.</p>'
    : items.map((item) => {
      const decision = item.decision
        ? `<p>Decision ${escapeHtml(item.decision)}${item.reply ? `: ${escapeHtml(item.reply)}` : ''}</p>`
        : `<div class="actions"><form method="post" action="/approvals"><input type="hidden" name="action" value="bridge"><input type="hidden" name="id" value="${escapeHtml(item.id)}"><input type="hidden" name="reply" value="Y"><button type="submit">Approve</button></form><form method="post" action="/approvals"><input type="hidden" name="action" value="bridge"><input type="hidden" name="id" value="${escapeHtml(item.id)}"><input type="hidden" name="reply" value="N"><button class="danger" type="submit">Reject</button></form></div><form class="stack" method="post" action="/approvals"><input type="hidden" name="action" value="bridge"><input type="hidden" name="id" value="${escapeHtml(item.id)}"><label>What should change? ${hint('How to answer', 'Approve records yes. Reject records no. Other words replace the draft. This records the decision on this page. It does not publish and it does not message a customer.')} <textarea name="reply" placeholder="What should change?"></textarea></label><button class="ghost" type="submit">Request changes</button></form>`
      return `<article class="item"><p>${escapeHtml(item.id)} · ${escapeHtml(item.kind)} · ${escapeHtml(item.channel)}</p><p>${escapeHtml(item.text)}</p>${item.image ? `<img src="${escapeHtml(item.image)}" alt="Draft still"><p>Draft still. This is not a photograph of a property.</p>` : ''}${decision}</article>`
    }).join('')
  const result = notice === 'bridge-saved'
    ? '<p>Your reply was recorded. It was not sent to a customer.</p>'
    : notice === 'bridge-not-saved'
      ? '<p>That reply was not matched to a waiting request.</p>'
      : ''
  return `<h3>Requests</h3><p>Hermes sends requests to this page. A reply saved here is the decision.</p>${rows}${result}`
}

function approvalBody(store: MemoryStore, notice: string | undefined, item: number, requests: readonly BridgeItem[], chat: readonly ChatLine[]): string {
  const rows = [...store.items.values()].filter((entry) => approvable(entry) && (
    entry.status === 'AWAITING_APPROVAL' || entry.status === 'APPROVED' || entry.status === 'SCHEDULED'
  ))
  const index = chosen(rows.length, item)
  const queueLinks = rows.map((entry, i) => ({
    href: at('/approvals', i),
    text: entry.title,
    current: i === index,
  }))
  const requestLinks = requests.map((entry, i) => ({
    href: '/approvals',
    text: entry.kind === 'post' ? `New post · ${entry.channel}` : `Reply · ${entry.channel}`,
    current: rows.length === 0 && i === chosen(requests.length, item),
  }))
  const menu = itemMenu('Queue', [...queueLinks, ...requestLinks], 'Nothing to approve.')
  const selected = index === -1 ? undefined : rows[index]
  let detail = ''
  if (!selected && requests.length === 0) detail += '<p>No posts are waiting for approval.</p><p>New posts and replies appear here.</p>'
  else if (selected?.status === 'AWAITING_APPROVAL') {
    detail += `<pre>${escapeHtml(approvalMessage(selected))}</pre>${trackingLines(selected)}`
    detail += `<form method="post" action="/approvals"><input type="hidden" name="action" value="decide"><label>Your reply ${hint('How to reply', 'Y approves the words. N rejects them. C changes them. Put the post number after the letter, for example Y C104.')} <input name="reply" placeholder="Y C104"></label> <button type="submit">Record reply</button></form>`
  } else if (selected) {
    detail += `<form method="post" action="/approvals"><input type="hidden" name="action" value="send"><input type="hidden" name="id" value="${escapeHtml(selected.id)}"><button type="submit" title="Publishing is off, so this does not go out.">Send ${escapeHtml(selected.id)}</button></form>`
  }
  detail += `${requestPanel(requests, notice)}<p>This page cannot send posts.</p>`
  if (notice === 'not-sent') detail += '<p>This post was not sent.</p>'
  detail += `<p>Approves social posts</p>${list(projectConfig.approvalOwners)}${chatPanel(chat, notice)}`
  return split(menu, detail, 'Approvals')
}

function enquiryPlain(classification: string, status: string): string {
  const kind: Record<string, string> = {
    PROPERTY_ENQUIRY: 'This is a property question.',
    GENERAL_QUESTION: 'This is a general question.',
    SALES_LEAD: 'This person may want to sell.',
    SUPPORT: 'This person is asking for hours, the phone number, or the address.',
    POSITIVE_COMMENT: 'This is a kind comment.',
    COMPLAINT: 'This is a complaint.',
    REPUTATIONAL_RISK: 'This could harm the business.',
    SPAM: 'This looks like spam.',
    UNKNOWN: 'This message could not be classed.',
  }
  const next = status === 'draft'
    ? 'A draft is ready. It is sent only when you press Send reply.'
    : status === 'escalated'
      ? 'Escalated. Cindy needs to handle this.'
      : 'Ignored. No reply is drafted.'
  return `${kind[classification] ?? 'This message is saved here.'} ${next}`
}

function canReply(item: Enquiry): boolean {
  if (item.channel === 'Facebook comment' || item.channel === 'Instagram comment') return Boolean(item.externalId)
  return /^\d+$/.test(item.personId)
}

function enquiryThread(selected: Enquiry): string {
  const lines = selected.lines && selected.lines.length > 0
    ? selected.lines
    : [{ from: selected.person, text: selected.text }]
  const rows = lines.map((line) => `<p><strong>${escapeHtml(line.from)}</strong><br>${escapeHtml(line.text)}</p>`).join('')
  const older = selected.more ? '<p>Older messages are not on this page.</p>' : ''
  return `<div class="thread">${rows}</div>${older}`
}

function enquiryBody(items: readonly Enquiry[], notice: string | undefined, item: number): string {
  const index = chosen(items.length, item)
  const menu = itemMenu('Inbox', items.map((entry, i) => ({
    href: at('/enquiries', i),
    text: `${entry.channel} · ${entry.person}`,
    current: i === index,
  })), 'No enquiries yet.', 'inbox')
  const note = notice === 'inbox-sent'
    ? '<p>Reply sent.</p>'
    : notice === 'inbox-not-sent'
      ? '<p>Reply was not sent.</p>'
      : ''
  const selected = index === -1 ? undefined : items[index]
  let detail = note
  if (!selected) detail += '<p>No enquiries yet.</p>'
  else {
    const reply = selected.suggestedReply ? `<p>Draft reply: ${escapeHtml(selected.suggestedReply)}</p>` : '<p>No reply.</p>'
    const hold = selected.status === 'draft' ? '<p>Held</p>' : selected.status === 'escalated' ? '<p>Escalated</p>' : ''
    const staff = selected.status === 'ignored' ? '' : `<p>WhatsApp notice: ${escapeHtml(whatsappNotice(selected))}</p>`
    const form = canReply(selected)
      ? `<form class="stack" method="post" action="/enquiries"><input type="hidden" name="action" value="reply"><input type="hidden" name="channel" value="${escapeHtml(selected.channel)}"><input type="hidden" name="person" value="${escapeHtml(selected.personId)}"><input type="hidden" name="target" value="${escapeHtml(selected.externalId ?? '')}"><label>Your reply <textarea name="reply">${escapeHtml(selected.suggestedReply ?? '')}</textarea></label><button type="submit">Send reply</button></form><p>Send reply delivers this text on Facebook or Instagram. If it is rejected, it stays on this page.</p>`
      : '<p>This message has no reply address.</p>'
    detail += `<article class="item"><p>${escapeHtml(selected.channel)} · ${escapeHtml(selected.person)}</p>${enquiryThread(selected)}<p>${escapeHtml(enquiryPlain(selected.classification, selected.status))}</p><p>${escapeHtml(selected.classification)}</p>${hold}${reply}${staff}${form}</article>`
  }
  return split(menu, detail, 'Inbox')
}

function reviewBody(reviews: CommunityDesk['reviews'], item: number): string {
  const index = chosen(reviews.length, item)
  const menu = itemMenu('Reviews', reviews.map((review, i) => ({
    href: at('/reviews', i),
    text: review.reviewText,
    current: i === index,
  })), 'No reviews yet.')
  const selected = index === -1 ? undefined : reviews[index]
  let detail = ''
  if (!selected) detail += '<p>No reviews yet.</p>'
  else detail += `<p>Draft reply. Not sent.</p><p>${escapeHtml(selected.suggestedReply)}</p>`
  detail += `<p><button type="button" disabled title="Review requests are off, so this cannot send a request.">Request review</button></p><form class="stack" method="post" action="/reviews">${roleField()} <label>Paste the review <input name="text"></label> <button type="submit">Save reply draft</button></form>`
  return split(menu, detail, 'Reviews', hint('About reviews', 'Paste the words a customer wrote. This saves a reply draft on this page. It does not send the reply.'))
}

function visibilityLabel(field: string): string {
  return visibilityFields.find((entry) => entry[0] === field)?.[1] ?? field
}

function visibilitySaved(field: string): string {
  return visibilityFields.find((entry) => entry[0] === field)?.[2] ?? ''
}

function visibilitySentence(status: string): string {
  if (status === 'MATCH') return 'Matches the saved detail.'
  if (status === 'MISMATCH') return 'Does not match the saved detail.'
  if (status === 'MISSING') return 'Nothing was typed for this detail.'
  return 'This detail is not compared automatically.'
}

function visibilityBody(checks: CommunityDesk['checks'], panel: string): string {
  const field = visibilityFields.some((entry) => entry[0] === panel) ? panel : 'phone'
  const menu = itemMenu('Details', visibilityFields.map((entry) => ({
    href: `/visibility/${entry[0]}`,
    text: entry[1],
    current: entry[0] === field,
  })))
  const earlier = checks.length === 0
    ? '<p>No visibility checks yet.</p>'
    : checks.map((check) => `<p>${escapeHtml(visibilityLabel(check.businessField))}: ${escapeHtml(check.status)}. ${escapeHtml(visibilitySentence(check.status))}</p>`).join('')
  const detail = `<p>Saved ${escapeHtml(visibilityLabel(field).toLowerCase())}: ${escapeHtml(visibilitySaved(field))}</p>
<form class="stack" method="post" action="/visibility">
<input type="hidden" name="field" value="${escapeHtml(field)}">
<label>What the public page shows <input name="observed" placeholder="Type the words you see"></label>
${roleField()}
<button type="submit">Compare</button>
</form>
<h3>Earlier comparisons</h3>
${earlier}`
  return split(menu, detail, 'Visibility', hint('About visibility', 'Pick a saved detail, then type what you see on Google, Facebook, Instagram, or the website. This page only compares the two. It does not change those sites.'))
}

function performanceBody(
  panel: string,
  metrics: readonly ManualMetric[],
  enquiries: readonly Enquiry[],
): string {
  const nav = subnav('Performance', [
    { href: '/performance', text: 'Figures', current: panel !== 'report', tip: 'Numbers typed in by hand' },
    { href: '/performance/report', text: 'Report', current: panel === 'report', tip: 'A monthly summary of those numbers' },
  ])
  if (panel === 'report') {
    return split(nav, `<h3>Monthly report</h3><pre>${escapeHtml(monthlyReport(metrics, enquiries))}</pre>`, 'Results')
  }
  const saved = new Map(metrics.map((row) => [row.channel, row]))
  const lines = baselineMetrics.map((row) => {
    const manual = saved.get(row.channel)
    if (!manual) return `${channelLabel(row.channel)}: no posts or reach yet`
    return `${channelLabel(row.channel)} ${manual.metricDate}: posts ${manual.posts}, reach ${manual.reach}, engagement ${manual.engagement}. Source manual.`
  })
  const intro = metrics.length === 0
    ? '<p>Facebook and Instagram are not connected, so these are not results.</p>'
    : '<p>These numbers were typed in. They were not downloaded.</p>'
  const selected = panel === 'facebook' || panel === 'instagram' ? channelLabel(panel) : ''
  const focus = selected === '' ? '' : `<p>${escapeHtml(selected)} is selected.</p>`
  const menu = itemMenu('Channels', baselineMetrics.map((row) => ({
    href: `/performance/${row.channel}`,
    text: channelLabel(row.channel),
    current: row.channel === panel,
  })))
  return split(nav + menu, `${focus}${intro}${list(lines)}`, 'Results', hint('About figures', 'These numbers were typed in by hand. This page does not read Facebook or Instagram.'))
}

function adsBody(): string {
  const rows: [string, string][] = [
    ['Google Ads account', 'Not set up. MCG would own the billing.'],
    ['Monthly limit', 'Not set up. This page cannot raise a spend limit.'],
    ['Conversion tracking', 'Not set up.'],
    ['Go-ahead', 'Not given. Ads stay off.'],
    ['Campaigns', 'None. Ads are not connected.'],
  ]
  const menu = itemMenu('Ads', rows.map(([text]) => ({ href: '/ads', text, current: false })))
  const facts = rows.map(([label, value]) => `<li><span>${escapeHtml(label)}</span>${escapeHtml(value)}</li>`).join('')
  return split(menu, `<p>Ads are not connected. These steps are still to do. This page cannot start a campaign or spend money.</p><ul class="facts">${facts}</ul><p><button type="button" disabled>Admins only</button></p>`, 'Ads')
}

function crewBody(): string {
  const rows: [string, string, string][] = [
    ['Planner', 'Off', 'No separate planner is running.'],
    ['Writer', 'Drafting', 'A new Facebook and Instagram draft is prepared every six hours and waits on Approvals.'],
    ['Hermes', 'Drafting', 'Hermes drafts captions and replies. It does not post.'],
    ['Inbox', 'Drafting', 'Enquiry replies are drafted and held until a person sends one.'],
    ['Reviews', 'Off', 'Google reviews stay manual until Google approves access.'],
    ['Watcher', 'Off', 'Public pages are compared only when someone types what they see.'],
    ['Reporter', 'Off', 'Figures are typed in by hand.'],
    ['Ads', 'Off', 'Ads are not connected.'],
  ]
  const menu = itemMenu('AI crew', rows.map(([name]) => ({ href: '/crew', text: name, current: false })))
  const items = rows.map(([name, state, note]) => `<li><span>${escapeHtml(name)}</span><span class="pill ${state === 'Off' ? 'wait' : ''}">${escapeHtml(state)}</span> ${escapeHtml(note)}</li>`).join('')
  return split(menu, `<p>Posting is off. These notes describe what is actually running. Nothing here turns posting on.</p><ul class="facts">${items}</ul>`, 'AI crew')
}

function settingsBody(): string {
  const rows: [string, string][] = [
    ['Business', projectConfig.businessName],
    ['Address', projectConfig.address],
    ['Phone', projectConfig.phone],
    ['Website', projectConfig.website],
    ['Hours', projectConfig.openingHours],
    ['Category', projectConfig.primaryCategory],
    ['Sign-in', 'Microsoft sign-in is later. This page is opened through the private site login.'],
  ]
  const menu = itemMenu('Settings', [
    { href: '/settings', text: 'Profile', current: true },
    { href: '/settings', text: 'Connections', current: false },
  ])
  const facts = rows.map(([label, value]) => `<li><span>${escapeHtml(label)}</span>${escapeHtml(value)}</li>`).join('')
  return split(menu, `<p>Saved details. This page does not change them and does not store passwords.</p><ul class="facts">${facts}</ul><p>Facebook and Instagram are the only channels. Ads are not connected.</p>`, 'Settings')
}

const titles: Record<DeskPage, string> = {
  today: 'Today',
  content: 'Content',
  approvals: 'Approvals',
  enquiries: 'Inbox',
  reviews: 'Reviews',
  visibility: 'Visibility',
  performance: 'Results',
  ads: 'Ads',
  crew: 'AI crew',
  settings: 'Settings',
}

export function renderDashboard(
  store: MemoryStore = memoryStore(),
  notice?: string,
  enquiries: readonly Enquiry[] = [],
  desk: CommunityDesk = { reviews: [], checks: [] },
  metrics: readonly ManualMetric[] = [],
  page: DeskPage = 'today',
  panel = 'profile',
  item = 0,
  made: (TopicDraft & { from?: 'model' | 'template'; still?: 'generated' | 'missed' }) | null = null,
  requests: readonly BridgeItem[] = [],
  chat: readonly ChatLine[] = [],
  search: Record<string, string> = {},
): string {
  return renderLook({ page, panel, search, store, enquiries, desk, metrics, requests, chat, made, notice })
}

export function renderAdmin(
  audits: readonly { event: string; timestamp: string }[],
  switches: readonly { name: string; enabled: boolean }[],
): string {
  const notes = audits.length === 0
    ? '<p>No alerts.</p>'
    : `<ul>${audits.map((entry) => `<li>${escapeHtml(entry.event)} ${escapeHtml(entry.timestamp)}</li>`).join('')}</ul>`
  const flags = `<ul>${switches.map((entry) => `<li>${escapeHtml(entry.name)}: ${entry.enabled ? 'on' : 'off'}</li>`).join('')}</ul>`
  return frame('none', 'Admin', 'Switches stop actions. Alerts are failures. Figures are numbers you type in.', `<div class="sheet">
<section>
<h2>Switches</h2>
<p>Off means that action is stopped.</p>
<p>Worker stopped.</p>
${flags}
</section>
<section>
<h2>Alerts</h2>
<p>A failure is listed here after it happens.</p>
${notes}
</section>
<section>
<div class="title-row"><h2>Figures</h2>${hint('About figures', 'Type the numbers you counted. An empty box is saved as zero. These numbers are not downloaded from Facebook or Instagram.')}</div>
<form class="stack" method="post" action="/metrics">
${roleField()}
<label>Date <input name="date"></label>
<label>Channel <select name="channel"><option>facebook</option><option>instagram</option></select></label>
<label>Posts <input name="posts"></label>
<label>Reach <input name="reach"></label>
<label>Impressions <input name="impressions"></label>
<label>Engagement <input name="engagement"></label>
<label>Clicks <input name="clicks"></label>
<label>Enquiries <input name="enquiries"></label>
<label>Reviews <input name="reviews"></label>
<label>Review requests <input name="review_requests"></label>
<label>Website sessions <input name="website_sessions"></label>
<label>Tracked conversions <input name="tracked_conversions"></label>
<button type="submit">Save figures</button>
</form>
</section>
</div>`)
}
