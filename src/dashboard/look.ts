import { approvalMessage } from '../approval/message.ts'
import type { BridgeItem, ChatLine } from '../approval/bridge.ts'
import type { MemoryStore } from '../approval/queue.ts'
import type { CommunityDesk } from '../community/desk.ts'
import { projectConfig } from '../config/project-config.ts'
import type { ManualMetric } from '../metrics/record.ts'
import { escapeHtml } from './escape.ts'
import type { Enquiry } from './inbox.ts'

const MONO = "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace"
const ON = '#eaf1fe'
const SHADOW = '0 1px 2px rgba(28, 27, 26, 0.12)'

type Search = Record<string, string>
type Made = { image?: string; still?: string; caption?: string; title?: string } | null

export type LookInput = {
  page: string
  panel: string
  search: Search
  store: MemoryStore
  enquiries: readonly Enquiry[]
  desk: CommunityDesk
  metrics: readonly ManualMetric[]
  requests: readonly BridgeItem[]
  chat: readonly ChatLine[]
  made: Made
  notice?: string
}

function q(search: Search, extra: Record<string, string | undefined>): string {
  const next = new URLSearchParams()
  for (const [key, value] of Object.entries({ ...search, ...extra })) {
    if (key === 'notice' || value === undefined || value === '') continue
    next.set(key, value)
  }
  const text = next.toString()
  return text ? `?${text}` : ''
}

function tip(text: string, label = 'More info'): string {
  return `<span class="tipbox"><button type="button" aria-label="${escapeHtml(label)}: ${escapeHtml(text)}" style="display: inline-flex; align-items: center; justify-content: center; width: 28px; height: 28px; padding: 0; border: 0; border-radius: 6px; background: transparent; color: #8b8884; cursor: help"><svg aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="6.25"></circle><path d="M8 7.25v4"></path><path d="M8 4.9v.01"></path></svg></button><span role="tooltip">${escapeHtml(text)}</span></span>`
}

function chip(text: string): string {
  return `<span style="display: inline-block; padding: 0 6px; border-radius: 4px; background: #f0eeeb; color: #5f5d59; font-family: ${MONO}; font-size: 12px; line-height: 20px; white-space: nowrap">${escapeHtml(text)}</span>`
}

function pill(word: string, bg: string, fg: string): string {
  return `<span style="display: inline-flex; align-items: center; height: 22px; padding: 0 8px; box-sizing: border-box; border-radius: 999px; background: ${bg}; color: ${fg}; font-size: 12px; font-weight: 500; white-space: nowrap">${escapeHtml(word)}</span>`
}

function bars(widths: string[], color = '#eeece8'): string {
  return `<span aria-hidden="true" style="display: flex; flex-direction: column; gap: 8px">${widths.map((width) => `<span style="display: block; width: ${width}; height: 8px; border-radius: 4px; background: ${color}"></span>`).join('')}</span>`
}

function icon(path: string, color = 'currentColor'): string {
  return `<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="${color}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="flex: 0 0 auto"><path d="${path}"></path></svg>`
}

function badge(path: string, bg: string, fg: string): string {
  return `<span aria-hidden="true" style="flex: 0 0 auto; width: 32px; height: 32px; box-sizing: border-box; border-radius: 8px; display: inline-flex; align-items: center; justify-content: center; background: ${bg}; color: ${fg}">${icon(path)}</span>`
}

function keycap(letter: string, tone: 'light' | 'blue' | 'red'): string {
  const style = tone === 'blue'
    ? 'background: rgba(255, 255, 255, 0.22); color: #ffffff'
    : tone === 'red'
      ? 'background: #fdeceb; color: #b3261e'
      : 'background: #f0eeeb; color: #57534e'
  return `<span aria-hidden="true" style="display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 5px; box-sizing: border-box; border-radius: 4px; ${style}; font-family: ${MONO}; font-size: 11px; font-weight: 600">${letter}</span>`
}

const ICONS = {
  today: 'M8 5a3 3 0 1 0 0 6A3 3 0 1 0 8 5zM8 1.5V3M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1.1 1.1M11.5 11.5l1.1 1.1M3.4 12.6l1.1-1.1M11.5 4.5l1.1-1.1',
  content: 'M2.5 4.5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2zM2.5 6.5h11M5.5 1.5v2M10.5 1.5v2',
  approvals: 'M8 2a6 6 0 1 0 0 12A6 6 0 1 0 8 2zM5.5 8.2l1.8 1.8 3.3-3.6',
  inbox: 'M2 9.5 4 3h8l2 6.5V13H2zM2 9.5h3.5l1 1.5h3l1-1.5H14',
  reviews: 'M8 2l1.8 3.7 4 .6-2.9 2.8.7 4L8 11.2 4.4 13.1l.7-4L2.2 6.3l4-.6z',
  visibility: 'M8 14s4.5-4.2 4.5-7.5a4.5 4.5 0 0 0-9 0C3.5 9.8 8 14 8 14zM8 5a1.5 1.5 0 1 0 0 3A1.5 1.5 0 1 0 8 5z',
  results: 'M3 13.5V9.5M8 13.5V3.5M13 13.5V6.5',
  ads: 'M2.5 6.5v3h2l5 3v-9l-5 3zM12 6a3 3 0 0 1 0 4',
  crew: 'M8 2.5l1.2 3.3L12.5 7 9.2 8.2 8 11.5 6.8 8.2 3.5 7l3.3-1.2z',
  settings: 'M2.5 4.5h3.5M9.5 4.5h4M2.5 11.5h6.5M12.5 11.5h1M7.75 3v3M10.75 10v3',
  message: 'M2.5 3.5h11v7.5H7l-3 2.5V11H2.5z',
  alert: 'M8 2.2 14.2 13H1.8zM8 6.5v3M8 11.3v.01',
  home: 'M2.5 7.5 8 3l5.5 4.5V13h-11zM6.5 13v-3h3v3',
  person: 'M8 8a2.5 2.5 0 1 0 0-5A2.5 2.5 0 1 0 8 8zM3 13.5c.6-2.3 2.6-3.5 5-3.5s4.4 1.2 5 3.5',
  clock: 'M8 2a6 6 0 1 0 0 12A6 6 0 1 0 8 2zM8 4.8V8l2.2 1.4',
  doc: 'M4 1.5h5l3 3v10H4zM9 1.5v3h3M6 8h4M6 10.5h4',
  link: 'M6.5 9.5l3-3M5 7.5 3.8 8.7a2.5 2.5 0 0 0 3.5 3.5L8.5 11M11 8.5l1.2-1.2a2.5 2.5 0 0 0-3.5-3.5L7.5 5',
  plus: 'M8 3v10M3 8h10',
  building: 'M3 14V3h6v11M9 6h4v8M5 5.5h2M5 8h2M5 10.5h2',
  voice: 'M2.5 3.5h11v7.5H7l-3 2.5V11H2.5zM5.5 6.5h5M5.5 8.5h3',
  plug: 'M6 1.5v3M10 1.5v3M4 4.5h8v2a4 4 0 0 1-8 0zM8 10.5v4',
  bell: 'M4 11V7a4 4 0 0 1 8 0v4l1 1.5H3zM6.5 14h3',
}

function navItem(id: string, label: string, href: string, path: string, active: string, extra = ''): string {
  const on = id === active
  return `<a href="${href}" aria-current="${on ? 'page' : 'false'}" style="flex: 1 1 160px; display: flex; align-items: center; gap: 10px; min-height: 36px; padding: 0 10px; box-sizing: border-box; border-radius: 8px; background: ${on ? '#e6e4e0' : 'transparent'}; color: #1c1b1a; font-weight: ${on ? 600 : 500}; text-decoration: none">${icon(path, on ? '#2563eb' : '#8b8884')}<span style="flex: 1 1 auto; min-width: 0">${label}</span>${extra}</a>`
}

function count(n: number): string {
  return `<span style="display: inline-flex; align-items: center; justify-content: center; min-width: 20px; height: 20px; padding: 0 6px; box-sizing: border-box; border-radius: 999px; background: #2563eb; color: #ffffff; font-size: 11px; font-weight: 600">${n}</span>`
}

function sidebar(active: string): string {
  return `<nav aria-label="Main" style="box-sizing: border-box; min-height: 100%; display: flex; flex-direction: column; gap: 14px; padding: 14px 8px; background: #f4f3f1; color: #1c1b1a; font-size: 14px; line-height: 1.4">
<div style="padding: 2px 10px"><a href="/" style="display: block; color: #1c1b1a; font-size: 15px; font-weight: 600; letter-spacing: -0.01em; text-decoration: none">MCG Property</a>
<div style="display: flex; align-items: center; gap: 6px; margin-top: 2px; font-size: 12px; color: #5f5d59"><span aria-hidden="true" style="width: 7px; height: 7px; border-radius: 50%; background: #1f9d4c"></span>Posting on${tip('Posts go out only after approval. An admin can pause posting in AI crew.', 'Posting')}</div></div>
<div style="display: flex; flex-wrap: wrap; gap: 2px">
${navItem('today', 'Today', '/', ICONS.today, active, count(4))}
${navItem('content', 'Content', '/content', ICONS.content, active)}
${navItem('approvals', 'Approvals', '/approvals', ICONS.approvals, active, count(3))}
${navItem('inbox', 'Inbox', '/enquiries', ICONS.inbox, active, count(1))}
${navItem('reviews', 'Reviews', '/reviews', ICONS.reviews, active)}
${navItem('visibility', 'Visibility', '/visibility', ICONS.visibility, active)}
${navItem('results', 'Results', '/performance', ICONS.results, active)}
${navItem('ads', 'Ads', '/ads', ICONS.ads, active, '<span style="font-size: 12px; color: #5f5d59">Setup</span>')}
</div>
<div style="display: flex; flex-wrap: wrap; gap: 2px; padding-top: 12px; border-top: 1px solid #e6e4e0">
${navItem('crew', 'AI crew', '/crew', ICONS.crew, active, '<span style="font-size: 12px; color: #5f5d59">8 on</span>')}
${navItem('settings', 'Settings', '/settings', ICONS.settings, active)}
</div>
<div style="display: flex; align-items: center; gap: 10px; padding: 12px 10px 2px; border-top: 1px solid #e6e4e0">
<span aria-hidden="true" style="flex: 0 0 auto; width: 28px; height: 28px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: #e6e4e0; color: #57534e; font-size: 11px; font-weight: 600">MS</span>
<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-size: 13px; font-weight: 500">MCG staff</span><span style="display: block; font-size: 12px; color: #5f5d59">Write access</span></span>
${tip('Read can look. Write can save drafts, replies and figures. Publish can approve. Admin can switch the AI crew and connect accounts.', 'Access levels')}
</div></nav>`
}

