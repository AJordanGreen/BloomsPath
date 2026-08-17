import { motion } from 'framer-motion'
import { SPRING } from '../config'

/** Every icon here carries meaning that colour alone is not allowed to carry. */

export function CheckMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M5 13l4.5 4.5L19 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

/** "There is more inside this one." */
export function MoreInside({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="5" cy="12" r="2.4" fill="currentColor" />
      <circle cx="12" cy="12" r="2.4" fill="currentColor" />
      <circle cx="19" cy="12" r="2.4" fill="currentColor" />
    </svg>
  )
}

export function BackArrow({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M14.5 5L8 12l6.5 7"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function FitIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function PlusIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

export function MinusIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M5 12h14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  )
}

/**
 * The bloom. Closed, it is an outline. Loved, it opens on a spring and fills.
 * This is the only place `--bloom` may appear, alongside the loved card outline.
 */
export function Flower({ open, size = 40, reduced = false }: { open: boolean; size?: number; reduced?: boolean }) {
  const petals = [0, 72, 144, 216, 288]
  return (
    <svg width={size} height={size} viewBox="-24 -24 48 48" aria-hidden="true" focusable="false">
      {petals.map((deg, i) => (
        <g key={deg} transform={`rotate(${deg})`}>
          <motion.ellipse
            cx={0}
            cy={-11.5}
            rx={6.6}
            ry={10}
            className={open ? 'fill-bloom stroke-ink' : 'fill-cloud stroke-ink'}
            strokeWidth={2.2}
            style={{ transformBox: 'view-box', transformOrigin: 'center' }}
            initial={false}
            animate={{ scale: open ? 1 : 0.44 }}
            transition={reduced ? { duration: 0 } : { ...SPRING, delay: open ? i * 0.035 : 0 }}
          />
        </g>
      ))}
      <circle r={5.2} className={open ? 'fill-cloud stroke-ink' : 'fill-mist stroke-ink'} strokeWidth={2.2} />
    </svg>
  )
}

/**
 * "No thanks". A square, because it is the plainest shape that is not a flower —
 * no cross, no bin, no strike-through: none of those mean *I chose otherwise*,
 * they mean *wrong*, *delete*, *forbidden*. Rejection here is his act, not a
 * verdict on him.
 */
export function NoThanks({ open, size = 34, reduced = false }: { open: boolean; size?: number; reduced?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="-24 -24 48 48" aria-hidden="true" focusable="false">
      <motion.rect
        x={-14}
        y={-14}
        width={28}
        height={28}
        rx={7}
        className={open ? 'fill-ink/10 stroke-ink' : 'fill-cloud stroke-ink'}
        strokeWidth={open ? 2.5 : 2}
        style={{ transformBox: 'view-box', transformOrigin: 'center' }}
        initial={false}
        animate={open ? { rotate: 8, y: 2 } : { rotate: 0, y: 0 }}
        transition={reduced ? { duration: 0 } : SPRING}
      />
    </svg>
  )
}
