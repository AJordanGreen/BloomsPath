import type { MapNode, NodeKind } from '../types'

/**
 * Positions in map space. The root sits at (0, 0).
 *
 * The rule this file exists to enforce: **a node's position is assigned once and
 * never changes while the phase is unchanged.** Nothing already on screen moves
 * because something new arrived. A map that rearranges itself under someone who
 * is reaching for a node is a map that punishes them for being slow.
 *
 * New children are placed on a fan out from their parent, at a distance chosen so
 * siblings cannot collide by construction. If a new node would land on an existing
 * one from another branch, only the *new* node is pushed further out.
 */

export const NODE_SIZE: Record<NodeKind, { w: number; h: number }> = {
  root: { w: 128, h: 128 },
  interest: { w: 176, h: 88 },
  sub: { w: 168, h: 84 },
  direction: { w: 320, h: 208 },
  theme: { w: 264, h: 132 },
}

/**
 * A direction card is wide and short on a laptop, narrow and tall on a phone —
 * so that in both cases the text inside it is at its real size. The field is the
 * one surface in this product Eric has to *read*, so it never gets scaled down
 * to make a layout work.
 */
export function directionSize(narrow: boolean) {
  return narrow ? { w: 264, h: 248 } : NODE_SIZE.direction
}

/** Directions shrink to a label in State 4 — the shape has to read as one thing. */
export const VISION_DIRECTION_SIZE = { w: 244, h: 88 }

export function sizeOf(node: Pick<MapNode, 'kind'>, phase?: string, narrow = false) {
  if (node.kind === 'direction') {
    return phase === 'vision' ? VISION_DIRECTION_SIZE : directionSize(narrow)
  }
  return NODE_SIZE[node.kind]
}

interface Geometry {
  /** The seed ring is an ellipse: screens are wider than they are tall, and so is this. */
  seedRx: number
  seedRy: number
  fanStep: number
  minChord: number
  fieldColumns: number
  fieldGap: number
}

export function geometry(narrow: boolean): Geometry {
  return narrow
    ? // Portrait: keep the ring narrow so exploring a phone is mostly a
      // thumb moving up and down, not sideways hunting.
      { seedRx: 108, seedRy: 268, fanStep: (40 * Math.PI) / 180, minChord: 202, fieldColumns: 1, fieldGap: 32 }
    : { seedRx: 390, seedRy: 215, fanStep: (30 * Math.PI) / 180, minChord: 204, fieldColumns: 3, fieldGap: 40 }
}

export interface Point {
  x: number
  y: number
}

interface Box extends Point {
  w: number
  h: number
}

const PAD = 26

function overlaps(a: Box, b: Box): boolean {
  return (
    Math.abs(a.x - b.x) < (a.w + b.w) / 2 + PAD && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + PAD
  )
}

/** The seed ring: interests evenly around Eric, first one straight up. */
export function seedRing(count: number, narrow: boolean): Point[] {
  const { seedRx, seedRy } = geometry(narrow)
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count
    return { x: Math.cos(angle) * seedRx, y: Math.sin(angle) * seedRy }
  })
}

/**
 * Place `count` children on a fan pointing away from the parent.
 * `occupied` is every box already on the canvas — read only, never rewritten.
 */
export function fanChildren(
  parent: Point,
  grandparent: Point | null,
  count: number,
  childKind: NodeKind,
  occupied: Box[],
  narrow: boolean,
): Point[] {
  const { fanStep, minChord } = geometry(narrow)
  const size = NODE_SIZE[childKind]

  const from = grandparent ?? { x: 0, y: 0 }
  let outward = Math.atan2(parent.y - from.y, parent.x - from.x)
  if (!Number.isFinite(outward) || (parent.x === from.x && parent.y === from.y)) outward = -Math.PI / 2

  // Distance chosen so that adjacent siblings clear each other by construction.
  const baseDistance = count > 1 ? Math.max(280, minChord / (2 * Math.sin(fanStep / 2))) : 320

  const placed: Box[] = []
  const points: Point[] = []

  for (let i = 0; i < count; i++) {
    const offset = (i - (count - 1) / 2) * fanStep
    const angle = outward + offset
    let distance = baseDistance
    let point: Point = { x: 0, y: 0 }

    for (let attempt = 0; attempt < 24; attempt++) {
      point = {
        x: parent.x + Math.cos(angle) * distance,
        y: parent.y + Math.sin(angle) * distance,
      }
      const box: Box = { ...point, w: size.w, h: size.h }
      const clash = [...occupied, ...placed].some((other) => overlaps(box, other))
      if (!clash) break
      distance += 64
    }

    placed.push({ ...point, w: size.w, h: size.h })
    points.push(point)
  }

  return points
}

