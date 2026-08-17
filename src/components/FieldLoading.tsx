import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { FIELD_BUILD_MS } from '../config'

/**
 * State 3's filled wait.
 *
 * In the real product this covers up to 120 seconds of model time. A spinner for
 * two minutes is an abandonment. So the wait is narrated: it says what is
 * happening, and it tells Eric what he is about to be handed — and, crucially,
 * what it is not.
 *
 * The duration comes from one config value. Change FIELD_BUILD_MS and this
 * whole sequence restretches to fit it.
 */

const LINES = [
  'Eric, I’m putting this together...',
  'I’m looking at everything you picked.',
  'These are ideas to look at. Not answers.',
]

export function FieldLoading({ reduced }: { reduced: boolean }) {
  const [index, setIndex] = useState(0)
  const step = FIELD_BUILD_MS / LINES.length

  useEffect(() => {
    const id = window.setInterval(() => {
      setIndex((current) => Math.min(current + 1, LINES.length - 1))
    }, step)
    return () => window.clearInterval(id)
  }, [step])

  return (
    <section aria-label="Putting your ideas together" className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-10 bg-sky px-6">
      <div className="relative flex h-40 w-40 items-center justify-center" aria-hidden="true">
        {!reduced && (
          <>
            <span className="absolute h-24 w-24 animate-ring-out rounded-full border-[5px] border-leaf" />
            <span
              className="absolute h-24 w-24 animate-ring-out rounded-full border-[5px] border-leaf"
              style={{ animationDelay: '0.55s' }}
            />
          </>
        )}
        <motion.span
          className="h-24 w-24 rounded-full border-[5px] border-ink bg-cloud"
          animate={reduced ? {} : { scale: [1, 1.06, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        />
      </div>

      <p
        aria-live="polite"
        className="max-w-measure text-center font-display text-headline font-bold text-ink"
      >
        {LINES[index]}
      </p>
    </section>
  )
}
