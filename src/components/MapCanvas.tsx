import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { animate, motion, useMotionValue } from 'framer-motion'
import type { MapNode } from '../types'
import { boundsOf, edgePath, sizeOf } from '../engine/layout'
import { positionOf } from '../state/mapReducer'
import { useSession } from '../state/SessionContext'
import { BLOOM_EDGE_MS, BLOOM_STAGGER_MS, SPRING_SOFT } from '../config'
import { TOKENS } from '../tokens'

/** "Fit everything" is allowed to go all the way out — an overview of a map you
 *  grew is worth seeing whole. Automatic pans are not: the product never zooms
 *  Eric out to a size he cannot read on its own initiative. */
const MIN_SCALE = 0.28
/**
 * §4.2: the type floor is a law, not a target. An auto-fitting canvas has exactly
 * one free variable — the size of the words — and it will always spend it. So
 * nothing the product does on its own initiative may zoom out: automatic framing
 * translates, it does not shrink. Only "Fit it all", which Eric asked for, may go
 * below 1, and that is an overview he chose.
 */
const MIN_AUTO_SCALE = 1
const MAX_SCALE = 1.6
const SVG_EXTENT = 8000

/**
 * The headline sits over the top of the canvas and the one primary action sits
 * over the bottom. The map centres itself in what is left, so a node is never
 * parked under either of them.
 */
function insetsFor(width: number, phase: string) {
  const base =
    width < 700
      ? // A 34px headline wraps to four lines on a phone. That is the price of
        // the type floor, and the map yields the room rather than the type.
        { top: 200, bottom: 116, left: 12, right: 82 }
      : { top: 132, bottom: 112, left: 20, right: 88 }
  // State 4 carries the closing words along the bottom; the shape sits above them.
  if (phase === 'vision') base.bottom += 60
  return base
}

export interface CanvasHandle {
  /** The corner button: show the whole map, however small that has to be. */
  fitAll: () => void
  /** Opening a state: frame what matters, never below the size it reads at. */
  frame: () => void
  panTo: (ids: string[], opts?: { force?: boolean; padBottom?: number; alignBottom?: boolean }) => void
  zoomBy: (factor: number) => void
}

interface Props {
  nodes: MapNode[]
  phase: string
  narrow: boolean
  /** Ids that arrived together in the latest bloom — these are the ones that animate. */
  bloomBatch: string[]
  /** Newly arrived nodes animate; everything else is left exactly where it is. */
  renderNode: (node: MapNode, bloomDelay: number) => ReactNode
  reducedMotion: boolean
  /** Edges are drawn between these pairs, in map space. */
  edges: { id: string; from: MapNode; to: MapNode; tone: 'ink' | 'mist' | 'bloom'; delay: number; fresh: boolean }[]
  /** Anything else that lives in map coordinates and must ride the same transform. */
  children?: ReactNode
}