function shell(active: string, title: string, listLabel: string, list: string, detailLabel: string, detail: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>MCG Property / ${escapeHtml(title)}</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/inter@5.2.5/400.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/inter@5.2.5/500.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/inter@5.2.5/600.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@5.2.5/400.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource/jetbrains-mono@5.2.5/600.css">
<style>
body{margin:0}
.tipbox{position:relative;display:inline-flex;align-items:center;vertical-align:middle;color:#8b8884}
.tipbox span[role=tooltip]{visibility:hidden;position:absolute;z-index:40;top:calc(100% + 2px);left:0;width:max-content;max-width:260px;padding:8px 10px;box-sizing:border-box;border-radius:8px;background:#1c1b1a;color:#ffffff;font-size:12px;font-weight:400;line-height:1.45;text-align:left;white-space:normal;box-shadow:0 8px 20px rgba(28, 27, 26, 0.18);pointer-events:none}
.tipbox:hover span[role=tooltip],.tipbox:focus-within span[role=tooltip]{visibility:visible}
button,input,select,textarea{font:inherit}
</style>
</head>
<body>
<div style="min-height: 100vh; display: flex; flex-wrap: wrap; align-items: stretch; background: #ffffff; color: #1c1b1a; font-family: Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif; font-size: 14px; line-height: 1.5">
<aside style="flex: 1 1 216px; min-width: 0; box-sizing: border-box; background: #f4f3f1; border-right: 1px solid #e8e6e3">${sidebar(active)}</aside>
<section aria-label="${escapeHtml(listLabel)}" style="flex: 1 1 320px; min-width: 0; box-sizing: border-box; background: #ffffff; border-right: 1px solid #e8e6e3">${list}</section>
<section aria-label="${escapeHtml(detailLabel)}" style="flex: 999 1 440px; min-width: 0; box-sizing: border-box; background: #ffffff">${detail}</section>
</div>
</body>
</html>`
}

function h1(text: string): string {
  return `<h1 style="margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em">${escapeHtml(text)}</h1>`
}

function headRow(inner: string): string {
  return `<div style="display: flex; align-items: center; justify-content: space-between; gap: 8px; min-height: 56px; padding: 0 12px 0 16px; box-sizing: border-box; border-bottom: 1px solid #f0eeeb">${inner}</div>`
}

function detailHead(inner: string): string {
  return `<div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; column-gap: 12px; row-gap: 6px; min-height: 56px; padding: 10px 24px; box-sizing: border-box; border-bottom: 1px solid #f0eeeb">${inner}</div>`
}

function h2(text: string): string {
  return `<h2 style="margin: 0; font-size: 16px; font-weight: 600; letter-spacing: -0.01em">${escapeHtml(text)}</h2>`
}

function segLink(href: string, label: string, on: boolean, extra = ''): string {
  return `<a href="${href}" aria-pressed="${on ? 'true' : 'false'}" style="flex: 1 1 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 30px; padding: 0 8px; box-sizing: border-box; border: 0; border-radius: 6px; background: ${on ? '#ffffff' : 'transparent'}; color: ${on ? '#1c1b1a' : '#57534e'}; box-shadow: ${on ? SHADOW : 'none'}; font-size: 13px; font-weight: 500; white-space: nowrap; text-decoration: none">${label}${extra}</a>`
}

function row(href: string, on: boolean, inner: string, min = 60): string {
  return `<a href="${href}" aria-current="${on ? 'true' : 'false'}" style="width: 100%; display: flex; align-items: center; gap: 12px; min-height: ${min}px; padding: 10px; box-sizing: border-box; border: 0; border-radius: 8px; background: ${on ? ON : 'transparent'}; color: #1c1b1a; text-align: left; text-decoration: none">${inner}</a>`
}

function blueButton(label: string, href?: string): string {
  const style = 'display: inline-flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; padding: 0 12px; box-sizing: border-box; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-size: 13px; font-weight: 500; white-space: nowrap; text-decoration: none; cursor: pointer'
  return href ? `<a href="${href}" style="${style}">${label}</a>` : `<button type="button" style="${style}">${label}</button>`
}

function tile(tag: string): string {
  return `<div role="img" aria-label="Graphic preview" style="flex: 0 0 auto; width: 152px; height: 152px; box-sizing: border-box; padding: 14px; border-radius: 10px; background: #17151c; color: #f4f2ee; display: flex; flex-direction: column; justify-content: space-between"><span style="font-size: 12px; font-weight: 600">MCG Property</span><span style="display: flex; flex-direction: column; gap: 6px"><span style="display: block; width: 96px; height: 6px; border-radius: 3px; background: #f4f2ee"></span><span style="display: block; width: 64px; height: 6px; border-radius: 3px; background: #8c8892"></span></span><span style="font-family: ${MONO}; font-size: 9px; font-weight: 600; letter-spacing: 0.14em">${escapeHtml(tag)}</span></div>`
}

function fact(label: string, value: string): string {
  return `<div style="display: flex; align-items: center; gap: 12px; min-height: 28px"><dt style="flex: 0 0 76px; color: #5f5d59">${label}</dt><dd style="margin: 0">${value}</dd></div>`
}

function decision(kind: 'post' | 'review' | 'enquiry' | 'complaint', hrefBase: string, realId?: string): string {
  const body = kind === 'post'
    ? `<div style="display: flex; flex-wrap: wrap; align-items: flex-start; gap: 20px">${tile('TEMPLATE')}<dl style="flex: 1 1 240px; min-width: 0; margin: 0; display: flex; flex-direction: column; gap: 6px; font-size: 13px">${fact('Title', chip('post title'))}${fact('Goes out', chip('day and time'))}${fact('Channels', 'Facebook, Instagram')}${fact('Template', chip('template'))}${fact('Version', `${chip('number')}${tip('An approval covers this exact version. Any edit makes a new one.')}`)}</dl></div><div><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Caption</p>${bars(['100%', '96%', '88%', '54%'])}</div><details style="font-size: 13px"><summary style="cursor: pointer; font-weight: 500; color: #57534e">Sources (2)</summary><ul style="margin: 8px 0 0; padding-left: 18px; color: #5f5d59"><li>Listing record</li><li>Saved business details</li></ul></details>`
    : kind === 'review'
      ? `<p style="margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; color: #5f5d59">${icon(ICONS.reviews, '#8a5a00')}${chip('rating')}${chip('reviewer')}</p><div><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Review</p>${bars(['100%', '92%', '60%'])}</div><div style="padding: 14px; border-radius: 10px; background: #f7f6f4"><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Drafted reply</p>${bars(['100%', '62%'], '#e6e4e0')}</div>`
      : kind === 'enquiry'
        ? `<p style="margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; color: #5f5d59">${chip('name')}General question</p><div><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Message</p>${bars(['100%', '58%'])}</div><div style="padding: 14px; border-radius: 10px; background: #f7f6f4"><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Drafted reply</p>${bars(['100%', '70%'], '#e6e4e0')}</div>`
        : `<p style="margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 13px; color: #5f5d59">${chip('name')}Complaint</p><div><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Message</p>${bars(['100%', '94%', '46%'])}</div><p style="margin: 0; display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: 10px; background: #fdeceb; font-size: 13px">${icon(ICONS.alert, '#b3261e')}The AI won’t reply. A person answers.</p>`
  const yes = realId
    ? `<form method="post" action="/approvals" style="display: inline"><input type="hidden" name="action" value="bridge"><input type="hidden" name="id" value="${escapeHtml(realId)}"><input type="hidden" name="reply" value="Y"><button type="submit" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 36px; padding: 0 8px 0 14px; box-sizing: border-box; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500; cursor: pointer">Approve${keycap('Y', 'blue')}</button></form>`
    : `<a href="${hrefBase}${hrefBase.includes('?') ? '&' : '?'}out=yes" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 36px; padding: 0 8px 0 14px; box-sizing: border-box; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500; text-decoration: none">Approve${keycap('Y', 'blue')}</a>`
  const change = `<a href="${hrefBase}${hrefBase.includes('?') ? '&' : '?'}out=change" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 36px; padding: 0 8px 0 14px; box-sizing: border-box; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff; color: #1c1b1a; font-weight: 500; text-decoration: none">Request changes${keycap('C', 'light')}</a>`
  const no = realId
    ? `<form method="post" action="/approvals" style="display: inline"><input type="hidden" name="action" value="bridge"><input type="hidden" name="id" value="${escapeHtml(realId)}"><input type="hidden" name="reply" value="N"><button type="submit" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 36px; padding: 0 8px 0 12px; box-sizing: border-box; border: 0; border-radius: 8px; background: transparent; color: #b3261e; font-weight: 500; cursor: pointer">Reject${keycap('N', 'red')}</button></form>`
    : `<a href="${hrefBase}${hrefBase.includes('?') ? '&' : '?'}out=no" style="display: inline-flex; align-items: center; justify-content: center; gap: 10px; min-height: 36px; padding: 0 8px 0 12px; box-sizing: border-box; border: 0; border-radius: 8px; background: transparent; color: #b3261e; font-weight: 500; text-decoration: none">Reject${keycap('N', 'red')}</a>`
  const actions = kind === 'complaint'
    ? `<div style="display: flex; flex-wrap: wrap; align-items: flex-end; gap: 8px; padding: 14px 24px; box-sizing: border-box; border-top: 1px solid #f0eeeb"><div style="flex: 0 1 260px; display: flex; flex-direction: column; gap: 6px"><label for="assignee" style="font-size: 13px; font-weight: 500">Assign to</label><select id="assignee" style="width: 100%; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid #8f8b86; border-radius: 8px; background: #ffffff; color: #1c1b1a"><option>Cindy McGillivray</option><option>Listing agent</option><option>Someone else</option></select></div><button type="button" style="display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500">Mark handled</button></div>`
    : `<div style="display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 14px 24px; box-sizing: border-box; border-top: 1px solid #f0eeeb">${yes}${change}${no}</div>`
  return `<div style="display: flex; flex-direction: column; gap: 18px; max-width: 760px; padding: 20px 24px; box-sizing: border-box">${body}</div>${actions}`
}

function sydneyToday(): Date {
  const parts = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date())
  const pick = (type: string) => Number(parts.find((part) => part.type === type)?.value ?? '1')
  return new Date(pick('year'), pick('month') - 1, pick('day'))
}

function todayPage(search: Search, panel: string): string {
  const setup = panel === 'setup' || panel === 'channels' || search.tab === 'setup'
  const tab = setup ? (search.tab === 'activity' ? 'activity' : 'setup') : (search.tab === 'activity' ? 'activity' : 'needs')
  const dateLine = sydneyToday().toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })
  const needs = [
    ['post', 'New post', 'Facebook + Instagram', ICONS.content, '#eaf1fe', '#1d4ed8', 'Pending', '#fff3d6', '#8a5a00'],
    ['review', 'Review reply', 'Google', ICONS.reviews, '#fff3d6', '#8a5a00', 'Pending', '#fff3d6', '#8a5a00'],
    ['enquiry', 'Message reply', 'Facebook', ICONS.message, '#f0eeeb', '#57534e', 'Pending', '#fff3d6', '#8a5a00'],
    ['complaint', 'Complaint', 'Facebook', ICONS.alert, '#fdeceb', '#b3261e', 'Needs a person', '#fdeceb', '#b3261e'],
  ]
  const activity = [
    ['Hermes', 'Sent a post to Cindy on WhatsApp', '/approvals'],
    ['Writer', 'Drafted a post', '/content'],
    ['Reviews', 'Drafted a reply to a Google review', '/reviews'],
    ['Inbox', 'Drafted a reply to a question', '/enquiries'],
    ['Inbox', 'Passed a sales lead to an agent', '/enquiries'],
    ['Inbox', 'Flagged a complaint for a person', '/enquiries'],
  ]
  const steps = [
    ['Staff sign-in', 'Engine Labs', 'To do', 'Add Microsoft sign-in, so only MCG staff can open the dashboard.', '/settings'],
    ['Facebook and Instagram', 'MCG + Engine Labs', 'To do', 'Connect the Page and the Instagram account for posting.', '/settings'],
    ['Google reviews', 'Google', 'Waiting', 'Google is reviewing access. Paste new reviews by hand until then.', '/settings'],
    ['Website analytics', 'MCG', 'To do', 'Connect Google Analytics to count visits from posts.', '/settings'],
    ['Supervised test', 'MCG + Engine Labs', 'To do', 'Walk through each section with staff while posting stays off.', ''],
    ['Switch on the AI crew', 'Admin', 'To do', 'Turn the assistants on one at a time.', '/crew'],
  ]
  const sel = Number(search.sel ?? '0')
  const rows = tab === 'needs'
    ? needs.map((item, index) => row(`/?tab=needs&sel=${index}`, index === sel, `${badge(item[3] ?? '', item[4] ?? '', item[5] ?? '')}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-weight: 500">${item[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[2]}</span></span><span style="flex: 0 0 auto; display: flex; flex-direction: column; align-items: flex-end; gap: 4px"><span style="font-family: ${MONO}; font-size: 11px; color: #5f5d59">--:--</span>${pill(item[6] ?? '', item[7] ?? '', item[8] ?? '')}</span>`))
    : tab === 'activity'
      ? (setup ? [] : activity.map((item, index) => row(`/?tab=activity&sel=${index}`, index === sel, `${badge(ICONS.crew, '#f0eeeb', '#57534e')}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-weight: 500">${item[0]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[1]}</span></span><span style="font-family: ${MONO}; font-size: 11px; color: #5f5d59">--:--</span>`)))
      : steps.map((item, index) => row(`/?tab=setup&sel=${index}`, index === sel, `${badge(ICONS.approvals, '#f0eeeb', '#57534e')}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-weight: 500">${item[0]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[1]}</span></span>${pill(item[2] ?? '', item[2] === 'Waiting' ? '#fff3d6' : '#f0eeeb', item[2] === 'Waiting' ? '#8a5a00' : '#57534e')}`))
  const current = tab === 'needs' ? needs[Math.min(sel, needs.length - 1)] : tab === 'activity' ? activity[Math.min(sel, Math.max(activity.length - 1, 0))] : steps[Math.min(sel, steps.length - 1)]
  const kind = (current?.[0] === 'review' || current?.[0] === 'enquiry' || current?.[0] === 'complaint' ? current[0] : 'post') as 'post' | 'review' | 'enquiry' | 'complaint'
  const detail = tab === 'needs' && current
    ? `${detailHead(`<div style="display: flex; align-items: center; gap: 10px; min-width: 0">${h2(String(current[1]))}<span style="font-size: 13px; color: #5f5d59">${current[2]}</span></div>${pill(String(current[6]), String(current[7]), String(current[8]))}`)}${decision(kind, `/?tab=needs&sel=${sel}`)}`
    : tab === 'activity' && !setup && current
      ? `${detailHead(`<div style="display: flex; align-items: center; gap: 10px">${h2(String(current[0]))}<span style="font-size: 13px; color: #5f5d59">AI assistant</span></div>${pill('Done', '#e7f4ea', '#176c30')}`)}<dl style="margin: 0; display: flex; flex-direction: column; gap: 12px; padding: 20px 24px; font-size: 13px"><div style="display: flex; gap: 12px"><dt style="flex: 0 0 76px; color: #5f5d59">Action</dt><dd style="margin: 0">${current[1]}</dd></div><div style="display: flex; gap: 12px"><dt style="flex: 0 0 76px; color: #5f5d59">Time</dt><dd style="margin: 0; font-family: ${MONO}; font-size: 12px">--:--</dd></div><div style="display: flex; gap: 12px"><dt style="flex: 0 0 76px; color: #5f5d59">Record</dt><dd style="margin: 0">Kept in the audit history</dd></div></dl><div style="display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 24px; border-top: 1px solid #f0eeeb"><a href="${current[2]}" style="display: inline-flex; align-items: center; justify-content: center; min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff; color: #1c1b1a; font-weight: 500; text-decoration: none">Open ${current[2] === '/approvals' ? 'Approvals' : current[2] === '/content' ? 'Content' : current[2] === '/reviews' ? 'Reviews' : 'Inbox'}</a></div>`
      : tab === 'setup' && current
        ? `${detailHead(`${h2(String(current[0]))}${pill(String(current[2]), current[2] === 'Waiting' ? '#fff3d6' : '#f0eeeb', current[2] === 'Waiting' ? '#8a5a00' : '#57534e')}`)}<div style="display: flex; flex-direction: column; gap: 8px; max-width: 760px; padding: 20px 24px"><p style="margin: 0">${current[3]}</p><p style="margin: 0; font-size: 13px; color: #5f5d59">Owner: ${current[1]}</p></div>${current[4] ? `<div style="padding: 14px 24px; border-top: 1px solid #f0eeeb"><a href="${current[4]}" style="display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; color: #1c1b1a; font-weight: 500; text-decoration: none">Open ${current[4] === '/crew' ? 'AI crew' : 'Settings'}</a></div>` : ''}`
        : `<div style="display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; min-height: 360px; text-align: center"><p style="margin: 6px 0 0; font-weight: 600">No activity yet</p><p style="margin: 0; font-size: 13px; color: #5f5d59">Everything the AI crew does is recorded here.</p></div>`
  const list = `${headRow(`${h1('Today')}<span style="font-size: 13px; color: #5f5d59">${escapeHtml(dateLine)}</span>`)}
<div style="padding: 10px 12px 4px"><div role="group" aria-label="View" style="display: flex; gap: 2px; padding: 3px; border-radius: 8px; background: #f0eeeb">${segLink(setup ? '/?tab=setup' : '/', setup ? 'Setup' : 'Needs you', tab !== 'activity', `<span style="font-size: 12px; color: #5f5d59">${setup ? steps.length : needs.length}</span>`)}${segLink('/?tab=activity', 'Activity', tab === 'activity')}</div></div>
<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${rows.join('')}${rows.length === 0 ? '<p style="margin: 0; padding: 14px 10px; font-size: 13px; color: #5f5d59">No activity yet.</p>' : ''}</div>`
  return shell('today', 'Today', 'Today', list, 'Details', detail)
}

