import type { ReactNode } from 'react'
import { motion } from 'framer-motion'
import type { MapNode } from '../types'
import { SPRING } from '../config'
import { useAppearAfter } from '../hooks/useAppearAfter'
import { Flower, NoThanks } from './icons'

/**
 * State 3 — the ideas. **A scrolling list, not a canvas.**
 *
 * The canvas was spending the one variable it must never spend. An auto-fitting
 * canvas has exactly one free thing to give — the size of the words — and it
 * gave them: loving a single card re-framed everything to scale 0.633 and put 35
 * strings under the 17px floor, the day-in-the-life sentence at 10.8px. QA found
 * the same conflict at 200% zoom (0 of 8 cards visible) and on an iPad (3 of 8
 * off-screen) and filed them separately; they are one design conflict.
 *
 * With the floor fixed at full size, eight cards cannot fit any viewport. So they
 * scroll — and scroll is a gesture every user of this product already owns, which
 * canvas pan is not.
 *
 * The map does not disappear. It sits behind the list, quiet and non-interactive,
 * because the product is one canvas that grows and blooms (brief §1). It simply
 * stops being the surface Eric acts on here.
 */

interface Props {
  headline: string
  subline: string
  cards: MapNode[]
  /** The comprehension prompt, rendered in the flow beneath the card it belongs to. */
  promptFor: string | null
  renderPrompt: () => ReactNode
  renderCard: (node: MapNode) => ReactNode
  /** His own picks, drifted to the edge — context, never controls. */
  picks: MapNode[]
  reduced: boolean
  /** Anything that belongs after the last card — the secondary action, notices. */
  footer?: ReactNode
}

export function FieldList({
  headline,
  subline,
  cards,
  promptFor,
  renderPrompt,
  renderCard,
  picks,
  reduced,
  footer,
}: Props) {
  return (
    <div className="absolute inset-0 overflow-y-auto overflow-x-hidden">
      <div className="relative mx-auto w-full max-w-5xl px-5 pb-40 pt-6 sm:px-8">
        <header className="mb-6">
          <h1 className="font-display text-headline font-bold leading-tight text-ink sm:text-headline-lg">
            {headline}
          </h1>
          <p className="mt-2 max-w-measure font-body text-lead text-ink">{subline}</p>
        </header>

        {/* His picks, in flow above the list rather than ghosted behind it.
            The spec asked for the map at 35% behind the cards; at 1280 the list
            is centred and 1024 wide, so "the edges" is 128px of margin and the
            chips landed straight through the middle of the cards instead. Faded
            decoration that collides with the thing it sits behind is worse than
            an honest row — and this way the words stay at full contrast, which
            the 2.71:1 finding in v1 says matters more than the effect. */}
        {picks.length > 0 && (
          <div aria-hidden="true" className="mb-8 flex flex-wrap items-center gap-2">
            <span className="font-body text-helper text-ink">These came from:</span>
            {picks.map((pick) => (
              <span
                key={pick.id}
                className="rounded-full border-2 border-mist bg-cloud px-3 py-1 font-body text-helper font-bold text-ink"
              >
                {pick.label}
              </span>
            ))}
          </div>
        )}

        <p className="sr-only">
          Things you picked, now around the edge of your map: {picks.map((p) => p.label).join(', ')}.
        </p>

        {/* One column narrow, two from 900px. Never three: a third column costs
            measure, and these cards are read, not scanned. */}
        <ul className="grid grid-cols-1 gap-8 min-[900px]:grid-cols-2">
          {cards.map((card, index) => (
            <FieldRow key={card.id} index={index} reduced={reduced}>
              {renderCard(card)}
              {promptFor === card.id && (
                /* In the flow, pushing what follows down — never an overlay, and
                   the page never re-frames. This is the fix for UX-2. */
                <div className="mt-3">{renderPrompt()}</div>
              )}
            </FieldRow>
          ))}
        </ul>
        {footer}
      </div>
    </div>
  )
}

function FieldRow({
  index,
  reduced,
  children,
}: {
  index: number
  reduced: boolean
  children: ReactNode
}) {
  // The bloom's stagger survives here as a sequence, exactly as it does on the map.
  const delay = 200 + index * 60
  const appeared = useAppearAfter(delay, reduced)
  return (
    <motion.li
      className="list-none"
      style={reduced ? { opacity: appeared ? 1 : 0 } : undefined}
      initial={reduced ? false : { opacity: 0, scale: 0.94 }}
      animate={reduced ? {} : { opacity: 1, scale: 1 }}
      transition={reduced ? { duration: 0 } : { ...SPRING, delay: delay / 1000 }}
    >
      {children}
    </motion.li>
  )
}

/**
 * An idea, with the two moves.
 *
 * **The labels never change.** v1 flipped "I love this" to "Loved" on press,
 * which changed the button's width — so the next press landed somewhere slightly
 * different, on a card belonging to a user whose motor precision varies. State is
 * carried by four other channels instead: the glyph fills, the card changes, a
 * status line appears, and `aria-pressed` flips. Three of the four are not colour.
 *
 * A rejected card recedes into the page wash rather than greying out. `--mist` is
 * the palette's disabled colour, and a rejected card that looks disabled reads as
 * *the product turned this off* — the opposite of the truth, which is that he did.
 */
export function FieldCard({
  node,
  reduced,
  onToggleLove,
  onToggleReject,
  onFocus,
}: {
  node: MapNode
  reduced: boolean
  onToggleLove: (node: MapNode) => void
  onToggleReject: (node: MapNode) => void
  onFocus: (node: MapNode) => void
}) {
  const move =
    'flex min-h-tap-lg flex-1 items-center justify-center gap-2 rounded-full border-[3px] border-ink bg-cloud px-4 font-body text-base font-bold text-ink active:translate-y-[2px]'

  return (
    <div
      className={[
        'flex min-h-[118px] w-full flex-col items-start gap-2 rounded-[28px] p-6 text-left transition-colors',
        node.loved ? 'border-[5px] border-bloom bg-cloud shadow-lift' : '',
        node.rejected ? 'border-2 border-mist bg-sky' : '',
        !node.loved && !node.rejected ? 'border-[3px] border-mist bg-cloud shadow-card' : '',
      ].join(' ')}
    >
      <h2 className="font-body text-title font-bold leading-tight text-ink">{node.label}</h2>
      <p className="font-body text-base leading-snug text-ink">{node.detail}</p>

      {(node.loved || node.rejected) && (
        <p
          className={`font-body text-base font-bold ${node.loved ? 'text-bloom-deep' : 'text-ink'}`}
        >
          {node.loved ? 'Eric said yes to this.' : 'Eric said no to this one.'}
        </p>
      )}

      <div className="mt-auto flex w-full flex-wrap gap-3 pt-2">
        <button
          type="button"
          id={`node-${node.id}`}
          data-node-id={node.id}
          aria-pressed={node.loved}
          aria-label={`I love this. ${node.label}. ${node.detail}`}
          onClick={() => onToggleLove(node)}
          onFocus={() => onFocus(node)}
          className={move}
        >
          <Flower open={node.loved} size={34} reduced={reduced} />
          I love this
        </button>
        <button
          type="button"
          data-node-reject={node.id}
          aria-pressed={node.rejected}
          aria-label={`No thanks. ${node.label}. It stays here and you can change it.`}
          onClick={() => onToggleReject(node)}
          onFocus={() => onFocus(node)}
          className={move}
        >
          <NoThanks open={node.rejected} reduced={reduced} />
          No thanks
        </button>
      </div>
    </div>
  )
}
