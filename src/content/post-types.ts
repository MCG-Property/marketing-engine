export const postTypes = [
  { id: 'NEW LISTING', label: 'New listing' },
  { id: 'OPEN HOME', label: 'Open home' },
  { id: 'AUCTION', label: 'Auction' },
  { id: 'SOLD', label: 'Sold' },
  { id: 'PROPERTY FEATURE', label: 'Property feature' },
  { id: 'MARKET UPDATE', label: 'Market update' },
  { id: 'PROPERTY TIP', label: 'Property tip' },
  { id: 'LOCAL SPOTLIGHT', label: 'Local spotlight' },
  { id: 'TEAM PROFILE', label: 'Team profile' },
  { id: 'COMMUNITY EVENT', label: 'Community event' },
] as const

export type PostType = (typeof postTypes)[number]

export function postType(id: string): PostType | null {
  return postTypes.find((type) => type.id === id) ?? null
}
