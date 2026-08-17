import { useState } from 'react'
import { Link } from '../router'
import type { SupportCommentTag } from '../types'
import { DIRECTION_BY_ID } from '../data/directions'
import { pendingReferenceFeedback, recordReferenceFeedback, REFERENCE_META } from '../data/matchReference'
import { TAG_LABEL } from '../engine/tags'
import { lovedNodes, selectedNodes } from '../state/mapReducer'
import { useSession } from '../state/SessionContext'
import { downloadSession, downloadSummary } from '../engine/sessionFile'

/**
 * 6.4 — the support view.
 *
 * A separate route, a quieter surface, and never reachable from inside Eric's
 * map. He does not see a reviewer, a checkpoint, or a queue — because the point
 * of the product is that the path is his. The review happens beside him, not
 * over his shoulder.
 */

const REASONS: { tag: SupportCommentTag; label: string }[] = [
  { tag: 'missing', label: 'Something’s missing' },
  { tag: 'off', label: 'This one’s off' },
  { tag: 'other', label: 'Other' },
]

const LEVEL_TEXT: Record<number, string> = {
  1: 'We’ll look at everything together first — Eric’s field waits for your approval.',
  2: 'Eric explores, and you talk after — he saw his field right away.',
  3: 'Eric’s on his own with this one — he saw everything right away.',
}