export const MapCanvas = forwardRef<CanvasHandle, Props>(function MapCanvas(
  { nodes, phase, narrow, bloomBatch, renderNode, reducedMotion, edges, children },
  ref,
) {
  const viewportRef = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const scale = useMotionValue(1)
  const [ready, setReady] = useState(false)
  const { noteInteraction } = useSession()

  const viewport = () => viewportRef.current?.getBoundingClientRect() ?? new DOMRect(0, 0, 1024, 768)

  const applyView = useCallback(
    (next: { x: number; y: number; scale: number }, animated: boolean) => {
      const options = reducedMotion || !animated ? { duration: 0 } : SPRING_SOFT
      animate(x, next.x, options)
      animate(y, next.y, options)
      animate(scale, next.scale, options)
    },
    [reducedMotion, scale, x, y],
  )

  const viewFor = useCallback(
    (subset: MapNode[], mode: 'fit' | 'frame' | 'keep', padBottom = 0, alignBottom = false) => {
      const box = viewport()
      const inset = insetsFor(box.width, phase)
      const innerWidth = Math.max(120, box.width - inset.left - inset.right)
      const innerHeight = Math.max(120, box.height - inset.top - inset.bottom)

      const bounds = boundsOf(
        subset.map((node) => ({ point: positionOf(node, phase as never), size: sizeOf(node, phase, narrow) })),
        mode === 'keep' ? 24 : 36,
      )
      // Room for something that opens underneath — the excitement prompt.
      bounds.maxY += padBottom
      const width = bounds.maxX - bounds.minX
      const height = bounds.maxY - bounds.minY
      const current = scale.get()
      const fitted = Math.min(innerWidth / width, innerHeight / height, 1)

      /**
       * Opening a state never shrinks the type below its real size:
       * - the field is the one surface Eric has to *read*;
       * - on a phone nothing legible fits whole anyway, so the honest default is
       *   full size plus panning, with "fit everything" there for the overview.
       * Zooming out to make a layout work would quietly break the 17px floor,
       * and the floor is the part of this design that is not negotiable.
       */
      const framedAtFullSize = mode === 'frame' && (phase === 'field' || phase === 'vision' || narrow)
      const floor = framedAtFullSize ? 1 : mode === 'keep' ? MIN_AUTO_SCALE : MIN_SCALE
      const nextScale = mode === 'keep' ? Math.max(floor, Math.min(current, fitted)) : Math.max(floor, fitted)

      const contentWidth = width * nextScale
      const contentHeight = height * nextScale
      const offsetX = contentWidth <= innerWidth ? (innerWidth - contentWidth) / 2 : 0
      // Taller than the space it has: normally show the top of it. When something
      // opened underneath (the comprehension check on a phone), show the bottom —
      // the new thing is what Eric is being asked to answer.
      const offsetY =
        contentHeight <= innerHeight
          ? (innerHeight - contentHeight) / 2
          : alignBottom
            ? innerHeight - contentHeight
            : 0

      return {
        x: inset.left + offsetX - bounds.minX * nextScale,
        y: inset.top + offsetY - bounds.minY * nextScale,
        scale: nextScale,
      }
    },
    [narrow, phase, scale],
  )

  const fitAll = useCallback(() => {
    applyView(viewFor(nodes, 'fit'), true)
  }, [applyView, nodes, viewFor])

  /** What a state is *about*: in the field, the directions — not the rim. */
  const frame = useCallback(() => {
    const subset = phase === 'field' ? nodes.filter((node) => node.kind === 'direction') : nodes
    applyView(viewFor(subset.length > 0 ? subset : nodes, 'frame'), true)
  }, [applyView, nodes, phase, viewFor])

  const panTo = useCallback(
    (ids: string[], opts?: { force?: boolean; padBottom?: number; alignBottom?: boolean }) => {
      const subset = nodes.filter((n) => ids.includes(n.id))
      if (subset.length === 0) return
      const padBottom = opts?.padBottom ?? 0
      const box = viewport()
      const inset = insetsFor(box.width, phase)
      const s = scale.get()
      // Already comfortably on screen? Then nothing moves.
      if (!opts?.force) {
        const allVisible = subset.every((node) => {
          const p = positionOf(node, phase as never)
          const size = sizeOf(node, phase, narrow)
          const left = x.get() + (p.x - size.w / 2) * s
          const top = y.get() + (p.y - size.h / 2) * s
          const right = x.get() + (p.x + size.w / 2) * s
          const bottom = y.get() + (p.y + size.h / 2 + padBottom) * s
          return (
            left > inset.left &&
            top > inset.top &&
            right < box.width - inset.right &&
            bottom < box.height - inset.bottom
          )
        })
        if (allVisible) return
      }
      applyView(viewFor(subset, 'keep', padBottom, opts?.alignBottom), true)
    },
    [applyView, narrow, nodes, phase, scale, viewFor, x, y],
  )

  const zoomAt = useCallback(
    (factor: number, originX: number, originY: number) => {
      const current = scale.get()
      const next = Math.min(MAX_SCALE, Math.max(MIN_SCALE, current * factor))
      if (next === current) return
      const ratio = next / current
      x.set(originX - (originX - x.get()) * ratio)
      y.set(originY - (originY - y.get()) * ratio)
      scale.set(next)
    },
    [scale, x, y],
  )

  useImperativeHandle(ref, () => ({
    fitAll,
    frame,
    panTo,
    zoomBy: (factor: number) => {
      const box = viewport()
      zoomAt(factor, box.width / 2, box.height / 2)
    },
  }))

  // First paint: put Eric in the middle of the open space before anything is drawn.
  useLayoutEffect(() => {
    const box = viewport()
    const inset = insetsFor(box.width, phase)
    x.set(inset.left + (box.width - inset.left - inset.right) / 2)
    y.set(inset.top + (box.height - inset.top - inset.bottom) / 2)
    scale.set(1)
    setReady(true)
  }, [scale, x, y])

  /**
   * Each state gets one framing pass, so it always opens composed.
   *
   * `frame` is held in a ref on purpose: its identity changes on every render
   * that touches the node list, and depending on it here would let a re-render
   * cancel the pending timeout and then skip re-arming it — the state would open
   * wherever the last state happened to leave the viewport.
   */
  const frameRef = useRef(frame)
  frameRef.current = frame
  const lastPhase = useRef('')
  useEffect(() => {
    if (lastPhase.current === phase) return
    lastPhase.current = phase
    const id = window.setTimeout(() => frameRef.current(), 90)
    return () => window.clearTimeout(id)
  }, [phase])

  // Keep the map framed when the window changes shape.
  useEffect(() => {
    let timer = 0
    const onResize = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => frameRef.current(), 180)
    }
    window.addEventListener('resize', onResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  /* ---- drag to pan, wheel to move, ctrl+wheel and pinch to zoom ---- */
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const dragged = useRef(0)
  const pinchDistance = useRef(0)

  const onPointerDown = (event: React.PointerEvent) => {
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    dragged.current = 0
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      pinchDistance.current = Math.hypot(a.x - b.x, a.y - b.y)
    }
  }

  const onPointerMove = (event: React.PointerEvent) => {
    const previous = pointers.current.get(event.pointerId)
    if (!previous) return
    const next = { x: event.clientX, y: event.clientY }
    pointers.current.set(event.pointerId, next)

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinchDistance.current > 0) {
        const box = viewport()
        zoomAt(distance / pinchDistance.current, (a.x + b.x) / 2 - box.left, (a.y + b.y) / 2 - box.top)
      }
      pinchDistance.current = distance
      dragged.current += 20
      return
    }

    const dx = next.x - previous.x
    const dy = next.y - previous.y
    dragged.current += Math.hypot(dx, dy)
    if (dragged.current > 6) {
      x.set(x.get() + dx)
      y.set(y.get() + dy)
    }
  }

  const endPointer = (event: React.PointerEvent) => {
    pointers.current.delete(event.pointerId)
    if (pointers.current.size < 2) pinchDistance.current = 0
  }

  useEffect(() => {
    const node = viewportRef.current
    if (!node) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      noteInteraction()
      const box = node.getBoundingClientRect()
      if (event.ctrlKey || event.metaKey) {
        zoomAt(Math.exp(-event.deltaY / 220), event.clientX - box.left, event.clientY - box.top)
      } else {
        x.set(x.get() - event.deltaX)
        y.set(y.get() - event.deltaY)
      }
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => node.removeEventListener('wheel', onWheel)
  }, [noteInteraction, x, y, zoomAt])

  return (
    <div
      ref={viewportRef}
      className="absolute inset-0 touch-none overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onPointerLeave={endPointer}
      /* Tab-key focus can still scroll an overflow-hidden box. Undo it at once:
         the map moves by panning, never by scrolling out from under itself. */
      onScroll={(event) => {
        event.currentTarget.scrollTop = 0
        event.currentTarget.scrollLeft = 0
      }}
      data-drag-guard
    >
      <motion.div
        className="absolute left-0 top-0 origin-top-left"
        style={{ x, y, scale, opacity: ready ? 1 : 0 }}
      >
        <svg
          className="pointer-events-none absolute"
          style={{ left: -SVG_EXTENT / 2, top: -SVG_EXTENT / 2 }}
          width={SVG_EXTENT}
          height={SVG_EXTENT}
          viewBox={`${-SVG_EXTENT / 2} ${-SVG_EXTENT / 2} ${SVG_EXTENT} ${SVG_EXTENT}`}
          aria-hidden="true"
          focusable="false"
        >
          {edges.map((edge) => {
            const from = positionOf(edge.from, phase as never)
            const to = positionOf(edge.to, phase as never)
            const stroke =
              edge.tone === 'mist' ? TOKENS.mist : edge.tone === 'bloom' ? TOKENS.bloom : TOKENS.ink
            const grow = edge.fresh && !reducedMotion
            return (
              <motion.path
                key={edge.id}
                d={edgePath(from, to)}
                fill="none"
                stroke={stroke}
                strokeWidth={edge.tone === 'bloom' ? 4 : 3}
                strokeLinecap="round"
                initial={grow ? { pathLength: 0, opacity: 1, stroke: TOKENS.leaf } : false}
                animate={grow ? { pathLength: 1, opacity: 1, stroke } : { stroke }}
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : {
                        pathLength: { duration: BLOOM_EDGE_MS / 1000, delay: edge.delay / 1000, ease: 'easeOut' },
                        stroke: { duration: 0.5, delay: (edge.delay + BLOOM_EDGE_MS + 400) / 1000 },
                        opacity: { duration: 0.2, delay: edge.delay / 1000 },
                      }
                }
              />
            )
          })}
        </svg>

        {nodes.map((node) => {
          // The edge draws first, then the node lands — 200ms, then 60ms per sibling.
          const delay = bloomBatch.includes(node.id)
            ? BLOOM_EDGE_MS + node.bloomIndex * BLOOM_STAGGER_MS
            : 0
          return renderNode(node, delay)
        })}

        {children}
      </motion.div>
    </div>
  )
})
