import { motion } from 'framer-motion'
import type { MapNode, Phase, Point } from '../types'
import { NODE_SIZE } from '../engine/layout'
import { positionOf } from '../state/mapReducer'
import { SPRING } from '../config'
import { useAppearAfter } from '../hooks/useAppearAfter'
import { CheckMark, MoreInside } from './icons'

/**
 * A node on the map. Always a real <button>, always with a name that says what
 * state it is in — colour is never the only thing carrying that.
 */

export function nodeAccessibleName(node: MapNode, phase: Phase): string {
  if (node.kind === 'root') return 'Eric. The middle of your map. Press to come back here.'

  const picked = node.selected ? 'picked' : 'not picked'
  if (phase === 'seed') {
    return node.selected
      ? `${node.label}, picked. Press again if it does not sound like you.`
      : `${node.label}, not picked. Press if it sounds like you.`
  }
  if (node.generating) return `${node.label}, ${picked}. Looking for options inside this one.`
  if (node.expanded) return `${node.label}, ${picked}, open, ${node.childIds.length} options inside.`
  // What pressing does depends on whether it is already picked. Saying "press to
  // pick it" to someone who has already picked it tells a screen-reader user the
  // opposite of what will happen — and they have no second channel to check it
  // against. (UX-5)
  if (node.depth >= 3) {
    return node.selected
      ? `${node.label}, picked. Press to take it off.`
      : `${node.label}, not picked. Press to pick it.`
  }
  return node.selected
    ? `${node.label}, picked. Press to take it off.`
    : `${node.label}, not picked. Press to pick it and see what is inside.`
}

interface Props {
  node: MapNode
  phase: Phase
  delay: number
  reduced: boolean
  hinted: boolean
  /**
   * In the field, Eric's own picks step back to the rim. They step back by
   * losing their emphasis — not by fading out. Dimming text with opacity is how
   * you make text nobody can read: at 50% this exact label measured 2.71:1.
   */
  quiet: boolean
  /** Where this node grew from — children emerge along the edge that drew them. */
  origin: Point
  /** In the field and the vision, Eric's picks are context, not controls. */
  decorative?: boolean
  onActivate: (node: MapNode) => void
  onFocus: (node: MapNode) => void
}

export function MapNodeButton({
  node,
  phase,
  delay,
  reduced,
  hinted,
  quiet,
  origin,
  decorative = false,
  onActivate,
  onFocus,
}: Props) {
  const appeared = useAppearAfter(delay, reduced)
  const size = NODE_SIZE[node.kind]
  const point = positionOf(node, phase)
  const target = { x: point.x - size.w / 2, y: point.y - size.h / 2 }
  const from = {
    x: (origin.x + point.x) / 2 - size.w / 2,
    y: (origin.y + point.y) / 2 - size.h / 2,
  }

  const isRoot = node.kind === 'root'
  const shape = isRoot ? 'rounded-full' : 'rounded-[28px]'

  const border = node.selected && !quiet ? 'border-leaf' : 'border-mist'
  const borderWidth = node.selected && !quiet ? 'border-[5px]' : 'border-[3px]'

  const surface = [
    'relative flex h-full w-full flex-col items-center justify-center gap-1 bg-cloud px-3 text-center',
    'font-body font-bold text-ink transition-shadow',
    shape,
    border,
    borderWidth,
    node.selected && !quiet ? 'shadow-lift' : quiet ? '' : 'shadow-node',
    node.expanded && !quiet ? 'ring-4 ring-mist ring-offset-4 ring-offset-sky' : '',
    hinted ? 'animate-hint-pulse' : '',
    node.generating && !reduced ? 'animate-breathe' : '',
    isRoot ? 'text-title font-display' : 'text-node',
  ].join(' ')

  const inner = (
    <>
      {node.selected && !isRoot && !quiet && (
        <span className="absolute -right-2 -top-2 flex h-9 w-9 items-center justify-center rounded-full border-[3px] border-leaf bg-cloud text-leaf">
          <CheckMark size={20} />
        </span>
      )}
      <span className="line-clamp-3 leading-tight">{node.label}</span>
      {!isRoot && node.expanded && !decorative && (
        <span className="text-mist" aria-hidden="true">
          <MoreInside />
        </span>
      )}
    </>
  )

  return (
    <motion.div
      className="absolute left-0 top-0"
      style={{
        width: size.w,
        height: size.h,
        zIndex: node.generating ? 20 : 10,
        /* Reduced motion: nothing travels, nothing scales, nothing fades. The
           node is simply there — but still in its turn, so the order survives. */
        ...(reduced ? { opacity: appeared ? 1 : 0 } : null),
      }}
      initial={reduced ? false : { opacity: 0, scale: 0, ...from }}
      animate={reduced ? { ...target } : { opacity: 1, scale: 1, ...target }}
      transition={
        reduced
          ? { duration: 0 }
          : { ...SPRING, delay: delay / 1000, opacity: { duration: 0.25, delay: delay / 1000 } }
      }
    >
      {node.generating && !reduced && (
        <span
          aria-hidden="true"
          className={`absolute inset-0 ${shape} animate-ring-out border-[5px] border-leaf`}
        />
      )}

      {decorative ? (
        <div aria-hidden="true" className={surface}>
          {inner}
        </div>
      ) : (
        <button
          type="button"
          id={`node-${node.id}`}
          data-node-id={node.id}
          aria-pressed={isRoot ? undefined : node.selected}
          aria-label={nodeAccessibleName(node, phase)}
          onClick={() => onActivate(node)}
          onFocus={() => onFocus(node)}
          className={surface}
        >
          {inner}
        </button>
      )}
    </motion.div>
  )
}
