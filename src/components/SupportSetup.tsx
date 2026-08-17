import { useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { Link } from '../router'
import type { SupportLevel } from '../types'
import { SPRING } from '../config'
import { CheckMark } from './icons'

/**
 * State 0 — support setup.
 *
 * The highest-stakes setting in the product, so it gets a whole screen rather
 * than a slider in a settings panel. Each option spells out its consequence in
 * full: no "low / medium / high", no jargon, nothing to infer.
 *
 * This screen is the one moment the brief designs for two people at once — the
 * copy on every card is about the support person by name. It is therefore the
 * one place the support view is reachable from, and it is never reachable from
 * anywhere inside Eric's map.
 */

const OPTIONS: { level: SupportLevel; title: string; consequence: string }[] = [
  {
    level: 1,
    title: 'We’ll look at everything together first.',
    consequence:
      'Eric’s results wait for his support person to look at them before he sees them.',
  },
  {
    level: 2,
    title: 'Eric explores, and we talk after.',
    consequence: 'Eric sees his results right away. His support person reviews them afterward.',
  },
  {
    level: 3,
    title: 'Eric’s on his own with this one.',
    consequence: 'Eric sees everything right away. His support person can look any time.',
  },
]

interface Props {
  level: SupportLevel | null
  onOpenFile: (file: File) => void
  openError: string | null
  supportPersonName: string
  reduced: boolean
  onPick: (level: SupportLevel) => void
  onName: (name: string) => void
  onStart: () => void
}

export function SupportSetup({
  level,
  supportPersonName,
  reduced,
  onPick,
  onName,
  onStart,
  onOpenFile,
  openError,
}: Props) {
  const [name, setName] = useState(supportPersonName)
  const fileInput = useRef<HTMLInputElement>(null)

  return (
    <main className="min-h-full overflow-y-auto bg-sky">
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-6 py-14">
        <header>
          <h1 className="font-display text-headline-lg font-bold leading-tight text-ink">
            How much help do you want with this?
          </h1>
          <p className="mt-3 font-body text-lead text-ink">You can change this any time.</p>
        </header>

        <fieldset className="flex flex-col gap-4 border-0 p-0">
          <legend className="sr-only">Pick how much support Eric wants</legend>
          {OPTIONS.map((option) => {
            const picked = level === option.level
            return (
              <button
                key={option.level}
                type="button"
                aria-pressed={picked}
                onClick={() => onPick(option.level)}
                className={[
                  'flex w-full items-start gap-4 rounded-[28px] bg-cloud p-6 text-left transition-shadow',
                  picked ? 'border-[5px] border-leaf shadow-lift' : 'border-[3px] border-mist shadow-card',
                ].join(' ')}
              >
                <span
                  aria-hidden="true"
                  className={[
                    'mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px]',
                    picked ? 'border-leaf text-leaf' : 'border-mist text-cloud',
                  ].join(' ')}
                >
                  <CheckMark size={22} />
                </span>
                <span>
                  <span className="block font-body text-title font-bold leading-snug text-ink">
                    {option.title}
                  </span>
                  <span className="mt-2 block font-body text-base text-ink">{option.consequence}</span>
                </span>
              </button>
            )
          })}
        </fieldset>

        <p className="font-body text-lead text-ink">Pick this with the person who knows you best.</p>

        <div>
          <label className="block font-body text-base font-bold text-ink" htmlFor="support-name">
            Who is helping today?
          </label>
          <input
            id="support-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onBlur={() => onName(name)}
            className="mt-2 min-h-tap-lg w-full max-w-sm rounded-2xl border-[3px] border-mist bg-cloud px-4 font-body text-lead text-ink"
          />
        </div>

        {level !== null && (
          <motion.div
            initial={reduced ? false : { opacity: 0, scale: 0.9 }}
            animate={reduced ? {} : { opacity: 1, scale: 1 }}
            transition={reduced ? { duration: 0 } : SPRING}
          >
            <button
              type="button"
              className="btn-primary w-full sm:w-auto"
              onClick={() => {
                onName(name)
                onStart()
              }}
            >
              Start my map
            </button>
          </motion.div>
        )}

        {/* The consent sentence. It is the only place the product tells Eric what
            happens to his own words, so it must describe what actually happens —
            not what a future version will do. Nothing is stored anywhere unless
            an adult presses save, and then it is a file they hold. */}
        <div className="surface border-[3px] p-5">
          <h2 className="font-body text-base font-bold text-ink">
            Eric, here is what happens with what you do today.
          </h2>
          <p className="mt-2 font-body text-base text-ink">
            What you tap and what you type gets shown to {name || 'your support person'}. Nothing is
            saved unless {name || 'your support person'} saves it to a file. Nothing goes on the
            internet.
          </p>
        </div>

        <div className="border-t-2 border-mist pt-6">
          <h2 className="font-body text-base font-bold text-ink">Coming back to a map</h2>
          <p className="mt-1 max-w-measure font-body text-helper text-ink">
            If you saved a map before, open the file here and pick up where you stopped.
          </p>
          <input
            ref={fileInput}
            type="file"
            accept="application/json,.json"
            aria-hidden="true"
            tabIndex={-1}
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) onOpenFile(file)
              event.target.value = ''
            }}
          />
          <button type="button" className="btn-quiet mt-3" onClick={() => fileInput.current?.click()}>
            Open a saved map
          </button>
          {openError && (
            <p role="alert" className="mt-3 font-body text-helper font-bold text-ink">
              {openError}
            </p>
          )}
        </div>

        <p className="border-t-2 border-mist pt-6 font-body text-helper text-ink">
          For the support person:{' '}
          <Link to="/support" className="font-bold underline underline-offset-4">
            open the review view
          </Link>
          . Eric never sees that screen, and it is never linked from his map.
        </p>
      </div>
    </main>
  )
}
