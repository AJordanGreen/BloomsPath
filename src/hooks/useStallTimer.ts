import { useEffect, useRef, useState } from 'react'
import { STALL_FIRST_MS, STALL_SECOND_MS } from '../config'
import { useSession } from '../state/SessionContext'

/**
 * 6.3 — stall detection.
 *
 * Asks once at 45s. If Eric says he's fine, it waits 90s and asks once more,
 * then stops asking for good. It never blocks, never traps focus, and never
 * says anything that sounds like being watched.
 *
 * Nothing here is ever rendered as a countdown. Eric sees no timer, ever.
 */
export function useStallTimer(active: boolean) {
  const { lastInteractionAt, interactionTick } = useSession()
  const [showing, setShowing] = useState(false)
  const asksLeft = useRef(2)
  const windowMs = useRef(STALL_FIRST_MS)

  useEffect(() => {
    if (!active || showing || asksLeft.current === 0) return
    const tick = window.setInterval(() => {
      if (Date.now() - lastInteractionAt.current >= windowMs.current) setShowing(true)
    }, 1000)
    return () => window.clearInterval(tick)
  }, [active, showing, interactionTick, lastInteractionAt])

  // Leaving a state where the prompt does not belong takes it away with us.
  useEffect(() => {
    if (!active) setShowing(false)
  }, [active])

  /**
   * Every dismissal spends one of the two asks, however it was dismissed.
   * Saying "I'm fine" also widens the window to 90s, per the brief. Offering
   * help twice is help; offering it a third time is nagging, and nagging a
   * person who is thinking is its own way of telling them they are too slow.
   */
  const dismiss = (reason: 'fine' | 'acted') => {
    setShowing(false)
    lastInteractionAt.current = Date.now()
    asksLeft.current -= 1
    if (reason === 'fine') windowMs.current = STALL_SECOND_MS
  }

  return { showing, dismiss }
}
