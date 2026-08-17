import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react'
import type { MapState, SessionState } from '../types'
import { initialMapState, mapReducer, type MapAction } from './mapReducer'
import { initialSessionState, sessionReducer, type SessionAction } from './sessionReducer'

interface Announcement {
  id: number
  text: string
}

interface SessionContextValue {
  map: MapState
  mapDispatch: Dispatch<MapAction>
  session: SessionState
  sessionDispatch: Dispatch<SessionAction>
  /** aria-live: everything that happens on the canvas is said out loud. */
  announce: (text: string) => void
  announcement: Announcement
  /** Any sign of life from Eric. Resets stall detection. */
  noteInteraction: () => void
  lastInteractionAt: React.MutableRefObject<number>
  interactionTick: number
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [map, mapDispatch] = useReducer(mapReducer, undefined, initialMapState)
  const [session, sessionDispatch] = useReducer(sessionReducer, undefined, initialSessionState)
  const [announcement, setAnnouncement] = useState<Announcement>({ id: 0, text: '' })
  const [interactionTick, setInteractionTick] = useState(0)
  const lastInteractionAt = useRef(Date.now())

  const announce = useCallback((text: string) => {
    setAnnouncement((prev) => ({ id: prev.id + 1, text }))
  }, [])

  const noteInteraction = useCallback(() => {
    lastInteractionAt.current = Date.now()
    setInteractionTick((n) => n + 1)
  }, [])

  /**
   * Nothing is stored, so a closed tab is a lost session. The browser's own
   * confirm dialog is the one thing that can interrupt that, and it costs
   * nothing when there is no work to lose.
   *
   * This is the mitigation for choosing file-based saving over device storage:
   * the trade was a frustration risk in exchange for not leaving one student's
   * words on a shared machine for the next student to find.
   */
  useEffect(() => {
    const hasWork = map.order.some((id) => map.nodes[id]?.selected || map.nodes[id]?.loved)
    if (!hasWork) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [map])

  // Any pointer or key anywhere counts as Eric still being here.
  useEffect(() => {
    const handler = () => noteInteraction()
    window.addEventListener('pointerdown', handler, { passive: true })
    window.addEventListener('keydown', handler)
    window.addEventListener('wheel', handler, { passive: true })
    return () => {
      window.removeEventListener('pointerdown', handler)
      window.removeEventListener('keydown', handler)
      window.removeEventListener('wheel', handler)
    }
  }, [noteInteraction])

  const value = useMemo<SessionContextValue>(
    () => ({
      map,
      mapDispatch,
      session,
      sessionDispatch,
      announce,
      announcement,
      noteInteraction,
      lastInteractionAt,
      interactionTick,
    }),
    [map, session, announce, announcement, noteInteraction, interactionTick],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error('useSession must be used inside SessionProvider')
  return value
}
