/** The whole product's vocabulary of meaning. Tags are how interests, directions,
 *  the validator and the comprehension check all talk to each other. */
export type TagId =
  | 'movies'
  | 'people'
  | 'talking'
  | 'helping'
  | 'animals'
  | 'music'
  | 'food'
  | 'tech'
  | 'creative'
  | 'hands-on'
  | 'team'
  | 'alone'
  | 'indoors'
  | 'outdoors'
  | 'calm'
  | 'busy'
  | 'loud'
  | 'active'
  | 'still'
  | 'routine'
  | 'variety'

export type NodeKind = 'root' | 'interest' | 'sub' | 'direction' | 'theme'

export type Phase = 'setup' | 'seed' | 'expand' | 'field' | 'vision'

export interface Point {
  x: number
  y: number
}

/** Which layout a node is using. Phases map onto these; positions never overwrite. */
export type PosGroup = 'tree' | 'field' | 'vision'

export interface MapNode {
  id: string
  parentId: string | null
  kind: NodeKind
  label: string
  /** Directions only: one sentence of what it actually looks like day to day. */
  detail?: string
  depth: number
  tags: TagId[]
  selected: boolean
  /** Directions only. The only state `--bloom` is ever allowed to describe. */
  loved: boolean
  /**
   * Directions only. Saying no is the strongest self-advocacy move this
   * population has and the cheapest one for them to make — and v1 could only
   * record likes, so a field where everything was loved was a collection rather
   * than a choice. It is stored beside `loved`, not derived from its absence:
   * "not yet answered" and "answered no" are different facts about him.
   */
  rejected: boolean
  expanded: boolean
  generating: boolean
  childIds: string[]
  /**
   * Map space, root at (0,0). One position per layout group, each assigned once.
   * Going back never recomputes anything — it just reads the other group again.
   */
  pos: Partial<Record<PosGroup, Point>>
  /** Index within its bloom batch — drives the 60ms stagger. */
  bloomIndex: number
}

export interface MapState {
  nodes: Record<string, MapNode>
  /** Stable DOM order, so the tab sequence never reshuffles under Eric. */
  order: string[]
  rootId: string
  phase: Phase
  /**
   * The ids that arrived together in the most recent bloom. This is what drives
   * the stagger, and it lives in state on purpose: deriving "is this node new?"
   * from a ref mutated during render is not safe under React's double-invoked
   * renders, and the failure is silent — every delay quietly collapses to zero
   * and the bloom arrives all at once.
   */
  bloomBatch: string[]
  /**
   * The direction ids in the field *as it stands now*.
   *
   * Rebuilding the field used to add to it rather than replace it, so ideas the
   * validator had just held back stayed on screen underneath the new ones — the
   * exact harm §6.2 exists to prevent, with the support view recording a field
   * Eric was never shown. The nodes themselves are kept (a heart must survive
   * leaving and returning); only membership is replaced.
   */
  fieldIds: string[]
  /** Support view only. Eric is never shown a count of anything. */
  moveCount: number
  fieldBuilt: boolean
  narrow: boolean
}

/** 1 = review before Eric sees. 2 = Eric sees first, talk after. 3 = Eric on his own. */
export type SupportLevel = 1 | 2 | 3

export interface ExcitementRecord {
  id: string
  directionId: string
  directionLabel: string
  statement: string
  /** 'aligned' | 'unclear' | 'mismatch' — see engine/checkComprehension.ts */
  verdict: ComprehensionVerdict
  reflection?: string
  /** What Eric did when the product reflected back at him. */
  response?: 'kept-looking' | 'kept-it' | 'asked-support'
  at: number
}

export type ComprehensionVerdict = 'aligned' | 'unclear' | 'mismatch'

export interface ComprehensionResult {
  verdict: ComprehensionVerdict
  /** The tag Eric's words pointed at that the direction does not have. */
  statedTag?: TagId
  reflection?: string
}

export interface HeldBackRecord {
  directionId: string
  directionLabel: string
  reason: string
  contradicts: TagId
  againstInterest: string
  at: number
}

export type SupportCommentTag = 'missing' | 'off' | 'other'

export interface SupportComment {
  id: string
  /** Required. The structured tag is what makes omission measurable. */
  tag: SupportCommentTag
  /** Optional free note. */
  note: string
  /** Optional: which interest the comment is about. */
  aboutNodeId?: string
  at: number
}

export interface SessionState {
  supportLevel: SupportLevel | null
  supportPersonName: string
  approved: boolean
  approvedAt: number | null
  /** Set when the field has finished generating, even if Eric is still waiting on review. */
  fieldReady: boolean
  fieldShown: string[]
  excitement: ExcitementRecord[]
  heldBack: HeldBackRecord[]
  comments: SupportComment[]
  startedAt: number
}
