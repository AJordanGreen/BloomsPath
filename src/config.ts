/**
 * Every duration in the product, in one place.
 *
 * Demo overrides: append a query string to any URL, e.g. `?stall=6&field=1500`.
 * These are config, not UI — Eric never sees a timer, a countdown or a clock.
 */

function num(key: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback
  const raw = new URLSearchParams(window.location.search).get(key)
  const parsed = raw === null ? NaN : Number(raw)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback
}

/** Sub-option generation in State 2. Brief's ceiling is 3s; we sit well inside it. */
export const GEN_LATENCY_MIN_MS = 900
export const GEN_LATENCY_MAX_MS = 1400
export const GEN_LATENCY_CEILING_MS = 3000

/**
 * State 3's filled wait. In the real product this is up to 120s of model time,
 * which is exactly why it is a narrated sequence and not a spinner.
 * Simulated here so the demo isn't tedious. One value — change it and the whole
 * waiting experience restretches to fit.
 */
export const FIELD_BUILD_MS = num('field', 3500)
export const FIELD_BUILD_REAL_BUDGET_MS = 120_000

/** 6.5: the gated waiting screen must be on Eric's screen inside this budget. */
export const WAITING_SCREEN_BUDGET_MS = 3000

/**
 * How long a second press on the same node is treated as the same press.
 *
 * Touchscreen studies of this population show near-total success on a single
 * tap but frequent 3–4x repeat tapping when feedback is unclear — and a node
 * that is generating gives no feedback for 900–1400ms, which is exactly the
 * window that invites the burst. Without a guard the repeats fell through to the
 * toggle and silently un-picked what he had just picked, so the field was built
 * from a selection he never made. (Touchscreen studies of people with Down
 * syndrome: near-total success on single taps, frequent repeat-tapping when
 * feedback is unclear.)
 */
export const TAP_GUARD_MS = 600

/** 6.3: stall detection. First ask at 45s; if he says he's fine, one more at 90s, then never. */
export const STALL_FIRST_MS = num('stall', 45) * 1000
export const STALL_SECOND_MS = num('stall2', 90) * 1000

/** The bloom. Edge draws, then children spring in, staggered. */
export const BLOOM_EDGE_MS = 200
export const BLOOM_STAGGER_MS = 60

/** Springs, not eases. */
export const SPRING = { type: 'spring', stiffness: 260, damping: 22 } as const
export const SPRING_SOFT = { type: 'spring', stiffness: 180, damping: 26 } as const
