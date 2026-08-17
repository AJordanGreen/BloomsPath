import type {
  ExcitementRecord,
  HeldBackRecord,
  SessionState,
  SupportComment,
  SupportCommentTag,
  SupportLevel,
} from '../types'

export function initialSessionState(): SessionState {
  return {
    supportLevel: null,
    supportPersonName: 'Sam',
    approved: false,
    approvedAt: null,
    fieldReady: false,
    fieldShown: [],
    excitement: [],
    heldBack: [],
    comments: [],
    startedAt: Date.now(),
  }
}

export type SessionAction =
  | { type: 'set-level'; level: SupportLevel }
  | { type: 'set-name'; name: string }
  | { type: 'approve' }
  | { type: 'field-ready'; shown: string[]; heldBack: HeldBackRecord[] }
  | { type: 'excitement'; record: ExcitementRecord }
  | { type: 'excitement-response'; id: string; response: ExcitementRecord['response'] }
  | { type: 'comment'; tag: SupportCommentTag; note: string; aboutNodeId?: string }
  | { type: 'restore'; session: SessionState }

export function sessionReducer(state: SessionState, action: SessionAction): SessionState {
  switch (action.type) {
    case 'restore':
      return { ...action.session }

    case 'set-level':
      return { ...state, supportLevel: action.level }

    case 'set-name':
      return { ...state, supportPersonName: action.name.trim() || 'your support person' }

    case 'approve':
      return state.approved ? state : { ...state, approved: true, approvedAt: Date.now() }

    case 'field-ready':
      return { ...state, fieldReady: true, fieldShown: action.shown, heldBack: action.heldBack }

    case 'excitement':
      return { ...state, excitement: [...state.excitement, action.record] }

    case 'excitement-response':
      return {
        ...state,
        excitement: state.excitement.map((record) =>
          record.id === action.id ? { ...record, response: action.response } : record,
        ),
      }

    case 'comment': {
      const comment: SupportComment = {
        id: `c${state.comments.length + 1}`,
        tag: action.tag,
        note: action.note,
        aboutNodeId: action.aboutNodeId,
        at: Date.now(),
      }
      return { ...state, comments: [...state.comments, comment] }
    }

    default:
      return state
  }
}

/** 6.5 — does State 3 have to wait for a human? */
export function fieldIsGated(state: SessionState): boolean {
  return state.supportLevel === 1 && !state.approved
}
