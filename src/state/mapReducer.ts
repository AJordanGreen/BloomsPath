import type { MapNode, MapState, Phase, Point, PosGroup, TagId } from '../types'
import type { Direction } from '../data/directions'
import { INTERESTS } from '../data/interests'
import { directionSize, fanChildren, fieldLayout, NODE_SIZE, rimLayout, seedRing, visionLayout } from '../engine/layout'

export const ROOT_ID = 'root'
export const THEME_ID = 'theme'
export const MAX_DEPTH = 3

export function posGroupFor(phase: Phase): PosGroup {
  if (phase === 'field') return 'field'
  if (phase === 'vision') return 'vision'
  return 'tree'
}

export function positionOf(node: MapNode, phase: Phase): Point {
  const group = posGroupFor(phase)
  return node.pos[group] ?? node.pos.tree ?? { x: 0, y: 0 }
}

export type MapAction =
  | { type: 'init'; narrow: boolean }
  | { type: 'toggle-select'; id: string }
  | { type: 'generate-start'; id: string }
  | { type: 'generate-commit'; id: string; children: { id: string; label: string; tags: TagId[] }[] }
  | { type: 'phase'; phase: Phase }
  | { type: 'build-field'; directions: Direction[] }
  | { type: 'toggle-love'; id: string }
  | { type: 'toggle-reject'; id: string }
  | { type: 'build-vision'; label: string }
  | { type: 'restore'; map: MapState }

function makeNode(partial: Partial<MapNode> & Pick<MapNode, 'id' | 'kind' | 'label'>): MapNode {
  return {
    parentId: null,
    detail: undefined,
    depth: 0,
    tags: [],
    selected: false,
    loved: false,
    rejected: false,
    expanded: false,
    generating: false,
    childIds: [],
    pos: {},
    bloomIndex: 0,
    ...partial,
  }
}

export function initialMapState(): MapState {
  return {
    nodes: {},
    order: [],
    rootId: ROOT_ID,
    phase: 'setup',
    bloomBatch: [],
    fieldIds: [],
    moveCount: 0,
    fieldBuilt: false,
    narrow: false,
  }
}

/** Everything Eric has actually marked, in the order it appears on the map. */
export function selectedNodes(state: MapState): MapNode[] {
  return state.order
    .map((id) => state.nodes[id])
    .filter((n) => n.selected && (n.kind === 'interest' || n.kind === 'sub'))
}

export function directionNodes(state: MapState): MapNode[] {
  return state.order.map((id) => state.nodes[id]).filter((n) => n.kind === 'direction')
}

export function lovedNodes(state: MapState): MapNode[] {
  return directionNodes(state).filter((n) => n.loved)
}

export function rejectedNodes(state: MapState): MapNode[] {
  return directionNodes(state).filter((n) => n.rejected)
}

/** Which nodes are on the canvas right now. Phase decides; state is never thrown away. */
export function visibleNodes(state: MapState): MapNode[] {
  const all = state.order.map((id) => state.nodes[id])
  switch (state.phase) {
    case 'seed':
      return all.filter((n) => n.kind === 'root' || n.kind === 'interest')
    case 'expand':
      return all.filter((n) => n.kind === 'root' || n.kind === 'interest' || n.kind === 'sub')
    case 'field':
      // Membership, not existence: a direction dropped from a rebuilt field keeps
      // its node (and its heart) but must not be on screen.
      return all.filter(
        (n) =>
          (n.kind === 'direction' && state.fieldIds.includes(n.id)) ||
          ((n.kind === 'interest' || n.kind === 'sub') && n.selected),
      )
    case 'vision':
      return all.filter((n) => n.kind === 'theme' || (n.kind === 'direction' && n.loved))
    default:
      return []
  }
}

export function hasDepth(state: MapState, depth: number): boolean {
  return state.order.some((id) => state.nodes[id].depth === depth && state.nodes[id].kind === 'sub')
}

function boxesFor(state: MapState): { x: number; y: number; w: number; h: number }[] {
  return state.order
    .map((id) => state.nodes[id])
    .filter((n) => n.pos.tree)
    .map((n) => ({ ...(n.pos.tree as Point), ...NODE_SIZE[n.kind] }))
}

