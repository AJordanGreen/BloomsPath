import { useEffect, useState } from 'react'

/**
 * The reduced-motion version of the bloom.
 *
 * The brief asks for the stagger to survive as a *sequence* when motion is off:
 * things still arrive in order, they just don't move to get there. So this is a
 * plain timer flipping plain state — not an animation with its duration set to
 * zero. That difference matters: an animation still needs the frame loop, and a
 * frame loop that is throttled (a backgrounded tab, a busy device, an older
 * phone) would leave the map invisible. A timer and a boolean always land.
 */
export function useAppearAfter(delayMs: number, enabled: boolean): boolean {
  const [appeared, setAppeared] = useState(!enabled || delayMs <= 0)

  useEffect(() => {
    if (!enabled || delayMs <= 0) {
      setAppeared(true)
      return
    }
    const id = window.setTimeout(() => setAppeared(true), delayMs)
    return () => window.clearTimeout(id)
  }, [delayMs, enabled])

  return appeared
}