const TYPES: [string, string, string, string][] = [
  ['NEW LISTING', 'New listing', 'listing', 'listings and property stories'],
  ['OPEN HOME', 'Open home', 'listing', 'listings and property stories'],
  ['AUCTION', 'Auction', 'listing', 'listings and property stories'],
  ['SOLD', 'Sold', 'listing', 'listings and property stories'],
  ['PROPERTY FEATURE', 'Property feature', 'listing', 'home, design and culture'],
  ['MARKET UPDATE', 'Market update', 'source', 'property and market education'],
  ['PROPERTY TIP', 'Property tip', 'none', 'property and market education'],
  ['LOCAL SPOTLIGHT', 'Local spotlight', 'place', 'Shoalhaven life'],
  ['TEAM PROFILE', 'Team profile', 'person', 'people and trust'],
  ['COMMUNITY EVENT', 'Community event', 'event', 'community campaigns'],
]

function contentPage(search: Search, panel: string, made: Made): string {
  const looks: Record<string, [string, string, string, string]> = {
    posted: ['Posted', '#e7f4ea', '#176c30', '#1f9d4c'],
    scheduled: ['Scheduled', '#eaf1fe', '#1d4ed8', '#2563eb'],
    needs: ['Needs approval', '#fff3d6', '#8a5a00', '#d29b00'],
    writing: ['Drafting', '#f0eeeb', '#57534e', '#8b8884'],
    idea: ['Idea', '#f0eeeb', '#57534e', '#cfccc7'],
  }
  const plan: Record<number, [string, string]> = { 1: ['posted', 'PROPERTY TIP'], 3: ['posted', 'LOCAL SPOTLIGHT'], 7: ['needs', 'NEW LISTING'], 8: ['writing', 'MARKET UPDATE'], 9: ['scheduled', 'TEAM PROFILE'], 11: ['scheduled', 'COMMUNITY EVENT'], 14: ['idea', 'PROPERTY TIP'], 16: ['idea', 'LOCAL SPOTLIGHT'], 18: ['idea', 'PROPERTY FEATURE'] }
  const today = sydneyToday()
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 6) % 7) - 7)
  const dayAt = (n: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + n)
  const short = (date: Date) => date.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' })
  const filter = search.filter || (panel === 'drafts' ? 'drafts' : panel === 'posted' ? 'posted' : 'upcoming')
  const fits = (status: string) => filter === 'all' || (filter === 'upcoming' && (status === 'needs' || status === 'scheduled')) || (filter === 'drafts' && (status === 'idea' || status === 'writing')) || (filter === 'posted' && status === 'posted')
  const composing = search.new === '1'
  const sel = plan[Number(search.day ?? '9')] ? Number(search.day ?? '9') : 9
  const days = Array.from({ length: 21 }, (_, n) => {
    const date = dayAt(n)
    const item = plan[n]
    const on = !composing && n === sel
    const isToday = date.getTime() === today.getTime()
    const style = `display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; height: 36px; padding: 0; border: 0; border-radius: 8px; background: ${on ? ON : 'transparent'}; color: ${isToday ? '#2563eb' : date.getTime() < today.getTime() ? '#8b8884' : '#1c1b1a'}; font-size: 12px; font-weight: ${isToday || on ? 600 : 400}; text-decoration: none`
    const dot = item ? looks[item[0]]?.[3] ?? 'transparent' : 'transparent'
    const body = `<span>${date.getDate()}</span><span aria-hidden="true" style="width: 5px; height: 5px; border-radius: 50%; background: ${dot}"></span>`
    return item
      ? `<a href="/content?day=${n}&amp;filter=${filter}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${escapeHtml(short(date))}: ${looks[item[0]]?.[0] ?? ''}" style="${style}">${body}</a>`
      : `<span aria-disabled="true" style="${style}; cursor: default">${body}</span>`
  }).join('')
  const filters = [['all', 'All'], ['upcoming', 'Upcoming'], ['drafts', 'Drafts'], ['posted', 'Posted']].map(([id, label]) => segLink(`/content?filter=${id}`, label ?? '', id === filter)).join('')
  const dayName = (n: number) => {
    const date = dayAt(n)
    const diff = Math.round((date.getTime() - today.getTime()) / 86400000)
    if (diff === 0) return 'Today'
    if (diff === 1) return 'Tomorrow'
    if (diff === -1) return 'Yesterday'
    return date.toLocaleDateString('en-AU', { weekday: 'short', day: 'numeric', month: 'short' })
  }
  const groups = Object.keys(plan).map(Number).sort((a, b) => a - b).filter((key) => fits(plan[key]?.[0] ?? '')).map((key) => {
    const item = plan[key]
    const look = looks[item?.[0] ?? 'idea']
    const type = TYPES.find((entry) => entry[0] === item?.[1])
    return `<div><p style="margin: 10px 10px 2px; font-size: 12px; font-weight: 600; color: #5f5d59">${escapeHtml(dayName(key))}</p>${row(`/content?day=${key}&filter=${filter}`, !composing && key === sel, `${badge(ICONS.content, look?.[1] ?? '', look?.[2] ?? '')}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-weight: 500">${type?.[1] ?? ''}</span><span style="display: block; font-size: 13px; color: #5f5d59">${look?.[0] ?? ''} · Facebook, Instagram</span></span><span style="font-family: ${MONO}; font-size: 11px; color: #5f5d59">--:--</span>`, 56)}</div>`
  }).join('')
  const selected = plan[sel]
  const look = looks[selected?.[0] ?? 'scheduled']
  const fallback = TYPES[8] ?? ['TEAM PROFILE', 'Team profile', 'person', 'people and trust']
  const type = TYPES.find((entry) => entry[0] === selected?.[1]) ?? fallback
  const preview = made?.still === 'generated' && made.image
    ? `<figure style="margin: 0"><img src="${escapeHtml(made.image)}" alt="Generated still" style="width: 152px; height: 152px; object-fit: cover; border-radius: 10px"><figcaption>New still from the image model. This is not a photograph of a property.</figcaption></figure>`
    : tile(type[0])
  const foot = selected?.[0] === 'needs'
    ? `<a href="/approvals" style="display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500; text-decoration: none">Review</a>`
    : selected?.[0] === 'scheduled'
      ? `<button type="button" style="min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500">Save changes</button><button type="button" style="min-height: 36px; padding: 0 12px; border: 0; background: transparent; color: #b3261e; font-weight: 500">Unschedule</button>`
      : selected?.[0] === 'posted'
        ? `<a href="/performance" style="display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; color: #1c1b1a; font-weight: 500; text-decoration: none">View results</a>`
        : selected?.[0] === 'idea'
          ? `<a href="/content?new=1" style="display: inline-flex; align-items: center; min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500; text-decoration: none">Draft now</a>`
          : `<button type="button" style="min-height: 36px; padding: 0 12px; border: 0; background: transparent; color: #b3261e; font-weight: 500">Cancel draft</button>`
  const detail = composing
    ? `${detailHead(`${h2('New post')}<a href="/content" aria-label="Close" style="color: #5f5d59; text-decoration: none">Close</a>`)}<form method="post" action="/content/generate" style="display: flex; flex-direction: column; gap: 16px; max-width: 760px; padding: 20px 24px"><div style="display: flex; flex-wrap: wrap; gap: 12px"><div style="flex: 1 1 220px; display: flex; flex-direction: column; gap: 6px"><label for="type" style="font-size: 13px; font-weight: 500">Type</label><select id="type" name="type" style="width: 100%; min-height: 36px; padding: 0 10px; border: 1px solid #8f8b86; border-radius: 8px">${TYPES.map((entry) => `<option value="${entry[0]}"${entry[0] === 'PROPERTY TIP' ? ' selected' : ''}>${entry[1]}</option>`).join('')}</select></div><div style="flex: 1 1 220px; display: flex; flex-direction: column; gap: 6px"><span style="font-size: 13px; font-weight: 500">Topic</span><span style="display: flex; align-items: center; min-height: 36px; padding: 0 10px; border-radius: 8px; background: #f7f6f4; color: #57534e">Property and market education</span><input type="hidden" name="topic" value="property and market education"></div></div><div><div style="display: flex; align-items: center">${tip('The writer uses only these facts and MCG’s saved details. Required facts are marked *.')} <span style="font-size: 13px; font-weight: 600">Facts</span></div><label for="notes" style="display: block; margin-top: 10px; font-size: 13px; font-weight: 500">Notes for the writer</label><input id="notes" placeholder="Optional" style="width: 100%; min-height: 36px; margin-top: 6px; padding: 0 10px; border: 1px solid #8f8b86; border-radius: 8px"></div><p style="margin: 0; font-size: 12px; color: #8b8884">No campaign dates. Marketing is ongoing.</p><div style="display: flex; gap: 16px">${tile('PROPERTY TIP')}<label style="flex: 1 1 200px">Caption<textarea name="caption" rows="4" placeholder="Generated caption" style="width: 100%; min-height: 96px; margin-top: 6px; padding: 8px 10px; border: 1px solid #8f8b86; border-radius: 8px"></textarea></label></div><div style="display: flex; gap: 8px"><button type="submit" style="min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500">Generate draft</button><button type="button" style="min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500">Send for approval</button><button type="submit" style="min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff">Regenerate</button></div></form>`
    : `${detailHead(`<div style="display: flex; align-items: center; gap: 10px">${h2(type[1])}${pill(look?.[0] ?? '', look?.[1] ?? '', look?.[2] ?? '')}</div><a href="/content?new=1" style="display: inline-flex; align-items: center; min-height: 32px; padding: 0 12px; border: 1px solid #dcd9d5; border-radius: 8px; color: #1c1b1a; font-size: 13px; font-weight: 500; text-decoration: none">Duplicate</a>`)}
<div style="display: flex; flex-direction: column; gap: 18px; max-width: 760px; padding: 20px 24px"><div style="display: flex; flex-wrap: wrap; gap: 20px">${preview}<div style="flex: 1 1 240px">${chip('post title')}<div style="margin-top: 10px">${bars(['100%', '92%', '58%'])}</div></div></div><fieldset style="margin: 0; padding: 0; border: 0; display: flex; gap: 20px"><legend style="font-size: 13px; font-weight: 500">Channels</legend><label><input type="checkbox" checked disabled> Facebook</label><label><input type="checkbox" checked disabled> Instagram</label></fieldset><p style="margin: 0; font-size: 12px; color: #8b8884">No campaign dates. Marketing is ongoing.</p></div>
<div style="display: flex; flex-wrap: wrap; gap: 8px; padding: 14px 24px; border-top: 1px solid #f0eeeb">${foot}</div>`
  const list = `${headRow(`${h1('Content')}${blueButton('New post', '/content?new=1')}`)}
<div style="padding: 12px 12px 4px"><p style="margin: 0 4px 6px; font-size: 13px; font-weight: 600">${escapeHtml(short(start))} – ${escapeHtml(short(dayAt(20)))}</p><div aria-hidden="true" style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); text-align: center; font-size: 11px; font-weight: 500; color: #5f5d59"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div style="display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); row-gap: 2px; margin-top: 4px">${days}</div></div>
<div style="padding: 8px 12px 4px"><div role="group" aria-label="Filter" style="display: flex; gap: 2px; padding: 3px; border-radius: 8px; background: #f0eeeb">${filters}</div></div>
<div style="display: flex; flex-direction: column; padding: 2px 6px 8px">${groups}</div>`
  return shell('content', 'Content', 'Posts', list, 'Details', detail)
}