/** State 3: the field blooms in the middle, Eric's picks drift to the edges. */
export function fieldLayout(count: number, narrow: boolean): Point[] {
  const { fieldColumns, fieldGap } = geometry(narrow)
  const { w, h } = directionSize(narrow)
  const columns = narrow ? 1 : Math.min(fieldColumns, Math.max(2, Math.ceil(count / 2)))
  const rows = Math.ceil(count / columns)
  const stepX = w + fieldGap
  const stepY = h + fieldGap

  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns)
    const col = i % columns
    const itemsInRow = Math.min(columns, count - row * columns)
    const rowWidth = (itemsInRow - 1) * stepX
    return {
      x: col * stepX - rowWidth / 2,
      y: row * stepY - ((rows - 1) * stepY) / 2,
    }
  })
}

/** Where Eric's own picks go once the field takes the middle: out to the rim. */
export function rimLayout(count: number, narrow: boolean, fieldExtent: { w: number; h: number }): Point[] {
  // On a phone the field is one column, and its "rim" above the first card is
  // exactly where the headline lives. So the picks gather underneath instead —
  // same idea, they step back and the field takes the middle.
  if (narrow) {
    const columns = 2
    const stepX = NODE_SIZE.sub.w + 24
    const stepY = NODE_SIZE.sub.h + 24
    const top = fieldExtent.h / 2 + 150
    return Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / columns)
      const inRow = Math.min(columns, count - row * columns)
      return { x: (i % columns) * stepX - ((inRow - 1) * stepX) / 2, y: top + row * stepY }
    })
  }
  const rx = fieldExtent.w / 2 + 260
  const ry = fieldExtent.h / 2 + 200
  return Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / Math.max(count, 1)
    return { x: Math.cos(angle) * rx, y: Math.sin(angle) * ry }
  })
}

/** State 4: loved directions pull in around one theme. */
export function visionLayout(count: number, narrow: boolean): Point[] {
  if (narrow) {
    const step = VISION_DIRECTION_SIZE.h + 34
    const top = NODE_SIZE.theme.h / 2 + 90
    return Array.from({ length: count }, (_, i) => ({ x: 0, y: top + i * step }))
  }
  /**
   * Wide and shallow, not a big circle. Screens have far more width than height,
   * and this state has to read at full size on a laptop — an overview Eric has to
   * squint at would be the one state that tells him what he built and then makes
   * him unable to read it.
   */
  const RX = 420
  const RY = 180

  if (count === 1) return [{ x: 0, y: -RY }]

  // Up to five gather in a ring around the middle.
  if (count <= 5) {
    return Array.from({ length: count }, (_, i) => {
      const angle = -Math.PI / 2 + (i * 2 * Math.PI) / count
      return { x: Math.cos(angle) * RX, y: Math.sin(angle) * RY }
    })
  }

  // More than five: two rows, above and below, so the shape stays inside a screen.
  const perRow = Math.ceil(count / 2)
  const stepX = VISION_DIRECTION_SIZE.w + 40
  return Array.from({ length: count }, (_, i) => {
    const row = i < perRow ? 0 : 1
    const indexInRow = row === 0 ? i : i - perRow
    const inRow = row === 0 ? perRow : count - perRow
    return { x: indexInRow * stepX - ((inRow - 1) * stepX) / 2, y: row === 0 ? -RY : RY }
  })
}

/** Bounding box of a set of placed boxes, in map space, padded. */
export function boundsOf(items: { point: Point; size: { w: number; h: number } }[], pad = 90) {
  if (items.length === 0) return { minX: -200, minY: -200, maxX: 200, maxY: 200 }
  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  for (const { point, size } of items) {
    minX = Math.min(minX, point.x - size.w / 2 - pad)
    minY = Math.min(minY, point.y - size.h / 2 - pad)
    maxX = Math.max(maxX, point.x + size.w / 2 + pad)
    maxY = Math.max(maxY, point.y + size.h / 2 + pad)
  }
  return { minX, minY, maxX, maxY }
}

/** A gentle branch, not a wire. Slight bow so the map reads as grown, not drawn. */
export function edgePath(a: Point, b: Point): string {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy) || 1
  const bow = Math.min(length * 0.09, 42)
  const mx = (a.x + b.x) / 2 - (dy / length) * bow
  const my = (a.y + b.y) / 2 + (dx / length) * bow
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`
}
