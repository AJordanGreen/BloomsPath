import { useState } from 'react'
import { motion } from 'framer-motion'
import { SPRING_SOFT } from '../config'

/**
 * 6.3 — the stall prompt.
 *
 * Slides up from the bottom. Non-modal: the map behind it stays live, focus is
 * never trapped, and it can be ignored forever. It never says "are you still
 * there?" — that reads as being watched.
 */
interface Props {
  supportPersonName: string
  reduced: boolean
  onShowMe: () => void
  onFine: () => void
  onDismiss: () => void
}

export function StallCard({ supportPersonName, reduced, onShowMe, onFine, onDismiss }: Props) {
  const [contact, setContact] = useState(false)

  return (
    <motion.aside
      role="status"
      aria-live="polite"
      className="pointer-events-auto fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-4"
      initial={reduced ? false : { opacity: 0, y: 90 }}
      animate={reduced ? {} : { opacity: 1, y: 0 }}
      transition={reduced ? { duration: 0 } : SPRING_SOFT}
    >
      <div className="surface w-full max-w-measure border-[3px] p-5 shadow-panel">
        {contact ? (
          <>
            <h2 className="font-display text-title font-bold text-ink">Ask {supportPersonName} for a hand</h2>
            <p className="mt-2 font-body text-base text-ink">
              {supportPersonName} is your support person today. Go find them, or wave them over.
            </p>
            <p className="mt-2 font-body text-base text-ink">
              You can say: &ldquo;I want some help with my map.&rdquo;
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn-quiet" onClick={() => setContact(false)}>
                Back
              </button>
              <button type="button" className="btn-quiet" onClick={onDismiss}>
                Close this
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className="font-display text-title font-bold text-ink">Still here, Eric. Want a hand?</h2>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn-quiet" onClick={onShowMe}>
                Show me what to do
              </button>
              <button type="button" className="btn-quiet" onClick={() => setContact(true)}>
                Ask for help
              </button>
              <button type="button" className="btn-quiet" onClick={onFine}>
                I&rsquo;m fine
              </button>
            </div>
          </>
        )}
      </div>
    </motion.aside>
  )
}