const CHAT_SCRIPT = `<script>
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

function approvalsPage(input: LookInput): string {
  const open = input.search.open || 'post'
  const rows = [
    ['post', 'New post', 'Facebook + Instagram', ICONS.content, '#eaf1fe', '#1d4ed8', 'Pending', '#fff3d6', '#8a5a00'],
    ['review', 'Review reply', 'Google', ICONS.reviews, '#fff3d6', '#8a5a00', 'Pending', '#fff3d6', '#8a5a00'],
    ['enquiry', 'Message reply', 'Facebook', ICONS.message, '#f0eeeb', '#57534e', 'Pending', '#fff3d6', '#8a5a00'],
  ]
  const current = rows.find((item) => item[0] === open) ?? rows[0]
  const real = input.requests.find((item) => item.kind === 'post' && !item.decision)
  const listRows = rows.map((item) => row(`/approvals?open=${item[0]}`, item[0] === open, `${badge(item[3] ?? '', item[4] ?? '', item[5] ?? '')}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-weight: 500">${item[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[2]}</span></span><span style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px"><span style="font-family: ${MONO}; font-size: 11px; color: #5f5d59">--:--</span>${pill(item[6] ?? '', item[7] ?? '', item[8] ?? '')}</span>`)).join('')
  const live = input.requests.filter((item) => item.kind === 'post').map((item) => `<p>${escapeHtml(item.text)}</p>${item.image ? `<img src="${escapeHtml(item.image)}" alt="Draft still">` : ''}`).join('')
  const waiting = [...input.store.items.values()].filter((item) => item.status === 'AWAITING_APPROVAL')
  const records = waiting.map((item) => `<pre>${escapeHtml(approvalMessage(item))}</pre>`).join('')
  const chat = input.chat.length === 0
    ? '<p>No WhatsApp messages have arrived on this page yet.</p>'
    : input.chat.map((line) => `<article class="item"><p>${line.role === 'request' ? 'Hermes' : 'WhatsApp'}</p><p>${escapeHtml(line.text)}</p></article>`).join('')
  const notice = input.notice === 'chat-saved' ? '<p>Your reply is on this page. Hermes copies it to WhatsApp.</p>' : ''
  const kind = (current?.[0] === 'review' || current?.[0] === 'enquiry' ? current[0] : 'post') as 'post' | 'review' | 'enquiry'
  const list = `${headRow(`<div style="display: flex; align-items: center">${h1('Approvals')}${tip('Approve here, or reply Y, C or N on WhatsApp. The first answer counts, and an approved post goes out once.')}</div><span style="font-size: 13px; color: #5f5d59">3 pending</span>`)}