export function SupportView() {
  const { map, session, sessionDispatch } = useSession()
  const [tag, setTag] = useState<SupportCommentTag | null>(null)
  const [note, setNote] = useState('')
  const [about, setAbout] = useState('')
  const [error, setError] = useState(false)
  const [feedbackCount, setFeedbackCount] = useState(pendingReferenceFeedback.length)
  const [saved, setSaved] = useState<string | null>(null)

  const picks = selectedNodes(map)
  const loved = lovedNodes(map)
  const lovedIds = new Set(loved.map((n) => n.id.replace('dir:', '')))
  const started = session.supportLevel !== null || picks.length > 0

  function submitComment() {
    if (!tag) {
      setError(true)
      return
    }
    sessionDispatch({ type: 'comment', tag, note, aboutNodeId: about || undefined })
    setTag(null)
    setNote('')
    setAbout('')
    setError(false)
  }

  return (
    <main className="min-h-full overflow-y-auto bg-cloud">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-10 px-6 py-12">
        <header className="border-b-2 border-mist pb-6">
          <p className="font-body text-helper font-bold uppercase tracking-wide text-ink">Support view</p>
          <h1 className="mt-1 font-body text-headline font-bold leading-tight text-ink">Eric’s session</h1>
          <p className="mt-3 max-w-measure font-body text-base text-ink">
            Eric never sees this screen. It is not linked from anywhere in his map.
          </p>
          <p className="mt-4">
            <Link to="/" className="btn-quiet inline-flex">
              Back to Eric’s map
            </Link>
          </p>
        </header>

        {!started ? (
          <section>
            <h2 className="font-body text-title font-bold text-ink">Nothing here yet</h2>
            <p className="mt-2 max-w-measure font-body text-base text-ink">
              This prototype keeps the session in memory only — no database, no storage. Open this
              view from the same browser tab as Eric’s session (the link at the bottom of the setup
              screen, or <span className="font-bold">Ctrl/Cmd + Shift + S</span> from anywhere in his
              flow) and everything he does will show up here.
            </p>
          </section>
        ) : (
          <>
            {/* ------------------------------------------------ the session record */}
            <section className="surface border-[3px] p-6">
              <h2 className="font-body text-title font-bold text-ink">Save this session</h2>
              <p className="mt-2 max-w-measure font-body text-base text-ink">
                Nothing is stored on this computer. Saving gives you two files: one Eric can open to
                carry on where he stopped, and a plain summary you can read, print, or paste into a
                service note.
              </p>
              <p className="mt-2 max-w-measure font-body text-helper text-ink">
                The summary records what the software held back from him as well as what it showed
                him. It is the only place that appears.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setSaved(`Saved ${downloadSession(map, session)} and ${downloadSummary(map, session)}.`)}
                >
                  Save the session and the summary
                </button>
              </div>
              {saved && (
                <p role="status" className="mt-3 font-body text-helper text-ink">
                  {saved}
                </p>
              )}
            </section>

            {/* ---------------------------------------------------- support level */}
            <section>
              <h2 className="font-body text-title font-bold text-ink">Support level</h2>
              <p className="mt-2 max-w-measure font-body text-base text-ink">
                {session.supportLevel ? LEVEL_TEXT[session.supportLevel] : 'Not set yet.'}
              </p>
              <p className="mt-1 font-body text-helper text-ink">
                Supporting today: {session.supportPersonName}
              </p>
            </section>

            {/* --------------------------------------------------- 6.5 the gate */}
            {session.supportLevel === 1 && (
              <section className="surface border-[3px] p-6">
                <h2 className="font-body text-title font-bold text-ink">Approval</h2>
                {session.approved ? (
                  <p className="mt-2 font-body text-base text-ink">
                    Approved at {new Date(session.approvedAt ?? Date.now()).toLocaleTimeString()}. Eric
                    can see his field now.
                  </p>
                ) : session.fieldReady ? (
                  <>
                    <p className="mt-2 max-w-measure font-body text-base text-ink">
                      Eric is on the waiting screen. He is looking back through his own picks. Read the
                      field below, then approve when you are ready to look at it together.
                    </p>
                    <button
                      type="button"
                      className="btn-primary mt-4"
                      onClick={() => sessionDispatch({ type: 'approve' })}
                    >
                      Approve — show Eric his field
                    </button>
                  </>
                ) : (
                  <p className="mt-2 font-body text-base text-ink">
                    Eric is still growing his map. There is nothing to review yet.
                  </p>
                )}
              </section>
            )}

            {/* ------------------------------------------------- the field shown */}
            <section>
              <h2 className="font-body text-title font-bold text-ink">The field Eric was shown</h2>
              {session.fieldShown.length === 0 ? (
                <p className="mt-2 font-body text-base text-ink">Not generated yet.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-2">
                  {session.fieldShown.map((id) => {
                    const direction = DIRECTION_BY_ID[id]
                    const isLoved = lovedIds.has(id)
                    return (
                      <li
                        key={id}
                        className="flex flex-wrap items-center gap-3 rounded-2xl border-2 border-mist p-4"
                      >
                        <span className="font-body text-base font-bold text-ink">{direction.label}</span>
                        {isLoved && (
                          <span className="rounded-full bg-bloom-deep px-3 py-1 font-body text-helper font-bold text-cloud">
                            Eric loved this
                          </span>
                        )}
                        <span className="w-full font-body text-helper text-ink">{direction.detail}</span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>

            {/* ------------------------------------------ 6.1 excitement + flags */}
            <section>
              <h2 className="font-body text-title font-bold text-ink">What Eric said he was excited about</h2>
              {session.excitement.length === 0 ? (
                <p className="mt-2 font-body text-base text-ink">Nothing yet.</p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {session.excitement.map((record) => (
                    <li key={record.id} className="rounded-2xl border-2 border-mist p-4">
                      <p className="font-body text-base font-bold text-ink">{record.directionLabel}</p>
                      <p className="mt-1 font-body text-base text-ink">“{record.statement}”</p>
                      {record.verdict === 'mismatch' && (
                        <p className="mt-2 rounded-xl border-2 border-ink p-3 font-body text-helper text-ink">
                          <span className="font-bold">Check this one.</span> What he said and what the
                          direction is point different ways. He was shown: “{record.reflection}”
                          {record.response === 'kept-it' && ' He kept it anyway — that is his call.'}
                          {record.response === 'kept-looking' && ' He chose to keep looking.'}
                          {record.response === 'asked-support' && ' He asked to talk to you about it.'}
                          {!record.response && ' He has not answered yet.'}
                        </p>
                      )}
                      {record.verdict === 'unclear' && (
                        <p className="mt-2 font-body text-helper text-ink">
                          No read either way — worth asking him about in person.
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* -------------------------------------------- 6.2 held-back log */}
            <section>
              <h2 className="font-body text-title font-bold text-ink">Held back from Eric’s field</h2>
              <p className="mt-2 max-w-measure font-body text-helper text-ink">{REFERENCE_META.caveat}</p>
              {session.heldBack.length === 0 ? (
                <p className="mt-3 font-body text-base text-ink">
                  Nothing was held back{session.fieldShown.length === 0 ? ' yet' : ''}.
                </p>
              ) : (
                <ul className="mt-3 flex flex-col gap-3">
                  {session.heldBack.map((record) => (
                    <li key={record.directionId} className="rounded-2xl border-2 border-mist p-4">
                      <p className="font-body text-base font-bold text-ink">{record.directionLabel}</p>
                      <p className="mt-1 font-body text-base text-ink">{record.reason}</p>
                      <p className="mt-1 font-body text-helper text-ink">
                        Against his pick: {record.againstInterest} — the &ldquo;
                        {TAG_LABEL[record.contradicts]}&rdquo; part of it.
                      </p>
                      <button
                        type="button"
                        className="btn-quiet mt-3"
                        onClick={() => {
                          recordReferenceFeedback({
                            directionId: record.directionId,
                            interestTags: [record.contradicts],
                            outcome: 'approved',
                            note: 'Support person says this should have been shown.',
                          })
                          setFeedbackCount(pendingReferenceFeedback.length)
                        }}
                      >
                        This should have been shown
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <p className="mt-3 font-body text-helper text-ink">
                {feedbackCount} correction{feedbackCount === 1 ? '' : 's'} queued for the reference set.
                Queued only — a curator reviews these before they can affect anyone else&rsquo;s field.
              </p>
            </section>

            {/* ------------------------------- 6.4 structured comment (tag required) */}
            <section className="surface border-[3px] p-6">
              <h2 className="font-body text-title font-bold text-ink">Comment on Eric’s interests</h2>
              <p className="mt-2 max-w-measure font-body text-helper text-ink">
                Pick a reason. The reason is what makes a gap countable later — a note on its own
                cannot be measured.
              </p>

              <fieldset className="mt-4 border-0 p-0">
                <legend className="font-body text-base font-bold text-ink">
                  Reason <span className="font-normal">(required)</span>
                </legend>
                <div className="mt-2 flex flex-col gap-2">
                  {REASONS.map((reason) => (
                    <label
                      key={reason.tag}
                      className="flex min-h-tap cursor-pointer items-center gap-3 rounded-2xl border-2 border-mist px-4 py-2 font-body text-base text-ink"
                    >
                      <input
                        type="radio"
                        name="comment-reason"
                        value={reason.tag}
                        checked={tag === reason.tag}
                        onChange={() => {
                          setTag(reason.tag)
                          setError(false)
                        }}
                        aria-invalid={error || undefined}
                        aria-describedby={error ? 'reason-error' : undefined}
                        className="h-6 w-6 accent-ink"
                      />
                      {reason.label}
                    </label>
                  ))}
                </div>
                {error && (
                  <p id="reason-error" className="mt-2 font-body text-helper font-bold text-ink">
                    Pick a reason before you send this.
                  </p>
                )}
              </fieldset>

              <label className="mt-5 block font-body text-base font-bold text-ink" htmlFor="comment-about">
                About which interest <span className="font-normal">(optional)</span>
              </label>
              <select
                id="comment-about"
                value={about}
                onChange={(event) => setAbout(event.target.value)}
                className="mt-2 min-h-tap w-full rounded-2xl border-2 border-mist bg-cloud px-3 font-body text-base text-ink"
              >
                <option value="">The whole set</option>
                {picks.map((pick) => (
                  <option key={pick.id} value={pick.id}>
                    {pick.label}
                  </option>
                ))}
              </select>

              <label className="mt-5 block font-body text-base font-bold text-ink" htmlFor="comment-note">
                Note <span className="font-normal">(optional)</span>
              </label>
              <textarea
                id="comment-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                rows={3}
                className="mt-2 w-full rounded-2xl border-2 border-mist bg-cloud p-3 font-body text-base text-ink"
              />

              <button type="button" className="btn-primary mt-5" onClick={submitComment}>
                Send comment
              </button>

              {session.comments.length > 0 && (
                <ul className="mt-6 flex flex-col gap-2 border-t-2 border-mist pt-4">
                  {session.comments.map((comment) => (
                    <li key={comment.id} className="font-body text-base text-ink">
                      <span className="font-bold">
                        {REASONS.find((r) => r.tag === comment.tag)?.label}
                      </span>
                      {comment.aboutNodeId && ` — ${map.nodes[comment.aboutNodeId]?.label ?? ''}`}
                      {comment.note && ` — “${comment.note}”`}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </main>
  )
}
