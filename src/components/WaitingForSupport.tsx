import { useState } from 'react'
import { motion } from 'framer-motion'
import type { MapNode } from '../types'
import { SPRING } from '../config'
import { CheckMark } from './icons'

/**
 * 6.5 — what Eric sees when the support level is "we'll look at everything
 * together first" and his support person has not looked yet.
 *
 * This screen is static, so it is on his screen immediately — the three second
 * budget is for this screen, not for the human behind it.
 *
 * There is no reviewer UI here. No approve button, no checkpoint, no queue
 * position, no "pending". Just his own picks, to look through while he waits.
 */

interface Props {
  supportPersonName: string
  picks: { node: MapNode; trail: string[] }[]
  reduced: boolean
}

export function WaitingForSupport({ supportPersonName, picks, reduced }: Props) {
  const [index, setIndex] = useState(0)
  const current = picks[index]

  return (
    <section aria-label="Waiting for your support person" className="absolute inset-0 z-30 overflow-y-auto bg-sky">
      <div className="mx-auto flex min-h-full max-w-measure flex-col justify-center gap-8 px-6 py-24">
        <div>
          <h1 className="font-display text-headline font-bold leading-tight text-ink">
            Eric, your ideas are ready.
          </h1>
          <p className="mt-3 font-body text-lead text-ink">
            {supportPersonName} is taking a look. Then you&rsquo;ll see them together.
          </p>
        </div>

        {current && (
          <div>
            <h2 className="font-body text-base font-bold text-ink">While you wait, here&rsquo;s what you picked.</h2>
            <motion.div
              key={current.node.id}
              className="surface mt-3 p-6 shadow-card"
              initial={reduced ? false : { opacity: 0, scale: 0.96 }}
              animate={reduced ? {} : { opacity: 1, scale: 1 }}
              transition={reduced ? { duration: 0 } : SPRING}
            >
              <p className="font-body text-helper text-ink">{current.trail.join(' — ')}</p>
              <p className="mt-2 flex items-center gap-3 font-display text-headline font-bold leading-tight text-ink">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] border-leaf text-leaf">
                  <CheckMark size={22} />
                </span>
                {current.node.label}
              </p>
            </motion.div>

            {picks.length > 1 && (
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() => setIndex((i) => (i - 1 + picks.length) % picks.length)}
                >
                  Back one
                </button>
                <button
                  type="button"
                  className="btn-quiet"
                  onClick={() => setIndex((i) => (i + 1) % picks.length)}
                >
                  Show me the next one
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  )
}
