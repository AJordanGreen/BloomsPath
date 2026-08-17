import type { MapState, SessionState } from '../types'
import { DIRECTION_BY_ID } from '../data/directions'
import { TAG_LABEL } from './tags'

/**
 * The session record — saved to a file, never to the device.
 *
 * The counselor's most practical finding was that nothing leaves the room: no
 * resume, no export, so an interrupted session is lost and a finished one cannot
 * reach an IEP or a service note. Both needed fixing. Storing on the device
 * would have fixed them and created a worse problem — these run on shared school
 * hardware, and ambient storage means the next student can open the app and find
 * the previous student's interests, their own words, and the flags where the
 * software thought they had misunderstood something.
 *
 * So: nothing persists on its own. An adult presses save, and gets a file.
 *
 * That single file does both jobs — the app reloads it to resume, and the
 * counselor keeps it as the record. And it makes the consent sentence short and
 * permanently true, which matters more than it sounds: that sentence is the only
 * place the product tells Eric what happens to his own words, and every previous
 * version of it went stale the moment scope moved.
 */

export const SESSION_FORMAT = 'blooms-path/session'
export const SESSION_VERSION = 1

export interface SessionFile {
  format: typeof SESSION_FORMAT
  version: number
  savedAt: string
  map: MapState
  session: SessionState
}

export function serialiseSession(map: MapState, session: SessionState): string {
  const file: SessionFile = {
    format: SESSION_FORMAT,
    version: SESSION_VERSION,
    savedAt: new Date().toISOString(),
    map,
    session,
  }
  return JSON.stringify(file, null, 2)
}

export type ParseResult =
  | { ok: true; map: MapState; session: SessionState; savedAt: string }
  | { ok: false; reason: string }

/**
 * Parsing is deliberately suspicious. A support person will pick a file from a
 * folder of other files, and the failure has to be a plain sentence rather than a
 * half-restored map — a session that loads *partly* is worse than one that does
 * not load at all, because nobody can see which half is missing.
 */
export function parseSessionFile(text: string): ParseResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return { ok: false, reason: 'That file is not a saved map.' }
  }

  const file = raw as Partial<SessionFile>
  if (file?.format !== SESSION_FORMAT) {
    return { ok: false, reason: 'That file is not a saved map.' }
  }
  if (typeof file.version !== 'number' || file.version > SESSION_VERSION) {
    return { ok: false, reason: 'That map was saved by a newer version of Blooms Path.' }
  }
  if (!file.map?.nodes || !Array.isArray(file.map.order) || !file.session) {
    return { ok: false, reason: 'That saved map is missing some of its parts.' }
  }

  return {
    ok: true,
    map: file.map as MapState,
    session: file.session as SessionState,
    savedAt: typeof file.savedAt === 'string' ? file.savedAt : '',
  }
}

function stamp(date = new Date()): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

/** Hands the browser a file. No picker on most browsers — one press, one download. */
export function downloadSession(map: MapState, session: SessionState): string {
  const name = `blooms-path-${stamp()}.json`
  triggerDownload(name, serialiseSession(map, session), 'application/json')
  return name
}

export function downloadSummary(map: MapState, session: SessionState): string {
  const name = `blooms-path-summary-${stamp()}.txt`
  triggerDownload(name, summariseSession(map, session), 'text/plain')
  return name
}

function triggerDownload(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Revoke on the next turn: Safari needs the URL to survive the click.
  window.setTimeout(() => URL.revokeObjectURL(url), 0)
}

/**
 * The counselor's half of the file: something that can be read, printed, and
 * pasted into a service note without opening a JSON file.
 *
 * It records what the product held back as prominently as what it showed, because
 * the held-back list is the part the counselor said would make them trust a
 * vendor — and it is the part only this document will ever tell them.
 */
export function summariseSession(map: MapState, session: SessionState): string {
  const nodes = map.order.map((id) => map.nodes[id])
  const picks = nodes.filter((n) => n.selected && (n.kind === 'interest' || n.kind === 'sub'))
  const loved = nodes.filter((n) => n.kind === 'direction' && n.loved)
  const lines: string[] = []

  lines.push('BLOOMS PATH — session record')
  lines.push(new Date().toLocaleString())
  lines.push('')
  lines.push('This is a record of one exploration session. It is not a plan, and')
  lines.push('nothing in it has been checked for whether it exists near this student.')
  lines.push('')

  lines.push('WHAT HE PICKED')
  if (picks.length === 0) lines.push('  (nothing yet)')
  for (const pick of picks) lines.push(`  - ${pick.label}`)
  lines.push('')

  lines.push('THE IDEAS HE WAS SHOWN')
  if (session.fieldShown.length === 0) lines.push('  (the field was not generated)')
  for (const id of session.fieldShown) {
    const direction = DIRECTION_BY_ID[id]
    if (!direction) continue
    const isLoved = loved.some((n) => n.id === `dir:${id}`)
    lines.push(`  ${isLoved ? '[loved]' : '[     ]'} ${direction.label} — ${direction.detail}`)
  }
  lines.push('')

  lines.push('WHAT HE SAID HE WAS EXCITED ABOUT')
  if (session.excitement.length === 0) lines.push('  (nothing recorded)')
  for (const record of session.excitement) {
    lines.push(`  ${record.directionLabel}: "${record.statement}"`)
    if (record.verdict === 'mismatch') {
      lines.push(`     ^ worth asking about. He was shown: "${record.reflection ?? ''}"`)
      if (record.response === 'kept-it') lines.push('       He kept it anyway — that is his call.')
      if (record.response === 'kept-looking') lines.push('       He chose to keep looking.')
      if (record.response === 'asked-support') lines.push('       He asked to talk to you about it.')
    }
  }
  lines.push('')

  lines.push('HELD BACK FROM HIM BY THE SOFTWARE')
  lines.push('  These were generated and then withheld. He never saw them.')
  if (session.heldBack.length === 0) lines.push('  (nothing was held back)')
  for (const record of session.heldBack) {
    lines.push(`  - ${record.directionLabel}`)
    lines.push(`      ${record.reason}`)
    lines.push(`      against his pick: ${record.againstInterest} (${TAG_LABEL[record.contradicts]})`)
  }
  lines.push('')

  if (session.comments.length > 0) {
    lines.push('SUPPORT PERSON COMMENTS')
    for (const comment of session.comments) {
      lines.push(`  - ${comment.tag}${comment.note ? `: ${comment.note}` : ''}`)
    }
    lines.push('')
  }

  lines.push(`Support level: ${session.supportLevel ?? 'not set'}`)
  lines.push(`Supporting: ${session.supportPersonName}`)
  return lines.join('\n')
}
