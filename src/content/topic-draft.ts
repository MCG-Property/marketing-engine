import { CONTENT_PILLARS } from '../config/project-config.ts'
import { exampleDrafts } from './examples.ts'
import { generatedSample } from './generated-sample.ts'
import { renderVisual } from './render-visual.ts'
import type { DraftFacts } from './sources.ts'

export type TopicDraft = {
  topic: string
  title: string
  template: string
  caption: string
  image: string
  svg: string
}

const sampleByTemplate = new Map(exampleDrafts.map((draft) => [draft.template, draft]))

function graphic(template: DraftFacts['template'], title: string, line: string): string {
  return renderVisual({ template, title, lines: [line] }).replaceAll('../../brand/logo-wide.jpg', '/brand/logo-wide.jpg')
}

function fromExample(topic: string, template: DraftFacts['template']): TopicDraft {
  const draft = sampleByTemplate.get(template)
  const title = draft?.title ?? `Sample ${topic}`
  const caption = draft?.caption ?? title
  return { topic, title, template, caption, image: '', svg: graphic(template, title, caption) }
}

const drafts: Record<(typeof CONTENT_PILLARS)[number], TopicDraft> = {
  'property and market education': {
    topic: 'property and market education',
    title: generatedSample.title,
    template: generatedSample.template,
    caption: generatedSample.caption,
    image: generatedSample.image,
    svg: '',
  },
  'listings and property stories': fromExample('listings and property stories', 'NEW LISTING'),
  'Shoalhaven life': fromExample('Shoalhaven life', 'LOCAL SPOTLIGHT'),
  'people and trust': fromExample('people and trust', 'TEAM PROFILE'),
  'community campaigns': {
    topic: 'community campaigns',
    title: 'Sample community note',
    template: 'COMMUNITY EVENT',
    caption: 'Sample community note. No event, venue, or date is included.',
    image: '',
    svg: '',
  },
  'home, design and culture': {
    topic: 'home, design and culture',
    title: 'Sample home note',
    template: 'PROPERTY TIP',
    caption: 'Sample home note. No product is named.',
    image: '',
    svg: graphic('PROPERTY TIP', 'Sample home note', 'Sample home note. No product is named.'),
  },
}

export function topicDraft(topic: string): TopicDraft | null {
  if (!CONTENT_PILLARS.includes(topic as (typeof CONTENT_PILLARS)[number])) return null
  return drafts[topic as (typeof CONTENT_PILLARS)[number]]
}

export function topicDrafts(): readonly TopicDraft[] {
  return CONTENT_PILLARS.map((topic) => drafts[topic])
}

export function acceptableCaption(text: string): boolean {
  const value = text.trim()
  if (value.length < 8 || value.length > 500) return false
  return !(/\$|\bprice\b|\bsold\b|\binspection\b|\bstatistic\b|\btestimonial\b/i.test(value))
}
