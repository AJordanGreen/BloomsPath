import type { TagId } from '../types'

/**
 * The contradiction axes. This is the spine of both safety mechanisms:
 * the validator (6.2) holds a direction back when it carries the opposite of
 * something Eric said about himself, and the comprehension check (6.1) reflects
 * when his stated excitement carries the opposite of what the direction is.
 *
 * Deliberately short. A long list of clever oppositions would be a long list of
 * confident guesses, and this product is not allowed to be confidently wrong.
 */
const AXES: [TagId, TagId][] = [
  ['indoors', 'outdoors'],
  ['calm', 'loud'],
  ['calm', 'busy'],
  ['alone', 'people'],
  ['alone', 'talking'],
  ['alone', 'team'],
  ['still', 'active'],
  ['routine', 'variety'],
]

const OPPOSITES: Record<string, TagId[]> = {}
for (const [a, b] of AXES) {
  ;(OPPOSITES[a] ??= []).push(b)
  ;(OPPOSITES[b] ??= []).push(a)
}

export function oppositesOf(tag: TagId): TagId[] {
  return OPPOSITES[tag] ?? []
}

/** Does `tags` carry the opposite of `tag`, without also carrying `tag` itself? */
export function contradicts(tags: TagId[], tag: TagId): TagId | null {
  if (tags.includes(tag)) return null
  for (const opp of oppositesOf(tag)) {
    if (tags.includes(opp)) return opp
  }
  return null
}

/** Plain-language name for a tag, for sentences said to Eric. No jargon. */
export const TAG_LABEL: Record<TagId, string> = {
  movies: 'movies',
  people: 'people',
  talking: 'talking',
  helping: 'helping people',
  animals: 'animals',
  music: 'music',
  food: 'food',
  tech: 'computers and gear',
  creative: 'making things',
  'hands-on': 'working with your hands',
  team: 'a team',
  alone: 'time on your own',
  indoors: 'being inside',
  outdoors: 'outdoors',
  calm: 'quiet',
  busy: 'busy days',
  loud: 'loud places',
  active: 'moving around',
  still: 'sitting still',
  routine: 'the same thing each day',
  variety: 'something different each day',
}

/** The nouns used to name the shape of a life in State 4. */
export const THEME_NOUN: Partial<Record<TagId, string>> = {
  movies: 'movies',
  people: 'people',
  animals: 'animals',
  music: 'music',
  food: 'food',
  tech: 'games and gear',
  creative: 'making things',
  'hands-on': 'working with your hands',
  outdoors: 'being outside',
  talking: 'talking',
  helping: 'helping people',
}