<div style="display: flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 16px; border-bottom: 1px solid #f0eeeb; font-size: 12px; color: #5f5d59"><span aria-hidden="true" style="width: 7px; height: 7px; border-radius: 50%; background: #1f9d4c"></span>WhatsApp connected</div>
<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${listRows}</div>`
  const detail = `${detailHead(`<div style="display: flex; align-items: center; gap: 10px">${h2(String(current?.[1] ?? 'New post'))}<span style="font-size: 13px; color: #5f5d59">${current?.[2] ?? ''}</span></div><span style="font-family: ${MONO}; font-size: 12px; color: #5f5d59">#${chip('id')}</span>`)}
${decision(kind, `/approvals?open=${open}`, real?.id)}
${live}${records}
<div style="max-width: 760px; padding: 8px 24px 20px"><p style="margin: 0 0 8px; font-weight: 600">WhatsApp</p><div id="whatsapp-log">${chat}</div>${notice}<form method="post" action="/approvals"><input type="hidden" name="action" value="chat"><label>Your reply <input name="reply" placeholder="Your reply" style="min-height: 36px; padding: 0 10px; border: 1px solid #8f8b86; border-radius: 8px"></label> <button type="submit" style="min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff">Save on this page</button></form></div>${CHAT_SCRIPT}`
  return shell('approvals', 'Approvals', 'Waiting for approval', list, 'Selected item', detail)
}

function enquiriesPage(enquiries: readonly Enquiry[], search: Search): string {
  const samples = [
    ['m1', 'Facebook', 'COMPLAINT', 'Complaint', 'person', 'Needs a person', '#fdeceb', '#b3261e', ICONS.alert],
    ['m2', 'Instagram', 'SALES_LEAD', 'Wants to buy or sell', 'agent', 'For an agent', '#fff3d6', '#8a5a00', ICONS.home],
    ['m3', 'Facebook', 'GENERAL_QUESTION', 'General question', 'draft', 'Reply drafted', '#eaf1fe', '#1d4ed8', ICONS.message],
    ['m4', 'Instagram', 'SPAM', 'Spam', 'spam', 'No reply', '#f0eeeb', '#57534e', ICONS.approvals],
  ]
  const live = enquiries.length > 0
  const filter = search.filter || 'all'
  const filters = [['all', 'All', '4'], ['person', 'Needs a person', '1'], ['agent', 'For an agent', '1'], ['draft', 'Reply drafted', '1'], ['spam', 'Spam', '1']]
  const chips = filters.map(([id, label, n]) => {
    const on = id === filter
    return `<a href="/enquiries?filter=${id}" aria-pressed="${on ? 'true' : 'false'}" style="flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; min-height: 30px; padding: 0 10px; border: 1px solid ${on ? '#bcd0fb' : '#dcd9d5'}; border-radius: 999px; background: ${on ? ON : '#ffffff'}; color: ${on ? '#1d4ed8' : '#1c1b1a'}; font-size: 13px; font-weight: 500; text-decoration: none">${label}<span style="font-size: 12px; color: #5f5d59">${n}</span></a>`
  }).join('')
  const visible = samples.filter((item) => filter === 'all' || item[4] === filter)
  const selected = visible.find((item) => item[0] === (search.id || visible[0]?.[0])) ?? visible[0]
  const rows = live
    ? enquiries.map((item, index) => row(`/enquiries?item=${index}`, index === 0, `${badge(ICONS.message, '#f0eeeb', '#57534e')}<span style="flex: 1 1 auto"><span style="display: block; font-weight: 500">${escapeHtml(item.classification)}</span><span style="font-size: 13px; color: #5f5d59">${escapeHtml(item.channel)} · ${escapeHtml(item.person)}</span></span>`))
    : visible.map((item) => row(`/enquiries?filter=${filter}&id=${item[0]}`, item[0] === selected?.[0], `${badge(item[8] ?? '', item[6] ?? '', item[7] ?? '')}<span style="flex: 1 1 auto; min-width: 0"><span style="display: block; font-weight: 500">${item[3]}</span><span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #5f5d59">${item[1]}${chip('name')}</span></span><span style="display: flex; flex-direction: column; align-items: flex-end; gap: 4px"><span style="font-family: ${MONO}; font-size: 11px; color: #5f5d59">--:--</span>${pill(item[5] ?? '', item[6] ?? '', item[7] ?? '')}</span>`))
  const real = enquiries[0]
  const reply = real
    ? `<p>${escapeHtml(real.channel)} · ${escapeHtml(real.person)}</p><p>${escapeHtml(real.classification)}</p>${real.status === 'draft' ? '<p>Held</p>' : ''}<form class="thread" method="post" action="/enquiries"><input type="hidden" name="action" value="reply"><input type="hidden" name="channel" value="${escapeHtml(real.channel)}"><input type="hidden" name="person" value="${escapeHtml(real.personId)}"><input type="hidden" name="target" value="${escapeHtml(real.externalId ?? '')}"><label>Your reply <textarea name="reply"></textarea></label><button type="submit">Send reply</button></form>`
    : selected
      ? `${detailHead(`<div style="display: flex; align-items: center; gap: 10px">${h2(String(selected[3]))}<span style="display: flex; align-items: center; gap: 6px; font-size: 13px; color: #5f5d59">${selected[1]}${chip('name')}</span></div>${pill(String(selected[5]), String(selected[6]), String(selected[7]))}`)}
<div class="thread" style="display: flex; flex-direction: column; gap: 18px; max-width: 760px; padding: 20px 24px"><label for="category" style="font-size: 13px; font-weight: 500">Category</label><select id="category" style="min-height: 36px; border: 1px solid #8f8b86; border-radius: 8px"><option value="PROPERTY_ENQUIRY">Property question</option><option value="SALES_LEAD">Wants to buy or sell</option><option value="GENERAL_QUESTION">General question</option><option value="COMPLAINT"${selected[2] === 'COMPLAINT' ? ' selected' : ''}>Complaint</option><option value="SPAM">Spam</option></select><div><p style="margin: 0 0 8px; font-size: 13px; font-weight: 500">Message</p>${bars(['100%', '92%', '48%'])}</div><label for="reply">Your reply</label><textarea id="reply" rows="3" style="width: 100%; min-height: 84px; padding: 8px 10px; border: 1px solid #8f8b86; border-radius: 8px"></textarea></div>
<div style="display: flex; gap: 8px; padding: 14px 24px; border-top: 1px solid #f0eeeb"><button type="button" style="min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500">Send reply</button><button type="button" style="min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff">Mark handled</button></div>`
      : '<p style="padding: 32px 24px; text-align: center; color: #5f5d59">No messages.</p>'
  const list = `${headRow(`${h1('Inbox')}<span style="font-size: 13px; color: #5f5d59">Facebook, Instagram</span>`)}
<div role="group" aria-label="Filter messages" style="display: flex; gap: 6px; padding: 10px 12px 4px; overflow-x: auto">${chips}</div>
<div class="menu inbox" style="display: flex; flex-direction: column; gap: 2px; padding: 6px; overflow-y: auto">${rows.join('')}</div>`
  return shell('inbox', 'Inbox', 'Messages', list, 'Message', reply)
}

