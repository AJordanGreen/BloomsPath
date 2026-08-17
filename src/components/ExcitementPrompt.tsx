import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { ComprehensionResult, MapNode, Phase, SupportLevel } from '../types'
import type { Direction } from '../data/directions'
import { directionSize } from '../engine/layout'
import { positionOf } from '../state/mapReducer'
import { useSession } from '../state/SessionContext'
import { SPRING } from '../config'

/**
 * 6.1 — the comprehension check, as Eric meets it.
 *
 * It grows underneath the card he just bloomed. It is not a modal, it does not
 * gate anything, and the flower is already on the card before this appears.
 * Nothing in here can take a heart away.
 */

/**
 * Sized so that the card and this together fit on a laptop screen at full size.
 * If it were any taller the canvas would have to zoom out to show it, and the
 * type would drop under the 17px floor — which is not a trade this product gets
 * to make on a screen whose whole job is being read.
 */
const WIDTH_WIDE = 396
const WIDTH_NARROW = 288

interface Props {
  node: MapNode
  direction: Direction
  phase: Phase
  narrow: boolean
  /**
   * In the list (State 3) this sits in the flow beneath its card and pushes what
   * follows down. On the canvas it is positioned in map space. Same component,
   * because the words and the behaviour must not fork.
   */
  inFlow?: boolean
  reduced: boolean
  supportLevel: SupportLevel | null
  supportPersonName: string
  onStatement: (statement: string) => ComprehensionResult
  onResponse: (response: 'kept-looking' | 'kept-it' | 'asked-support') => void
  onClose: () => void
}

export function ExcitementPrompt({
  node,
  direction,
  phase,
  narrow,
  inFlow = false,
  reduced,
  supportLevel,
  supportPersonName,
  onStatement,
  onResponse,
  onClose,
}: Props) {
  const { announce } = useSession()
  const [reflection, setReflection] = useState<string | null>(null)
  const [asked, setAsked] = useState(false)
  const [text, setText] = useState('')
  const firstChip = useRef<HTMLButtonElement>(null)
  const firstAnswer = useRef<HTMLButtonElement>(null)

  const width = narrow ? WIDTH_NARROW : WIDTH_WIDE
  const point = positionOf(node, phase)
  const top = point.y + directionSize(narrow).h / 2 + 10
  const left = point.x - width / 2

  useEffect(() => {
    const id = window.setTimeout(() => {
      // In the list the prompt opens below the card, which can be below the
      // fold — he would say yes and never see the question. Bring it to him,
      // then put focus on the first answer. `nearest` so the page moves as
      // little as it can: the card he just pressed should stay in sight.
      // `center`, not `nearest`: the action band is a fixed overlay, so the
      // scroll container cannot know the bottom ~110px of it is covered.
      // Centring clears both bands without needing to model either.
      if (inFlow) firstChip.current?.closest('div')?.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
      firstChip.current?.focus({ preventScroll: true })
    }, reduced ? 0 : 260)
    return () => window.clearTimeout(id)
  }, [inFlow, reduced])

  function submit(statement: string) {
    const result = onStatement(statement)
    if (result.verdict === 'mismatch' && result.reflection) setReflection(result.reflection)
    else onClose()
  }

  /**
   * The reflection is the whole point of §6.1, and it used to reach a screen
   * reader or a keyboard user by no channel at all: focus dropped to <body>, the
   * panel was not a live region, and nothing was announced. A safety net that is
   * silently inert for exactly the users least able to catch the error it exists
   * to catch is not a safety net.
   *
   * Two channels, deliberately not three: the text is announced, then focus lands
   * on the first answer so he is standing where the choice is. Marking the panel
   * live as well would read the same sentence twice.
   */
  useEffect(() => {
    if (!reflection) return
    announce(reflection)
    const id = window.setTimeout(() => firstAnswer.current?.focus({ preventScroll: true }), reduced ? 0 : 220)
    return () => window.clearTimeout(id)
  }, [announce, reduced, reflection])

  const placement = inFlow
    ? { className: 'w-full', style: undefined }
    : { className: 'absolute left-0 top-0', style: { width, zIndex: 45 } }

  return (
    <motion.div
      className={placement.className}
      style={placement.style}
      initial={reduced ? false : inFlow ? { opacity: 0, scale: 0.96 } : { opacity: 0, scale: 0.9, x: left, y: top }}
      animate={
        reduced
          ? inFlow
            ? {}
            : { x: left, y: top }
          : inFlow
            ? { opacity: 1, scale: 1 }
            : { opacity: 1, scale: 1, x: left, y: top }
      }
      transition={reduced ? { duration: 0 } : SPRING}
    >
      <div className="surface border-[3px] p-4 shadow-lift">
        {reflection === null ? (
          <div role="group" aria-label={`What are you excited about in ${direction.label}?`}>
            <p className="font-body text-base font-bold text-ink">Nice. What are you excited about?</p>
            <div className={`mt-2 grid gap-2 ${narrow ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {direction.chips.map((chip, i) => (
                <button
                  key={chip}
                  ref={i === 0 ? firstChip : undefined}
                  type="button"
                  onClick={() => submit(chip)}
                  className="btn-quiet w-full justify-start px-3 py-2 text-left text-helper leading-tight"
                >
                  {chip}
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <label className="sr-only" htmlFor={`say-${node.id}`}>
                Or say it your own way
              </label>
              <input
                id={`say-${node.id}`}
                placeholder="Or say it your own way"
                value={text}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && text.trim()) submit(text.trim())
                }}
                className="min-h-tap w-full rounded-2xl border-[3px] border-mist bg-cloud px-3 font-body text-helper text-ink placeholder:text-ink placeholder:opacity-70"
              />
              <button
                type="button"
                onClick={() => (text.trim() ? submit(text.trim()) : onClose())}
                className="btn-quiet shrink-0 px-4"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <div role="group" aria-label="Something to think about">
            <p className="font-body text-base text-ink">{reflection}</p>
            {asked && (
              <p className="mt-2 font-body text-helper text-ink">
                {supportPersonName} will see this when they look.
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                ref={firstAnswer}
                type="button"
                onClick={() => {
                  onResponse('kept-looking')
                  onClose()
                }}
                className="btn-quiet flex-1"
              >
                Keep looking
              </button>
              <button
                type="button"
                onClick={() => {
                  onResponse('kept-it')
                  onClose()
                }}
                className="btn-quiet flex-1"
              >
                No, I like this one
              </button>
            </div>
            {supportLevel === 1 && !asked && (
              <button
                type="button"
                onClick={() => {
                  onResponse('asked-support')
                  setAsked(true)
                }}
                className="btn-plain mt-1 w-full"
              >
                Want to ask {supportPersonName}?
              </button>
            )}
            <p className="mt-2 font-body text-helper text-ink">Your flower stays either way.</p>
          </div>
        )}
      </div>
    </motion.div>
  )
}
