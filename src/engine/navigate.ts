import type { MapNode, MapState, Phase } from '../types'
import { positionOf, ROOT_ID } from '../state/mapReducer'

/**
 * Keyboard movement around the map.
 *
 * In the tree states the arrows follow the branches — up is the node this one
 * grew out of, down is inside it, left and right are its neighbours. That is
 * deterministic and it is teachable in one sentence, which matters more here
 * than matching what the eye sees.
 *
 * In the field there is no tree, so the arrows move the way the eye moves:
 * to the nearest card in the direction pressed.
 */

export type ArrowKey = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'

export function treeNeighbor(map: MapState, currentId: string, key: ArrowKey): string | null {
  const node = map.nodes[currentId]
  if (!node) return null

  if (key === 'ArrowUp') return node.parentId
  if (key === 'ArrowDown') return node.childIds[0] ?? null

  const parent = node.parentId ? map.nodes[node.parentId] : null
  const siblings = parent ? parent.childIds : [ROOT_ID]
  if (siblings.length <= 1) return null
  const index = siblings.indexOf(currentId)
  if (index === -1) return null
  const step = key === 'ArrowRight' ? 1 : -1
  return siblings[(index + step + siblings.length) % siblings.length]
}

export function spatialNeighbor(
  nodes: MapNode[],
  currentId: string,
  key: ArrowKey,
  phase: Phase,
): string | null {
  const current = nodes.find((n) => n.id === currentId)
  if (!current) return null
  const from = positionOf(current, phase)

  const wants = (dx: number, dy: number) => {
    switch (key) {
      case 'ArrowRight':
        return dx > Math.abs(dy)
      case 'ArrowLeft':
        return -dx > Math.abs(dy)
      case 'ArrowDown':
        return dy > Math.abs(dx)
      case 'ArrowUp':
        return -dy > Math.abs(dx)
    }
  }

  let best: { id: string; distance: number } | null = null
  for (const candidate of nodes) {
    if (candidate.id === currentId) continue
    const to = positionOf(candidate, phase)
    const dx = to.x - from.x
    const dy = to.y - from.y
    if (!wants(dx, dy)) continue
    const distance = Math.hypot(dx, dy)
    if (!best || distance < best.distance) best = { id: candidate.id, distance }
  }
  return best?.id ?? null
}

/**
 * `preventScroll` matters more here than it looks. The canvas is an
 * overflow-hidden box, and the browser's own "scroll the focused thing into
 * view" will happily scroll it — which slides the entire map sideways under
 * everything else, permanently, with no scrollbar to show it happened. The map
 * is brought to the node by panning instead.
 */
export function focusNode(id: string): boolean {
  const element = document.getElementById(`node-${id}`)
  if (!element) return false
  element.focus({ preventScroll: true })
  return true
}

export function focusedNodeId(): string | null {
  const active = document.activeElement as HTMLElement | null
  return active?.dataset.nodeId ?? null
}
