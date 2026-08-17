import { motion } from 'framer-motion'
import type { MapNode, Phase } from '../types'
import { directionSize, VISION_DIRECTION_SIZE } from '../engine/layout'
import { positionOf } from '../state/mapReducer'
import { SPRING } from '../config'
import { useAppearAfter } from '../hooks/useAppearAfter'
import { Flower } from './icons'

/**
 * A direction in the field.
 *
 * The whole card is the control. Eric's motor precision varies, so the target is
 * 268×248 rather than a 40px icon — the flower inside is the affordance and the
 * indicator, not a smaller second button to hit.
 *
 * Loved is carried by three things at once: the flower opens (shape), the outline
 * thickens to bloom (colour), and the label changes to "Loved" (text). Colour is
 * never alone.
 */

interface Props {
  node: MapNode
  phase: Phase
  narrow: boolean
  delay: number
  reduced: boolean
  onToggleLove: (node: MapNode) => void
  onFocus: (node: MapNode) => void
  raised: boolean
}

export function DirectionCard({ node, phase, narrow, delay, reduced, onToggleLove, onFocus, raised }: Props) {
  const appeared = useAppearAfter(delay, reduced)
  const vision = phase === 'vision'
  const size = vision ? VISION_DIRECTION_SIZE : directionSize(narrow)
  const point = positionOf(node, phase)
  const target = { x: point.x - size.w / 2, y: point.y - size.h / 2 }

  const shared = {
    className: 'absolute left-0 top-0',
    style: {
      width: size.w,
      height: size.h,
      zIndex: raised ? 40 : 15,
      ...(reduced ? { opacity: appeared ? 1 : 0 } : null),
    },
    initial: reduced ? (false as const) : { opacity: 0, scale: 0, ...target },
    animate: reduced ? { ...target } : { opacity: 1, scale: 1, ...target },
    transition: reduced
      ? { duration: 0 }
      : { ...SPRING, delay: delay / 1000, opacity: { duration: 0.25, delay: delay / 1000 } },
  }

  if (vision) {
    return (
      <motion.div {...shared}>
        <div className="flex h-full w-full items-center gap-3 rounded-[26px] border-[4px] border-bloom bg-cloud px-4 shadow-card">
          <span className="shrink-0">
            <Flower open size={34} reduced={reduced} />
          </span>
          <span className="text-left font-body text-node font-bold leading-tight text-ink">{node.label}</span>
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div {...shared}>
      <button
        type="button"
        id={`node-${node.id}`}
        data-node-id={node.id}
        aria-pressed={node.loved}
        aria-label={
          node.loved
            ? `${node.label}. ${node.detail} You love this one. Press to take the flower off.`
            : `${node.label}. ${node.detail} Press if you love this one.`
        }
        onClick={() => onToggleLove(node)}
        onFocus={() => onFocus(node)}
        className={[
          'flex h-full w-full flex-col items-start gap-1 rounded-[28px] bg-cloud px-5 py-4 text-left',
          node.loved ? 'border-[5px] border-bloom shadow-lift' : 'border-[3px] border-mist shadow-card',
        ].join(' ')}
      >
        <span className="font-body text-title font-bold leading-tight text-ink">{node.label}</span>
        <span className="font-body text-helper leading-snug text-ink">{node.detail}</span>
        <span className="mt-auto flex min-h-tap w-full items-center gap-3">
          <Flower open={node.loved} reduced={reduced} />
          <span className="font-body text-base font-bold text-ink">
            {node.loved ? 'Loved' : 'I love this'}
          </span>
        </span>
      </button>
    </motion.div>
  )
}