function reviewsPage(desk: CommunityDesk, search: Search): string {
  const tab = search.tab === 'requests' ? 'requests' : 'reviews'
  const held = desk.reviews.length > 0 ? '<p>Draft reply. Not sent.</p>' : ''
  const list = `${headRow(`${h1('Reviews')}${blueButton('Request review')}`)}
<div style="display: flex; border-bottom: 1px solid #f0eeeb"><div style="flex: 1; padding: 8px 12px 10px 16px"><div style="font-size: 12px; color: #5f5d59">Rating</div><p style="margin: 0; font-size: 20px; font-weight: 600">—</p></div><div style="flex: 1; padding: 8px 12px; border-left: 1px solid #f0eeeb"><div style="font-size: 12px; color: #5f5d59">New</div><p style="margin: 0; font-size: 20px; font-weight: 600">—</p></div><div style="flex: 1; padding: 8px 12px; border-left: 1px solid #f0eeeb"><div style="font-size: 12px; color: #5f5d59">To reply</div><p style="margin: 0; font-size: 20px; font-weight: 600">—</p></div></div>
<div style="padding: 10px 12px 4px"><div role="group" aria-label="View" style="display: flex; gap: 2px; padding: 3px; border-radius: 8px; background: #f0eeeb">${segLink('/reviews', 'Reviews', tab === 'reviews', '<span style="font-size: 12px; color: #5f5d59">1</span>')}${segLink('/reviews?tab=requests', 'Requests', tab === 'requests', '<span style="font-size: 12px; color: #5f5d59">0</span>')}</div></div>
<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${tab === 'reviews' ? `${row('/reviews', true, `${badge(ICONS.reviews, '#fff3d6', '#8a5a00')}<span style="flex: 1"><span style="display: block">${chip('reviewer')}</span><span style="font-size: 13px; color: #5f5d59">Google</span></span>${pill('Pending', '#fff3d6', '#8a5a00')}`)}${row('/reviews?add=1', search.add === '1', `${badge(ICONS.plus, '#ffffff', '#57534e')}<span>Paste a review</span>`, 48)}` : '<p style="margin: 0; padding: 14px 10px; font-size: 13px; color: #5f5d59">No requests yet.</p>'}</div>`
  const detail = search.add === '1'
    ? `${detailHead(h2('Paste a review'))}<form method="post" action="/reviews" style="display: flex; flex-direction: column; gap: 12px; max-width: 760px; padding: 20px 24px"><label>Review <textarea name="text" rows="4" style="width: 100%; min-height: 96px; padding: 8px 10px; border: 1px solid #8f8b86; border-radius: 8px"></textarea></label><button type="submit" style="min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff">Save draft</button></form>`
    : `${detailHead(`${h2('Review reply')}${pill('Pending', '#fff3d6', '#8a5a00')}`)}${decision('review', '/reviews')}${held}<p hidden>No reviews yet.</p>`
  return shell('reviews', 'Reviews', 'Reviews', list, 'Review', detail)
}

function visibilityPage(desk: CommunityDesk, panel: string, search: Search): string {
  const fields = [
    ['businessName', 'Name', 'MCG Property'],
    ['address', 'Address', '37-43 Kinghorne Street, Nowra NSW 2541'],
    ['phone', 'Phone', '02 4418 1330'],
    ['website', 'Website', 'https://mcgproperty.com.au/'],
    ['openingHours', 'Hours', 'Monday to Friday, 9am to 6pm. Closed Saturday and Sunday.'],
    ['primaryCategory', 'Category', 'Real estate agency'],
    ['social', 'Social links', 'Not saved yet'],
  ]
  const selected = fields.some((field) => field[0] === (search.field || panel)) ? (search.field || panel) : 'phone'
  const current = fields.find((field) => field[0] === selected) ?? fields[2]
  const status = desk.checks.find((check) => check.businessField === selected)?.status
  const rows = fields.map((field) => {
    const fieldStatus = desk.checks.find((check) => check.businessField === field[0])?.status
    const word = fieldStatus ?? '3 to check'
    return row(`/visibility/${field[0]}`, field[0] === selected, `${badge(ICONS.visibility, '#f0eeeb', '#57534e')}<span style="flex: 1; min-width: 0"><span style="display: block; font-weight: 500">${field[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">${escapeHtml(field[2] ?? '')}</span></span>${pill(word, word === 'MISMATCH' ? '#fdeceb' : '#f0eeeb', word === 'MISMATCH' ? '#b3261e' : '#57534e')}`)
  }).join('')
  const pages = ['Google Business Profile', 'Facebook', 'Instagram'].map((name) => `<div style="display: flex; flex-direction: column; gap: 10px; padding: 12px 14px; border: 1px solid #ebe9e5; border-radius: 10px"><div style="display: flex; justify-content: space-between"><span style="font-weight: 500">${name}</span>${pill(status ?? 'Not checked', status === 'MISMATCH' ? '#fdeceb' : '#f0eeeb', status === 'MISMATCH' ? '#b3261e' : '#57534e')}</div>${name === 'Instagram' && selected === 'openingHours' ? '<p style="margin: 0; font-size: 13px; color: #5f5d59">This page doesn’t show it.</p>' : `<form method="post" action="/visibility" style="display: flex; gap: 8px"><input type="hidden" name="field" value="${escapeHtml(selected)}"><input name="observed" aria-label="${name}" placeholder="What the page shows" style="flex: 1; min-height: 36px; padding: 0 10px; border: 1px solid #8f8b86; border-radius: 8px"><button type="submit" style="min-height: 36px; padding: 0 14px; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff">Compare</button></form>`}</div>`).join('')
  const list = `${headRow(`<div style="display: flex; align-items: center">${h1('Visibility')}${tip('MCG’s saved details compared with each page. The watcher checks where it can, and you can check by hand.')}</div>`)}<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${rows}</div>`
  const detail = `${detailHead(`${h2(current?.[1] ?? 'Phone')}<a href="/settings" style="display: inline-flex; align-items: center; min-height: 32px; padding: 0 12px; border: 1px solid #dcd9d5; border-radius: 8px; color: #1c1b1a; font-size: 13px; font-weight: 500; text-decoration: none">Edit saved detail</a>`)}<div style="display: flex; flex-direction: column; gap: 14px; max-width: 760px; padding: 20px 24px"><div><p style="margin: 0; font-size: 12px; font-weight: 500; color: #5f5d59">Saved</p><p style="margin: 2px 0 0; font-size: 15px">${escapeHtml(current?.[2] ?? '')}</p></div>${pages}</div>`
  return shell('visibility', 'Visibility', 'Business details', list, 'Checks', detail)
}

