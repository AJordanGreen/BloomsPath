import type { TagId } from '../types'
import { findSeed, type SeedOption } from '../data/interests'
import { GEN_LATENCY_CEILING_MS, GEN_LATENCY_MAX_MS, GEN_LATENCY_MIN_MS } from '../config'

/**
 * Stands in for the model call that grows the next layer of the map.
 *
 * The prototype's layers are pre-authored, but the *shape* of the call is real:
 * it is asynchronous, it takes long enough to be felt, and it can only be
 * cancelled by the component that started it. State 2 is built so that the rest
 * of the map stays live while one node is thinking — no overlay, no blocked input.
 */

export interface GeneratedChild {
  id: string
  label: string
  tags: TagId[]
}

export function generationDelay(): number {
  const span = GEN_LATENCY_MAX_MS - GEN_LATENCY_MIN_MS
  return Math.min(GEN_LATENCY_MIN_MS + Math.random() * span, GEN_LATENCY_CEILING_MS)
}

export function childrenFor(nodeId: string): GeneratedChild[] {
  const seed: SeedOption | undefined = findSeed(nodeId.split('/'))
  if (!seed?.children) return []
  return seed.children.map((child) => ({ id: child.id, label: child.label, tags: child.tags }))
}

export function generate(nodeId: string, signal?: { cancelled: boolean }): Promise<GeneratedChild[]> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      if (signal?.cancelled) return
      resolve(childrenFor(nodeId))
    }, generationDelay())
  })
}
