import { useReducedMotion } from 'framer-motion'

/**
 * True when movement should be taken out of the interface.
 *
 * Normally this is the operating system's own `prefers-reduced-motion` setting.
 * `?reduce=1` forces it on as well, so the reduced-motion build can be shown to
 * someone — or checked in a review — without asking them to change a system
 * preference on their own machine first.
 */
export function useQuietMotion(): boolean {
  const systemPreference = !!useReducedMotion()
  const forced =
    typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('reduce') === '1'
  return systemPreference || forced
}
