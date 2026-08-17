import type { ComprehensionResult, TagId } from '../types'
import type { Direction } from '../data/directions'
import { contradicts, oppositesOf, TAG_LABEL } from './tags'

/**
 * 6.1 — the comprehension check.
 *
 * Eric cannot reliably tell when this product is wrong about him. So when he
 * loves something, we ask him what he is excited about, and we compare his own
 * words against what the direction actually is.
 *
 * The heart is never removed and never blocked by anything in this file.
 * All this can do is produce a sentence to say back to him.
 */

/** Words → tags. Small, blunt, and honest about it. Order matters: first hit wins per phrase. */
const LEXICON: [RegExp, TagId][] = [
  [/\b(hike|hiking|outside|outdoors|out ?doors|fresh air|nature|trail|park|sun|walk outside)\b/i, 'outdoors'],
  [/\b(inside|indoors|in ?doors)\b/i, 'indoors'],
  [/\b(quiet|calm|peaceful|slow|my own pace|own pace)\b/i, 'calm'],
  [/\b(loud|noisy|noise)\b/i, 'loud'],
  [/\b(busy|fast|lots going on|a lot going on)\b/i, 'busy'],
  [/\b(by myself|on my own|alone|no one else|nobody|myself)\b/i, 'alone'],
  [/\b(people|friends|customers|crowd|group|everyone|talk to people|meeting)\b/i, 'people'],
  [/\b(talk|talking|telling|tell people|say|speaking|voice|podcast|host)\b/i, 'talking'],
  [/\b(team|crew|together|with others|coworkers)\b/i, 'team'],
  [/\b(help|helping|helps|take care|taking care|care for)\b/i, 'helping'],
  [/\b(animal|animals|dog|dogs|cat|cats|puppy|horse)\b/i, 'animals'],
  [/\b(movie|movies|film|films|cinema|theater|theatre)\b/i, 'movies'],
  [/\b(music|song|songs|band|singing)\b/i, 'music'],
  [/\b(food|cook|cooking|popcorn|snack|snacks|bake|baking|drinks|coffee)\b/i, 'food'],
  [/\b(camera|cameras|computer|computers|gear|game|games|tech|sound)\b/i, 'tech'],
  [/\b(moving|move around|walking|on my feet|active|running)\b/i, 'active'],
  [/\b(sitting|sit down|still|desk all day)\b/i, 'still'],
  [/\b(hands|making|build|building|draw|drawing|paint|fix)\b/i, 'hands-on'],
  [/\b(same|every day the same|know what happens|routine)\b/i, 'routine'],
  [/\b(different|new every day|changes|variety|something new)\b/i, 'variety'],
]

/**
 * Words that flip what the words after them mean.
 *
 * Without this the matcher read "I don't want to be outside" exactly as it read
 * "I want to be outside a lot" — it saw `outside` and stopped looking. The
 * product then told Eric his indoor choice was too indoor for him. A safety net
 * that returns a confidently reversed answer is worse than no safety net, and
 * this one is aimed at a person the whole product assumes cannot catch it.
 */
const NEGATORS =
  /(^|\s)(no|not|never|hate|hates|hated|dislike|dislikes|without|avoid|avoids|nothing)(\s|$)|n't(\s|$)|\b(dont|doesnt|didnt|cant|cannot|wont|wouldnt|isnt|aint)\b/i

/** Straighten curly apostrophes so "don’t" and "don't" behave identically. */
function normalise(statement: string): string {
  return statement.replace(/[‘’ʼ]/g, "'").toLowerCase()
}

/** Is the match at `index` inside the reach of a negator just before it? */
function negatedAt(text: string, index: number): boolean {
  const preceding = text.slice(0, index).split(/\s+/).filter(Boolean).slice(-4).join(' ')
  return NEGATORS.test(preceding)
}

/**
 * Pull every tag a sentence points at. Used identically for chips and free text.
 *
 * A tag is only collected when nothing negates it. When Eric names both sides of
 * one axis — "I like people but I want quiet time too" — neither side is
 * collected: his own words disagree, so there is no signal, and no signal means
 * we say nothing. This is the same rule the validator already applies to his
 * picks (DECISIONS §7); it was never ported here, which is how the negation bug
 * survived alongside a solved version of itself.
 */
export function tagsFromStatement(statement: string): TagId[] {
  const text = normalise(statement)
  const found: TagId[] = []

  for (const [pattern, tag] of LEXICON) {
    const match = new RegExp(pattern.source, pattern.flags.replace('g', '')).exec(text)
    if (!match) continue
    if (negatedAt(text, match.index)) continue
    if (!found.includes(tag)) found.push(tag)
  }

  return found.filter((tag) => !oppositesOf(tag).some((opposite) => found.includes(opposite)))
}

/**
 * Compare what Eric said against what the direction actually is.
 *
 * mismatch — he named something the direction is the opposite of.
 * aligned  — he named something the direction actually has.
 * unclear  — we could not tell. We say nothing. Silence beats a confident guess.
 */
export function checkComprehension(statement: string, direction: Direction): ComprehensionResult {
  const stated = tagsFromStatement(statement)
  if (stated.length === 0) return { verdict: 'unclear' }

  for (const tag of stated) {
    const clash = contradicts(direction.tags, tag)
    if (clash) {
      return {
        verdict: 'mismatch',
        statedTag: tag,
        reflection: `That one's mostly ${direction.reflectionPhrase}. Want to keep looking for something with more ${TAG_LABEL[tag]} in it?`,
      }
    }
  }

  const overlap = stated.some((t) => direction.tags.includes(t))
  return { verdict: overlap ? 'aligned' : 'unclear' }
}
