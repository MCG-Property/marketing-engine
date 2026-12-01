const scenes: Record<string, string> = {
  'property and market education': 'a tidy kitchen bench and open curtains in an ordinary home, with no address and no sign',
  'listings and property stories': 'an empty lounge prepared for a photograph, with no house number and no identifiable facade',
  'Shoalhaven life': 'a quiet suburban front garden in ordinary Australian light, with no landmark and no readable sign',
  'people and trust': 'an empty office desk with a notebook and a phone, with no person in the frame',
  'community campaigns': 'a simple noticeboard with blank paper, with no readable writing and no event name',
  'home, design and culture': 'a simple living room with one chair and daylight, with no brand names',
}

const typeScenes: Record<string, string> = {
  'New listing': 'an empty room ready to be photographed, with no address and no sign',
  'Open home': 'a front path and an open door, with no house number and no clock',
  'Auction': 'an empty living room, with no sign, no price and no crowd',
  'Sold': 'a quiet empty room, with no sold sign, no price and no address',
  'Property feature': 'one ordinary home detail such as a window or a bench, with no claim it belongs to a listing',
  'Market update': 'a simple desk with a blank notebook, with no chart and no numbers',
  'Property tip': 'a tidy kitchen bench and open curtains, with no address',
  'Local spotlight': 'a quiet suburban garden, with no landmark and no readable sign',
  'Team profile': 'an empty office desk, with no person in the frame',
  'Community event': 'a noticeboard with blank paper, with no event name and no date',
}

export function imagePrompt(topic: string, caption: string, light: string, type = 'Property tip', scene = ''): string {
  const topicScene = scenes[topic] ?? 'an ordinary Australian home interior with no identifiable address'
  const typeScene = typeScenes[type] ?? typeScenes['Property tip']
  const requested = scene.replace(/[0-9$]/g, '').trim().slice(0, 180)
  return [
    'Create a square 1:1 black-and-white background still for an MCG Property tile.',
    `Content idea the image should support: ${topic}. Type: ${type}. ${caption}`,
    `Topic scene: ${topicScene}.`,
    `Type scene: ${typeScene}.`,
    requested ? `Requested scene: ${requested}.` : '',
    `Light: ${light}.`,
    'Leave clear space for a headline to be added later. Do not draw any words.',
    'Mood: professional, understated, ordinary Australian home life.',
    'Keep the composition simple and readable at phone size.',
    'Exclude all text, logos, watermarks, recognisable people, street numbers and identifiable properties.',
    'Make no representation of a real listing, a sale, an inspection, or a real person.',
  ].filter(Boolean).join('\n')
}

export const imageLights = ['soft morning light', 'bright midday light', 'overcast daylight', 'late afternoon light'] as const
