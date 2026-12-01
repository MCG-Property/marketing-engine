import { CONTENT_PILLARS } from '../config/project-config.ts'
import { imagePrompt } from '../content/image-prompt.ts'
import { postTypes } from '../content/post-types.ts'
import { acceptableCaption } from '../content/topic-draft.ts'

export type DraftPair = { topic: string; type: string }

export function nextPair(tick: number): DraftPair {
  const step = Math.abs(Math.trunc(tick))
  const topic = CONTENT_PILLARS[step % CONTENT_PILLARS.length] ?? CONTENT_PILLARS[0]
  const type = postTypes[step % postTypes.length]?.label ?? 'Property tip'
  return { topic, type }
}

export function suggestionPrompt(topic: string, type: string): string {
  return [
    'Write two lines for one MCG Property social draft.',
    `Topic: ${topic}`,
    `Type: ${type}`,
    'CAPTION: one sentence, under 25 words. No price, sale, inspection, review, or statistic.',
    'IMAGE: one ordinary scene, under 20 words. No text, people, or address.',
    'Output only those two lines.',
  ].join('\n')
}

export function parseSuggestion(raw: string): { caption: string; scene: string } | null {
  const caption = /^CAPTION:\s*(.+)$/im.exec(raw)?.[1]?.trim() ?? ''
  const scene = /^IMAGE:\s*(.+)$/im.exec(raw)?.[1]?.trim().slice(0, 180) ?? ''
  if (!acceptableCaption(caption) || scene.length < 8) return null
  return { caption, scene }
}

export function draftStillPrompt(pair: DraftPair, caption: string, scene: string, light: string): string {
  return imagePrompt(pair.topic, caption, light, pair.type, scene)
}

export function automationScope(): {
  posts: 'draft-for-approval'
  enquiries: 'draft-for-approval'
  reviews: 'manual-until-google-approves'
  ads: 'not-connected'
  publishing: false
} {
  return {
    posts: 'draft-for-approval',
    enquiries: 'draft-for-approval',
    reviews: 'manual-until-google-approves',
    ads: 'not-connected',
    publishing: false,
  }
}