export function mapReducer(state: MapState, action: MapAction): MapState {
  switch (action.type) {
    case 'init': {
      if (state.order.length > 0) return state
      const ring = seedRing(INTERESTS.length, action.narrow)
      const root = makeNode({
        id: ROOT_ID,
        kind: 'root',
        label: 'Eric',
        pos: { tree: { x: 0, y: 0 } },
      })
      const nodes: Record<string, MapNode> = { [ROOT_ID]: root }
      const order = [ROOT_ID]

      INTERESTS.forEach((seed, i) => {
        nodes[seed.id] = makeNode({
          id: seed.id,
          parentId: ROOT_ID,
          kind: 'interest',
          label: seed.label,
          depth: 1,
          tags: seed.tags,
          pos: { tree: ring[i] },
          bloomIndex: i,
        })
        order.push(seed.id)
        root.childIds.push(seed.id)
      })

      // The seed ring is built up front, but the phase stays on setup: State 0
      // is a decision, not a splash screen, and nothing starts before it is made.
      return { ...state, nodes, order, narrow: action.narrow, bloomBatch: INTERESTS.map((s) => s.id) }
    }

    case 'toggle-select': {
      const node = state.nodes[action.id]
      if (!node) return state
      return {
        ...state,
        nodes: { ...state.nodes, [node.id]: { ...node, selected: !node.selected } },
      }
    }

    case 'generate-start': {
      const node = state.nodes[action.id]
      if (!node || node.expanded || node.generating || node.depth >= MAX_DEPTH) return state
      return {
        ...state,
        nodes: { ...state.nodes, [node.id]: { ...node, generating: true, selected: true } },
      }
    }

    case 'generate-commit': {
      const parent = state.nodes[action.id]
      if (!parent || parent.expanded) return state

      const grandparent = parent.parentId ? state.nodes[parent.parentId] : null
      const points = fanChildren(
        parent.pos.tree ?? { x: 0, y: 0 },
        grandparent?.pos.tree ?? null,
        action.children.length,
        'sub',
        boxesFor(state),
        state.narrow,
      )

      const nodes = { ...state.nodes }
      const order = [...state.order]
      const childIds: string[] = []

      action.children.forEach((child, i) => {
        const id = parent.id === ROOT_ID ? child.id : `${parent.id}/${child.id}`
        nodes[id] = makeNode({
          id,
          parentId: parent.id,
          kind: 'sub',
          label: child.label,
          depth: parent.depth + 1,
          tags: child.tags,
          pos: { tree: points[i] },
          bloomIndex: i,
        })
        order.push(id)
        childIds.push(id)
      })

      nodes[parent.id] = { ...parent, generating: false, expanded: true, childIds }
      return { ...state, nodes, order, bloomBatch: childIds, moveCount: state.moveCount + 1 }
    }

    case 'phase':
      return { ...state, phase: action.phase }

    case 'restore':
      // Nothing is merged. A half-restored map is worse than none, because
      // nobody can see which half is missing.
      return { ...action.map, bloomBatch: [] }

    case 'build-field': {
      const nodes = { ...state.nodes }
      const order = [...state.order]

      // Directions get their own layout group. Nothing in the tree is touched.
      const points = fieldLayout(action.directions.length, state.narrow)
      action.directions.forEach((direction, i) => {
        const id = `dir:${direction.id}`
        const existing = nodes[id]
        nodes[id] = makeNode({
          ...(existing ?? {}),
          id,
          parentId: null,
          kind: 'direction',
          label: direction.label,
          detail: direction.detail,
          depth: 0,
          tags: direction.tags,
          loved: existing?.loved ?? false,
          pos: { ...(existing?.pos ?? {}), field: points[i] },
          bloomIndex: i,
        })
        if (!order.includes(id)) order.push(id)
      })

      // Eric's own picks drift out to the rim.
      const picks = order.map((id) => nodes[id]).filter((n) => n.selected && (n.kind === 'interest' || n.kind === 'sub'))
      const card = directionSize(state.narrow)
      const extent = {
        w: Math.max(...points.map((p) => Math.abs(p.x))) * 2 + card.w,
        h: Math.max(...points.map((p) => Math.abs(p.y))) * 2 + card.h,
      }
      const rim = rimLayout(picks.length, state.narrow, extent)
      picks.forEach((pick, i) => {
        nodes[pick.id] = { ...nodes[pick.id], pos: { ...nodes[pick.id].pos, field: rim[i] } }
      })

      return {
        ...state,
        nodes,
        order,
        phase: 'field',
        fieldBuilt: true,
        fieldIds: action.directions.map((d) => `dir:${d.id}`),
        bloomBatch: action.directions.map((d) => `dir:${d.id}`),
        moveCount: state.moveCount + 1,
      }
    }

    case 'toggle-love': {
      const node = state.nodes[action.id]
      if (!node || node.kind !== 'direction') return state
      // The two moves are exclusive but neither is a mode: pressing one clears
      // the other, and pressing the same one again clears it. Both are always
      // reversible, and the product never does the clearing on its own.
      return {
        ...state,
        nodes: { ...state.nodes, [node.id]: { ...node, loved: !node.loved, rejected: false } },
      }
    }

    case 'toggle-reject': {
      const node = state.nodes[action.id]
      if (!node || node.kind !== 'direction') return state
      return {
        ...state,
        nodes: { ...state.nodes, [node.id]: { ...node, rejected: !node.rejected, loved: false } },
      }
    }

    case 'build-vision': {
      const loved = lovedNodes(state)
      const points = visionLayout(loved.length, state.narrow)
      const nodes = { ...state.nodes }
      const order = [...state.order]

      nodes[THEME_ID] = makeNode({
        ...(nodes[THEME_ID] ?? {}),
        id: THEME_ID,
        kind: 'theme',
        label: action.label,
        pos: { vision: { x: 0, y: 0 } },
      })
      if (!order.includes(THEME_ID)) order.push(THEME_ID)

      loved.forEach((node, i) => {
        nodes[node.id] = { ...nodes[node.id], parentId: THEME_ID, pos: { ...nodes[node.id].pos, vision: points[i] } }
      })
      nodes[THEME_ID] = { ...nodes[THEME_ID], childIds: loved.map((n) => n.id) }

      return { ...state, nodes, order, phase: 'vision', bloomBatch: [THEME_ID, ...loved.map((n) => n.id)] }
    }

    default:
      return state
  }
}
