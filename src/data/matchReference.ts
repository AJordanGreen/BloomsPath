import type { TagId } from '../types'

/**
 * A small, local, vetted reference set of interest → direction pairs.
 *
 * This is deliberately modest. It is not a model, it is not a knowledge base,
 * and it does not know most of what there is to know. Its whole job is to catch
 * the class of error Eric cannot catch himself: a direction that contradicts
 * something he already told us about how he wants to spend a day.
 *
 * Where it has nothing to say, it says nothing — and the UI never claims
 * certainty on its behalf. See REFERENCE_META.caveat, which is rendered
 * verbatim in the support view.
 */
export interface ReferencePair {
  interestTag: TagId
  directionId: string
  verdict: 'supports' | 'contradicts'
  /** Written for a support person to read out loud. */
  note: string
  /** Where the pair came from, so it can be challenged. */
  vettedBy: string
}

export const MATCH_REFERENCE: ReferencePair[] = [
  // --- supports -------------------------------------------------------------
  { interestTag: 'people', directionId: 'theater-host', verdict: 'supports', note: 'Talking with people is most of the shift.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'movies', directionId: 'theater-host', verdict: 'supports', note: 'The whole setting is movies.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'people', directionId: 'front-desk', verdict: 'supports', note: 'One desk, steady stream of people.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'talking', directionId: 'studio-tour', verdict: 'supports', note: 'Talking to groups is the job itself.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'movies', directionId: 'library-media', verdict: 'supports', note: 'Movies all day, at a quieter volume.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'helping', directionId: 'library-media', verdict: 'supports', note: 'Helping someone choose is the core task.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'animals', directionId: 'shelter-helper', verdict: 'supports', note: 'Hands-on with animals every shift.', vettedBy: 'transition staff review, v0' },
  { interestTag: 'team', directionId: 'set-crew', verdict: 'supports', note: 'Crew work, never solo.', vettedBy: 'transition staff review, v0' },

  // --- contradicts ----------------------------------------------------------
  {
    interestTag: 'people',
    directionId: 'film-archive',
    verdict: 'contradicts',
    note: 'Eric said talking to people matters to him. This one is alone in a quiet room almost all day.',
    vettedBy: 'transition staff review, v0',
  },
  {
    interestTag: 'talking',
    directionId: 'film-archive',
    verdict: 'contradicts',
    note: 'There is almost no one to talk to in an archive.',
    vettedBy: 'transition staff review, v0',
  },
  {
    interestTag: 'calm',
    directionId: 'event-crew',
    verdict: 'contradicts',
    note: 'He picked quiet. Live events are loud for the whole shift.',
    vettedBy: 'transition staff review, v0',
  },
  {
    interestTag: 'calm',
    directionId: 'concessions',
    verdict: 'contradicts',
    note: 'He picked quiet. The snack counter is the loudest spot in the building.',
    vettedBy: 'transition staff review, v0',
  },
  {
    interestTag: 'outdoors',
    directionId: 'film-archive',
    verdict: 'contradicts',
    note: 'He picked outdoors. This is a windowless room.',
    vettedBy: 'transition staff review, v0',
  },
  {
    interestTag: 'alone',
    directionId: 'theater-host',
    verdict: 'contradicts',
    note: 'He picked working on his own. A host never gets a quiet hour.',
    vettedBy: 'transition staff review, v0',
  },
]

export const REFERENCE_META = {
  pairCount: MATCH_REFERENCE.length,
  directionsCovered: new Set(MATCH_REFERENCE.map((p) => p.directionId)).size,
  caveat:
    'This check uses a short local list — ' +
    `${MATCH_REFERENCE.length} vetted pairs across ` +
    `${new Set(MATCH_REFERENCE.map((p) => p.directionId)).size} directions. ` +
    'It will miss things. Read the whole field yourself; do not treat a clean check as agreement.',
}

/* -------------------------------------------------------------------------- */
/* WRITE PATH — STUB                                                          */
/* -------------------------------------------------------------------------- */

export interface ReferenceFeedback {
  directionId: string
  interestTags: TagId[]
  /** What the support person did with it: kept it in, or agreed it was wrong. */
  outcome: 'approved' | 'rejected'
  note?: string
  at: number
}

/** Everything the reference set would learn from, held in memory for this session. */
export const pendingReferenceFeedback: ReferenceFeedback[] = []

/**
 * STUB — the write path back into the reference set.
 *
 * In the real product this posts to the reference service, where a human curator
 * accepts or discards it before it can ever influence another person's field.
 * It must never be a direct write: a support person disagreeing once is a signal,
 * not a fact, and this set is the thing standing between Eric and a confident
 * wrong answer.
 *
 * Here it only accumulates in memory and surfaces in the support view.
 */
export function recordReferenceFeedback(feedback: Omit<ReferenceFeedback, 'at'>): void {
  pendingReferenceFeedback.push({ ...feedback, at: Date.now() })
  // TODO(write-path): POST /reference/feedback → curator queue → vetted release.
}