function performancePage(panel: string, search: Search, metrics: readonly ManualMetric[]): string {
  const view = search.view || (panel === 'report' ? 'report' : 'overview')
  const now = sydneyToday()
  const month = (offset: number) => new Date(now.getFullYear(), now.getMonth() - offset, 1).toLocaleDateString('en-AU', { month: 'long', year: 'numeric' })
  const views = [
    ['overview', 'Overview', 'Key numbers this month', ICONS.results],
    ['activity', 'Activity', 'What the posts did', ICONS.results],
    ['signals', 'Signals', 'What people did', ICONS.message],
    ['outcomes', 'Outcomes', 'Traced to posts', ICONS.approvals],
    ['report', 'Monthly report', 'Drafted at month end', ICONS.doc],
    ['links', 'Tracking links', 'Count visits from a post', ICONS.link],
    ['figures', 'Add figures', 'For unconnected channels', ICONS.plus],
  ]
  const rows = views.map((item) => row(item[0] === 'report' ? '/performance/report' : `/performance?view=${item[0]}`, item[0] === view, `${badge(item[3] ?? '', '#f0eeeb', '#57534e')}<span style="flex: 1"><span style="display: block; font-weight: 500">${item[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[2]}</span></span>`, 56)).join('')
  const kpis = [['Posts', 'Publisher'], ['Reach', 'Facebook + Instagram'], ['Engagement', 'Facebook + Instagram'], ['Enquiries', 'Inbox'], ['New reviews', 'Google'], ['Website visits', 'Google Analytics']]
  const saved = metrics.length === 0 ? '' : `<ul>${metrics.map((row) => `<li>${row.channel === 'facebook' ? 'Facebook' : 'Instagram'} ${escapeHtml(row.metricDate)}: posts ${row.posts}, reach ${row.reach}, engagement ${row.engagement}. Source ${escapeHtml(row.source)}.</li>`).join('')}${metrics.some((row) => row.channel === 'instagram') ? '' : '<li>Instagram: no posts or reach yet</li>'}</ul>`
  const overview = `<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 170px), 1fr)); gap: 12px; max-width: 760px; padding: 20px 24px">${kpis.map(([label, from]) => `<div style="padding: 14px; border: 1px solid #ebe9e5; border-radius: 10px"><p style="margin: 0; font-size: 13px; color: #5f5d59">${label}</p><p style="margin: 4px 0 0; font-size: 24px; font-weight: 600">—</p><p style="margin: 2px 0 0; font-size: 12px; color: #5f5d59">${from}</p></div>`).join('')}</div><p style="margin: 0; padding: 0 24px 20px; font-size: 13px; color: #5f5d59">Figures are not connected, so these are not results.</p>${saved}`
  const titles: Record<string, string> = { overview: 'Overview', activity: 'Activity', signals: 'Signals', outcomes: 'Outcomes', report: 'Monthly report', links: 'Tracking links', figures: 'Add figures' }
  const list = `${headRow(`${h1('Results')}<select aria-label="Month" style="min-height: 32px; padding: 0 10px; border: 1px solid #dcd9d5; border-radius: 8px"><option>${escapeHtml(month(0))}</option><option>${escapeHtml(month(1))}</option><option>${escapeHtml(month(2))}</option></select>`)}<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${rows}</div>`
  const detail = `${detailHead(`${h2(titles[view] ?? 'Overview')}<span style="font-size: 13px; color: #5f5d59">${escapeHtml(month(0))}</span>`)}${view === 'overview' ? overview : view === 'report' ? '<div style="max-width: 760px; padding: 20px 24px"><p style="margin: 0">What happened —</p><p>What worked —</p><p>What needs attention —</p><a href="/performance/report">Monthly report</a></div>' : '<div style="padding: 20px 24px; color: #5f5d59">—</div>'}`
  return shell('results', 'Results', 'Results', list, 'Details', detail)
}

function adsPage(search: Search): string {
  const items = [
    ['account', 'Google Ads account', 'Owned by MCG', 'To do', ICONS.person, 'Connect MCG’s own Google Ads account. MCG keeps the billing.', 'Connect Google Ads'],
    ['limit', 'Monthly limit', 'Set by an admin', 'To do', ICONS.clock, 'Ads stop by themselves at this amount each month. The AI can’t raise it.', 'Save limit'],
    ['tracking', 'Conversion tracking', 'Google Analytics', 'To do', ICONS.results, 'Counts calls and enquiries that came from an ad.', 'Connect Google Analytics'],
    ['goahead', 'Go-ahead to add ads', 'MCG', 'To do', ICONS.approvals, 'Ads are added as their own piece of work, separate from posting.', ''],
    ['campaigns', 'Campaigns', 'None yet', 'Empty', ICONS.ads, '', ''],
  ]
  const sel = items.some((item) => item[0] === search.sel) ? search.sel : 'account'
  const current = items.find((item) => item[0] === sel) ?? items[0]
  const rows = items.map((item) => row(`/ads?sel=${item[0]}`, item[0] === sel, `${badge(item[4] ?? '', '#f0eeeb', '#57534e')}<span style="flex: 1"><span style="display: block; font-weight: 500">${item[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[2]}</span></span>${pill(item[3] ?? '', '#f0eeeb', '#57534e')}`)).join('')
  const list = `${headRow(`<div style="display: flex; align-items: center">${h1('Ads')}${tip('Google Ads. Suggested ads go to Approvals with their budget. Nothing spends without approval, and spend stops at the monthly limit.')}</div>${pill('Not set up', '#f0eeeb', '#57534e')}`)}<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${rows}</div>`
  const extra = sel === 'campaigns' ? '<div style="display: flex; flex-direction: column; align-items: center; min-height: 200px; padding: 24px; border: 1px dashed #dcd9d5; border-radius: 10px; text-align: center"><p style="margin: 0; font-weight: 600">No campaigns</p><p style="margin: 0; font-size: 13px; color: #5f5d59">Suggested ads appear in Approvals with their budget.</p></div>' : ''
  const action = current?.[6] ? `<div style="display: flex; align-items: center; gap: 2px; padding: 14px 24px; border-top: 1px solid #f0eeeb"><button type="button" disabled style="min-height: 36px; padding: 0 14px; border: 1px solid #e6e4e0; border-radius: 8px; background: #f0eeeb; color: #5f5d59">${current[6]}</button>${tip('Admins only.')}</div>` : ''
  const detail = `${detailHead(`${h2(current?.[1] ?? 'Google Ads account')}${pill(current?.[3] ?? 'To do', '#f0eeeb', '#57534e')}`)}<div style="display: flex; flex-direction: column; gap: 14px; max-width: 760px; padding: 20px 24px"><p style="margin: 0">${current?.[5] ?? ''}</p><p style="margin: 0">Ads are not connected.</p>${extra}</div>${action}`
  return shell('ads', 'Ads', 'Ads setup', list, 'Details', detail)
}

