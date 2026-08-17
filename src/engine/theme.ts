import type { MapNode, TagId } from '../types'
import { THEME_NOUN } from './tags'

/** Ties break in this order, so the same set of loved cards always reads the same. */
const PRIORITY: TagId[] = [
  'movies',
  'people',
  'animals',
  'music',
  'food',
  'creative',
  'hands-on',
  'tech',
  'outdoors',
  'helping',
  'talking',
]

const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

export function countWord(n: number): string {
  return WORDS[n] ?? String(n)
}

/** The centre of State 4. Names the shape of what Eric built, out of his own picks. */
export function themeLabel(loved: MapNode[]): string {
  const counts = new Map<TagId, number>()
  for (const node of loved) {
    for (const tag of node.tags) {
      if (THEME_NOUN[tag]) counts.set(tag, (counts.get(tag) ?? 0) + 1)
    }
  }

  const ranked = [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || PRIORITY.indexOf(a[0]) - PRIORITY.indexOf(b[0]))
    .map(([tag]) => THEME_NOUN[tag] as string)

  if (ranked.length === 0) return 'A life you picked out yourself'
  if (ranked.length === 1) return `A life around ${ranked[0]}`
  return `A life around ${ranked[0]} and ${ranked[1]}`
}

/** Must not break when Eric loved exactly one thing. */
export function visionSentence(count: number): string {
  if (count <= 1) return 'You found one direction you love.'
  return `You found ${countWord(count)} directions you love. They fit together.`
}
