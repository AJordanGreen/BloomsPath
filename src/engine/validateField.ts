import type { HeldBackRecord, TagId } from '../types'
import { DIRECTIONS, type Direction } from '../data/directions'
import { MATCH_REFERENCE } from '../data/matchReference'
import { contradicts, oppositesOf, TAG_LABEL } from './tags'

/**
 * 6.2 — the validator.
 *
 * Runs before the field renders. A direction that contradicts something Eric
 * said about himself is held back — not shown greyed out, not shown struck
 * through, not shown at all. Showing a rejected option to someone who cannot
 * evaluate it is the same as offering it.
 *
 * Every hold-back is logged with its reason and surfaced to the support person,
 * who can see exactly what the product decided on Eric's behalf.
 */

export interface SelectedInterest {
  nodeId: string
  label: string
  tags: TagId[]
}

export interface FieldResult {
  shown: Direction[]
  heldBack: HeldBackRecord[]
}

const FIELD_MIN = 6
const FIELD_MAX = 8

/** Tag → how many of Eric's picks carry it. Depth counts: he chose sub-options on purpose. */
export function weighInterests(selected: SelectedInterest[]): Map<TagId, number> {
  const weights = new Map<TagId, number>()
  for (const pick of selected) {
    for (const tag of pick.tags) {
      weights.set(tag, (weights.get(tag) ?? 0) + 1)
    }
  }
  return weights
}

function score(direction: Direction, weights: Map<TagId, number>): number {
  let total = 0
  for (const tag of direction.tags) total += weights.get(tag) ?? 0
  return total
}

/**
 * A tag only constrains the field when Eric has not also said the opposite.
 *
 * He picked "taking tickets" (the same thing every day) *and* "new faces every
 * day". Both are true about him. Treating either one as a hard constraint would
 * quietly delete half the field — and the half it deletes is invisible to the
 * only person it belongs to. Where his picks disagree with each other, the
 * validator has no signal, and having no signal means holding nothing back.
 */
export function constraintTags(weights: Map<TagId, number>): TagId[] {
  return [...weights.keys()].filter((tag) => !oppositesOf(tag).some((opposite) => weights.has(opposite)))
}

export function validateField(
  selected: SelectedInterest[],
  now = Date.now(),
  /**
   * Ideas he has already said no to. Excluded from a rebuild — offering back
   * something he turned down is the product not listening, and "no" only means
   * anything if it changes what happens next.
   */
  exclude: string[] = [],
): FieldResult {
  const weights = weighInterests(selected)
  const statedTags = constraintTags(weights)

  const heldBack: HeldBackRecord[] = []
  const survivors: Direction[] = []

  for (const direction of DIRECTIONS) {
    if (exclude.includes(direction.id)) continue
    let held: HeldBackRecord | null = null

    // 1. The vetted reference set gets the first and strongest word.
    for (const pair of MATCH_REFERENCE) {
      if (pair.directionId !== direction.id || pair.verdict !== 'contradicts') continue
      if (!statedTags.includes(pair.interestTag)) continue
      const source = selected.find((s) => s.tags.includes(pair.interestTag))
      held = {
        directionId: direction.id,
        directionLabel: direction.label,
        reason: pair.note,
        contradicts: pair.interestTag,
        againstInterest: source?.label ?? TAG_LABEL[pair.interestTag],
        at: now,
      }
      break
    }

    // 2. Then the general contradiction axes, for pairs nobody has vetted yet.
    if (!held) {
      for (const tag of statedTags) {
        const clash = contradicts(direction.tags, tag)
        if (!clash) continue
        const source = selected.find((s) => s.tags.includes(tag))
        held = {
          directionId: direction.id,
          directionLabel: direction.label,
          reason: `Eric picked ${TAG_LABEL[tag]}. This direction is ${TAG_LABEL[clash]} instead. Held back — not vetted, matched on the contradiction rule.`,
          contradicts: tag,
          againstInterest: source?.label ?? TAG_LABEL[tag],
          at: now,
        }
        break
      }
    }

    if (held) heldBack.push(held)
    else survivors.push(direction)
  }

  const ranked = survivors
    .map((d) => ({ d, s: score(d, weights) }))
    .filter((entry) => entry.s > 0)
    .sort((a, b) => b.s - a.s || a.d.label.localeCompare(b.d.label))
    .map((entry) => entry.d)

  let shown = ranked.slice(0, FIELD_MAX)

  // A field with too little in it is its own kind of failure — a person who
  // chose broadly should not be handed three options. Backfill from whatever
  // scored zero but was never held back, so nothing contradictory can slip in.
  if (shown.length < FIELD_MIN) {
    const filler = survivors.filter((d) => !shown.includes(d))
    shown = shown.concat(filler.slice(0, FIELD_MIN - shown.length))
  }

  return { shown, heldBack }
}