function crewPage(search: Search): string {
  const crew = [
    ['planner', 'Planner', 'Plans the calendar', 'Picks topics and dates across the six topics.', ['Suggest ideas', 'Fill the calendar'], ['Publish', 'Move dates you set'], []],
    ['writer', 'Writer', 'Drafts posts', 'Writes captions and graphics from saved facts only.', ['Draft captions', 'Make graphics'], ['Invent facts', 'Make property photos'], ['Drafted a post']],
    ['hermes', 'Hermes', 'WhatsApp approvals', 'Sends each approval to Cindy on WhatsApp and records her answer.', ['Send approval requests', 'Record answers'], ['Message customers', 'Approve by itself'], ['Sent a post to Cindy on WhatsApp']],
    ['publisher', 'Publisher', 'Posts on schedule', 'Posts approved versions at their time. One approval posts once.', ['Post approved content', 'Retry safe failures'], ['Post without approval', 'Post twice'], []],
    ['inbox', 'Inbox', 'Sorts messages', 'Reads comments and messages, sorts them and drafts simple replies.', ['Sort messages', 'Draft simple replies'], ['Reply to complaints', 'Send without approval'], ['Drafted a reply to a question']],
    ['reviews', 'Reviews', 'Requests and replies', 'Asks customers after a milestone and drafts replies to reviews.', ['Send review requests', 'Draft replies'], ['Choose who to ask', 'Reply without approval'], ['Drafted a reply to a Google review']],
    ['watcher', 'Watcher', 'Checks business details', 'Compares MCG’s saved details with Google, Facebook and Instagram.', ['Check listings', 'Flag differences'], ['Change a listing by itself'], []],
    ['reporter', 'Reporter', 'Monthly report', 'Writes the monthly report from recorded figures.', ['Summarise figures'], ['Claim sales it can’t trace'], []],
    ['ads', 'Ads', 'Google Ads', 'Will suggest ads with a budget for approval.', ['Suggest ads'], ['Spend without approval', 'Go over the limit'], []],
  ] as const
  const sel = crew.some((item) => item[0] === search.sel) ? search.sel : 'writer'
  const current = crew.find((item) => item[0] === sel) ?? crew[1]
  const rows = crew.map((item) => {
    const unset = item[0] === 'ads'
    return row(`/crew?sel=${item[0]}`, item[0] === sel, `${badge(ICONS.crew, unset ? '#f0eeeb' : '#e7f4ea', unset ? '#57534e' : '#176c30')}<span style="flex: 1"><span style="display: block; font-weight: 500">${item[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[2]}</span></span>${pill(unset ? 'Not set up' : 'Running', unset ? '#f0eeeb' : '#e7f4ea', unset ? '#57534e' : '#176c30')}`, 56)
  }).join('')
  const chips = (words: readonly string[], bg: string, fg: string) => words.map((word) => `<span style="display: inline-flex; align-items: center; height: 26px; padding: 0 10px; border-radius: 999px; background: ${bg}; color: ${fg}; font-size: 12px; font-weight: 500">${escapeHtml(word)}</span>`).join('')
  const recent = current?.[6].length ? `<ul style="list-style: none; margin: 0; padding: 0">${current[6].map((line) => `<li style="display: flex; gap: 12px; padding: 9px 0; border-top: 1px solid #f0eeeb; font-size: 13px"><span style="font-family: ${MONO}; font-size: 11px; color: #5f5d59">--:--</span><span>${escapeHtml(line)}</span></li>`).join('')}</ul>` : '<p style="margin: 0; padding: 9px 0; border-top: 1px solid #f0eeeb; font-size: 13px; color: #5f5d59">Nothing yet.</p>'
  const list = `${headRow(`<div style="display: flex; align-items: center">${h1('AI crew')}${tip('The assistants that run the marketing. Only admins can pause or resume them. Pausing stops new work straight away.')}</div><button type="button" style="min-height: 32px; padding: 0 12px; border: 1px solid #dcd9d5; border-radius: 8px; background: #ffffff; color: #b3261e; font-size: 13px">Pause all</button>`)}<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${rows}</div>`
  const running = current?.[0] !== 'ads'
  const detail = `${detailHead(`<div style="display: flex; align-items: center; gap: 10px">${h2(current?.[1] ?? 'Writer')}${pill(running ? 'Running' : 'Not set up', running ? '#e7f4ea' : '#f0eeeb', running ? '#176c30' : '#57534e')}</div>${running ? '<span style="font-size: 13px; color: #5f5d59">On</span>' : ''}`)}
<div style="display: flex; flex-direction: column; gap: 18px; max-width: 760px; padding: 20px 24px"><p style="margin: 0">${current?.[3] ?? ''}</p><div style="display: flex; flex-wrap: wrap; gap: 24px"><div style="flex: 1 1 220px"><p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; color: #5f5d59">CAN</p><div style="display: flex; flex-wrap: wrap; gap: 6px">${chips(current?.[4] ?? [], '#e7f4ea', '#176c30')}</div></div><div style="flex: 1 1 220px"><p style="margin: 0 0 8px; font-size: 12px; font-weight: 600; color: #5f5d59">NEVER</p><div style="display: flex; flex-wrap: wrap; gap: 6px">${chips(current?.[5] ?? [], '#fdeceb', '#b3261e')}</div></div></div><dl style="margin: 0; display: flex; gap: 32px; font-size: 13px"><div style="display: flex; gap: 8px"><dt style="color: #5f5d59">Last run</dt><dd style="margin: 0; font-family: ${MONO}; font-size: 12px">--:--</dd></div><div style="display: flex; gap: 8px"><dt style="color: #5f5d59">Next run</dt><dd style="margin: 0; font-family: ${MONO}; font-size: 12px">--:--</dd></div></dl><div><p style="margin: 0 0 6px; font-size: 12px; font-weight: 600; color: #5f5d59">RECENT</p>${recent}</div></div>`
  return shell('crew', 'AI crew', 'Assistants', list, 'Assistant', detail)
}

function field(id: string, label: string, value: string, hint = ''): string {
  return `<div style="display: flex; flex-direction: column; gap: 6px"><label for="${id}" style="font-size: 13px; font-weight: 500">${label}</label><input id="${id}" value="${escapeHtml(value)}" placeholder="${escapeHtml(hint)}" style="width: 100%; min-height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid #8f8b86; border-radius: 8px"></div>`
}

function settingsPage(search: Search): string {
  const sections = [
    ['profile', 'Business profile', 'Name, address, hours', ICONS.building],
    ['voice', 'Brand voice', 'How the writer sounds', ICONS.voice],
    ['connections', 'Connections', 'Accounts MCG owns', ICONS.plug],
    ['team', 'Team and roles', 'Who can do what', ICONS.person],
    ['alerts', 'Alerts', 'When something breaks', ICONS.bell],
  ]
  const sel = sections.some((item) => item[0] === search.sel) ? search.sel : 'profile'
  const current = sections.find((item) => item[0] === sel) ?? sections[0]
  const rows = sections.map((item) => row(`/settings?sel=${item[0]}`, item[0] === sel, `${badge(item[3] ?? '', '#f0eeeb', '#57534e')}<span style="flex: 1"><span style="display: block; font-weight: 500">${item[1]}</span><span style="display: block; font-size: 13px; color: #5f5d59">${item[2]}</span></span>`, 56)).join('')
  const profile = `<div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 14px; max-width: 760px; padding: 20px 24px">${field('profile-name', 'Business name', 'MCG Property')}${field('profile-phone', 'Phone', '02 4418 1330')}${field('profile-address', 'Address', '37-43 Kinghorne Street, Nowra NSW 2541')}${field('profile-website', 'Website', projectConfig.website)}${field('profile-hours', 'Opening hours', 'Monday to Friday, 9am to 6pm. Closed Saturday and Sunday.')}${field('profile-category', 'Category', 'Real estate agency')}${field('profile-social', 'Social links', '', 'Facebook and Instagram page links')}</div><p style="margin: 0; padding: 0 24px 8px">${escapeHtml(projectConfig.marketingGoal)}</p>`
  const voice = `<div style="display: flex; flex-direction: column; gap: 18px; max-width: 760px; padding: 20px 24px"><div><span style="font-size: 13px; font-weight: 500">Words to avoid</span><div style="display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px">${['dream home', 'stunning', 'won’t last', 'hidden gem'].map((word) => `<span style="display: inline-flex; align-items: center; height: 28px; padding: 0 10px; border-radius: 999px; background: #f0eeeb">${escapeHtml(word)}</span>`).join('')}</div></div>${field('cta', 'Default call to action', 'Call the Nowra office on 02 4418 1330')}</div>`
  const connections = [['Facebook Page', 'Posting and messages', 'Connected'], ['Instagram', 'Posting and comments', 'Connected'], ['WhatsApp', 'Approvals with Hermes', 'Connected'], ['Google Business Profile', 'Reviews and listing', 'Waiting for Google'], ['Google Analytics', 'Website visits', 'Not connected'], ['Google Ads', 'Ads', 'Not set up']].map(([name, use, state], index) => `<div style="display: flex; align-items: center; gap: 12px; min-height: 60px; border-top: ${index === 0 ? '0' : '1px solid #f0eeeb'}"><span style="flex: 1"><span style="display: block; font-weight: 500">${name}</span><span style="display: block; font-size: 13px; color: #5f5d59">${use}</span></span>${pill(state ?? '', state === 'Connected' ? '#e7f4ea' : state === 'Waiting for Google' ? '#fff3d6' : '#f0eeeb', state === 'Connected' ? '#176c30' : state === 'Waiting for Google' ? '#8a5a00' : '#57534e')}</div>`).join('')
  const team = `<div style="max-width: 760px; padding: 12px 24px 20px"><div style="display: flex; align-items: center; gap: 12px; min-height: 60px"><span aria-hidden="true" style="width: 32px; height: 32px; border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; background: #eaf1fe; color: #1d4ed8; font-size: 12px; font-weight: 600">CM</span><span style="flex: 1"><span style="display: block; font-weight: 500">Cindy McGillivray</span><span style="display: block; font-size: 13px; color: #5f5d59">Social media and branding · approves posts</span></span><span>Publish</span></div></div>`
  const alerts = ['A post fails to go out', 'A connection expires', 'A post misses its time', 'Reviews stop syncing', 'Figures stop updating'].map((label) => `<div style="display: flex; align-items: center; justify-content: space-between; min-height: 52px; border-top: 1px solid #f0eeeb"><span>${label}</span><span aria-hidden="true" style="width: 36px; height: 20px; border-radius: 999px; background: #2563eb"></span></div>`).join('')
  const body = sel === 'voice' ? voice : sel === 'connections' ? `<div style="max-width: 760px; padding: 8px 24px 20px">${connections}</div>` : sel === 'team' ? team : sel === 'alerts' ? `<div style="max-width: 760px; padding: 8px 24px 20px">${alerts}</div>` : profile
  const list = `${headRow(h1('Settings'))}<div style="display: flex; flex-direction: column; gap: 2px; padding: 6px">${rows}</div>`
  const detail = `${detailHead(`<div style="display: flex; align-items: center">${h2(current?.[1] ?? 'Business profile')}${tip(sel === 'profile' ? 'These details feed every post and the Visibility checks.' : 'Saved for MCG staff.')}</div>`)}${body}<div style="padding: 14px 24px; border-top: 1px solid #f0eeeb"><button type="button" style="min-height: 36px; padding: 0 14px; border: 1px solid #2563eb; border-radius: 8px; background: #2563eb; color: #ffffff; font-weight: 500">Save changes</button></div>`
  return shell('settings', 'Settings', 'Settings', list, 'Details', detail)
}

export function renderLook(input: LookInput): string {
  if (input.page === 'content') return contentPage(input.search, input.panel, input.made)
  if (input.page === 'approvals') return approvalsPage(input)
  if (input.page === 'enquiries') return enquiriesPage(input.enquiries, input.search)
  if (input.page === 'reviews') return reviewsPage(input.desk, input.search)
  if (input.page === 'visibility') return visibilityPage(input.desk, input.panel, input.search)
  if (input.page === 'performance') return performancePage(input.panel, input.search, input.metrics)
  if (input.page === 'ads') return adsPage(input.search)
  if (input.page === 'crew') return crewPage(input.search)
  if (input.page === 'settings') return settingsPage(input.search)
  return todayPage(input.search, input.panel)
}
