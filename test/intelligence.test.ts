import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { imagePrompt } from '../src/content/image-prompt.ts'
import { automationScope, draftStillPrompt, nextPair, parseSuggestion, suggestionPrompt } from '../src/intelligence/suggest.ts'

test('a suggestion asks for one short caption and one scene', () => {
  const prompt = suggestionPrompt('Shoalhaven life', 'Property tip')
  assert.ok(prompt.length < 700)
  assert.match(prompt, /Output only those two lines/)
  assert.equal(prompt.includes('beginPublish'), false)
})

test('pairs rotate through the saved topics and types', () => {
  const first = nextPair(0)
  const later = nextPair(1)
  assert.equal(first.topic, 'property and market education')
  assert.notEqual(later.topic, first.topic)
  assert.equal(nextPair(0).type, 'New listing')
})

test('a suggestion is kept only when the caption makes no claim', () => {
  const good = parseSuggestion('CAPTION: Clear the kitchen bench before photos.\nIMAGE: a tidy empty kitchen bench')
  assert.equal(good?.caption, 'Clear the kitchen bench before photos.')
  assert.equal(parseSuggestion('CAPTION: Guide price $900,000.\nIMAGE: a tidy empty kitchen bench'), null)
  const still = draftStillPrompt(
    { topic: 'people and trust', type: 'Team profile' },
    good?.caption ?? '',
    'a quiet empty desk at number 12',
    'soft morning light',
  )
  assert.match(still, /no person in the frame/)
  assert.equal(still.includes('12'), false)
  assert.match(imagePrompt('Shoalhaven life', 'A quiet note.', 'soft morning light'), /Shoalhaven life/)
})

test('the six-hour draft does not publish or spend on ads', () => {
  const script = readFileSync(new URL('../scripts/suggest-draft.py', import.meta.url), 'utf8')
  assert.match(script, /openai\/gpt-6-luna/)
  assert.match(script, /x-ai\/grok-imagine-image-2.0/)
  assert.match(script, /15 \*\/6 \* \* \*/)
  assert.equal(script.includes('beginPublish'), false)
  assert.equal(script.includes('META_PAGE_ACCESS_TOKEN'), false)
})

test('reviews and ads stay outside the automatic draft', () => {
  const scope = automationScope()
  assert.equal(scope.publishing, false)
  assert.equal(scope.reviews, 'manual-until-google-approves')
  assert.equal(scope.ads, 'not-connected')
  assert.equal(scope.posts, 'draft-for-approval')
  assert.equal(scope.enquiries, 'draft-for-approval')
  const server = readFileSync(new URL('../src/dashboard/serve.ts', import.meta.url), 'utf8')
  assert.match(server, /\/approvals\/work/)
  assert.match(server, /draftPrompt/)
  assert.match(server, /staffSend: true/)
  assert.equal(server.includes('COMMUNITY_REPLY_ENABLED'), false)
  assert.equal(server.includes('sendReviewReply'), false)
})
