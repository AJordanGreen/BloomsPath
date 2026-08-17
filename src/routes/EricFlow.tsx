import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { ComprehensionResult, MapNode, Phase } from '../types'
import { DIRECTION_BY_ID, type Direction } from '../data/directions'
import { BLOOM_STAGGER_MS, FIELD_BUILD_MS, SPRING, TAP_GUARD_MS } from '../config'
import { checkComprehension } from '../engine/checkComprehension'
import { generate } from '../engine/generate'
import { validateField } from '../engine/validateField'
import { parseSessionFile } from '../engine/sessionFile'
import { themeLabel, visionSentence } from '../engine/theme'
import { focusedNodeId, focusNode, spatialNeighbor, treeNeighbor, type ArrowKey } from '../engine/navigate'
import { positionOf, ROOT_ID, hasDepth, lovedNodes, rejectedNodes, selectedNodes, visibleNodes } from '../state/mapReducer'
import { fieldIsGated } from '../state/sessionReducer'
import { useSession } from '../state/SessionContext'
import { useQuietMotion } from '../hooks/useQuietMotion'
import { useStallTimer } from '../hooks/useStallTimer'
import { MapCanvas, type CanvasHandle } from '../components/MapCanvas'
import { MapNodeButton } from '../components/MapNodeButton'
import { DirectionCard } from '../components/DirectionCard'
import { FieldCard, FieldList } from '../components/FieldList'
import { ExcitementPrompt } from '../components/ExcitementPrompt'
import { CanvasControls } from '../components/CanvasControls'
import { StallCard } from '../components/StallCard'
import { FieldLoading } from '../components/FieldLoading'
import { WaitingForSupport } from '../components/WaitingForSupport'
import { SupportSetup } from '../components/SupportSetup'
import { LiveRegion } from '../components/LiveRegion'
import { BackArrow } from '../components/icons'

/** Words on every control, never icon-only (H:67). */
function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Go back one step. Nothing you picked goes away."
      className="pointer-events-auto flex min-h-tap-lg shrink-0 items-center gap-2 rounded-full border-[3px] border-ink bg-cloud px-5 font-body text-base font-bold text-ink shadow-node active:translate-y-[2px]"
    >
      <BackArrow />
      Back
    </button>
  )
}

const HEADLINES: Record<Phase, { title: string; sub?: string }> = {
  setup: { title: '' },
  seed: { title: 'Eric, tap anything that sounds like you.' },
  expand: { title: 'Eric, tap a circle to see what is inside.' },
  field: {
    title: 'Eric, here are some ideas.',
    sub: 'They come from what you picked. Say yes to any you like.',
  },
  vision: { title: 'Eric, here’s what you built.' },
}

export function EricFlow() {
  const { map, mapDispatch, session, sessionDispatch, announce, announcement, noteInteraction } = useSession()
  const reduced = useQuietMotion()
  const canvas = useRef<CanvasHandle>(null)

  const [building, setBuilding] = useState(false)
  const [promptFor, setPromptFor] = useState<string | null>(null)
  const [lastRecordId, setLastRecordId] = useState<string | null>(null)
  const [hintId, setHintId] = useState<string | null>(null)
  const [hintPrimary, setHintPrimary] = useState(false)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const lastTap = useRef<{ id: string; at: number }>({ id: '', at: 0 })
  const [openError, setOpenError] = useState<string | null>(null)

  const phase = map.phase
  const gated = fieldIsGated(session)
  const waiting = session.fieldReady && gated && phase !== 'field'

  /* ---------------------------------------------------------------- start up */
  useEffect(() => {
    mapDispatch({ type: 'init', narrow: window.innerWidth < 700 })
  }, [mapDispatch])

  /* ------------------------------------------------- what is on the canvas */
  const nodes = useMemo(() => visibleNodes(map), [map])
  const picks = useMemo(() => selectedNodes(map), [map])
  const loved = useMemo(() => lovedNodes(map), [map])
  const rejected = useMemo(() => rejectedNodes(map), [map])

  const edges = useMemo(() => {
    if (phase === 'field') return []
    if (phase === 'vision') {
      const theme = map.nodes.theme
      if (!theme) return []
      return loved.map((node, i) => ({
        id: `v-${node.id}`,
        from: theme,
        to: node,
        tone: 'bloom' as const,
        delay: i * BLOOM_STAGGER_MS,
        fresh: map.bloomBatch.includes(node.id),
      }))
    }
    return nodes
      .filter((node) => node.parentId && map.nodes[node.parentId])
      .map((node) => {
        const fresh = map.bloomBatch.includes(node.id)
        return {
          id: `e-${node.id}`,
          from: map.nodes[node.parentId as string],
          to: node,
          tone: node.selected ? ('ink' as const) : ('mist' as const),
          delay: fresh ? node.bloomIndex * BLOOM_STAGGER_MS : 0,
          fresh,
        }
      })
  }, [loved, map.bloomBatch, map.nodes, nodes, phase])

  /* --------------------------------------------------------------- actions */
  const clearHint = useCallback(() => {
    setHintId(null)
    setHintPrimary(false)
  }, [])

  const expandNode = useCallback(
    async (node: MapNode) => {
      mapDispatch({ type: 'generate-start', id: node.id })
      announce(`Looking for options inside ${node.label}.`)
      const children = await generate(node.id)
      mapDispatch({ type: 'generate-commit', id: node.id, children })
      announce(
        `${children.length} new options appeared under ${node.label}. Press the down arrow to go into them.`,
      )
      window.setTimeout(() => {
        canvas.current?.panTo([node.id, ...children.map((c) => (node.id === ROOT_ID ? c.id : `${node.id}/${c.id}`))])
      }, 60)
    },
    [announce, mapDispatch],
  )

  const onActivate = useCallback(
    (node: MapNode) => {
      // A repeat press on the same node inside the guard window is the same
      // press. It still counts as him being here — it just must not act twice.
      const now = Date.now()
      const isRepeat = lastTap.current.id === node.id && now - lastTap.current.at < TAP_GUARD_MS
      lastTap.current = { id: node.id, at: now }
      noteInteraction()
      if (isRepeat) return
      clearHint()

      if (node.kind === 'root') {
        canvas.current?.panTo([ROOT_ID], { force: true })
        return
      }

      if (phase === 'seed') {
        mapDispatch({ type: 'toggle-select', id: node.id })
        announce(node.selected ? `${node.label}, not picked.` : `${node.label}, picked.`)
        return
      }

      if (!node.expanded && !node.generating && node.depth < 3) {
        void expandNode(node)
        return
      }

      mapDispatch({ type: 'toggle-select', id: node.id })
      announce(node.selected ? `${node.label}, not picked.` : `${node.label}, picked.`)
    },
    [announce, clearHint, expandNode, mapDispatch, noteInteraction, phase],
  )

  const onLove = useCallback(
    (node: MapNode) => {
      noteInteraction()
      clearHint()
      mapDispatch({ type: 'toggle-love', id: node.id })
      if (node.loved) {
        announce(`Flower taken off ${node.label}.`)
        if (promptFor === node.id) setPromptFor(null)
      } else {
        announce(`${node.label} has a flower on it now.`)
        setPromptFor(node.id)
        // Leave room underneath: the comprehension check opens there. On a phone
        // the card and the check together are taller than the screen, so the
        // check wins the space — it is the part asking him something.
        window.setTimeout(
          () =>
            canvas.current?.panTo([node.id], {
              force: true,
              padBottom: map.narrow ? 460 : 268,
              alignBottom: map.narrow,
            }),
          80,
        )
      }
    },
    [announce, clearHint, map.narrow, mapDispatch, noteInteraction, promptFor],
  )

  const onReject = useCallback(
    (node: MapNode) => {
      noteInteraction()
      clearHint()
      mapDispatch({ type: 'toggle-reject', id: node.id })
      if (promptFor === node.id) setPromptFor(null)
      // Nothing is removed, nothing reorders, no replacement appears. He said no
      // to one thing; the product does not rearrange the world underneath him.
      announce(
        node.rejected
          ? `${node.label} is back to not answered.`
          : `Eric said no to ${node.label}. It is still here. Press it again to change it.`,
      )
    },
    [announce, clearHint, mapDispatch, noteInteraction, promptFor],
  )

  /* ------------------------------------------- 6.2 + the field build (move 8) */
  const buildField = useCallback(() => {
    const selection = picks.map((node) => ({ nodeId: node.id, label: node.label, tags: node.tags }))
    // Anything he said no to is out. Offering it back would be the product not
    // listening, and a "no" that changes nothing is not a move.
    const turnedDown = rejectedNodes(map).map((n) => n.id.replace('dir:', ''))
    const { shown, heldBack } = validateField(selection, Date.now(), turnedDown)
    sessionDispatch({ type: 'field-ready', shown: shown.map((d) => d.id), heldBack })
    return shown
  }, [map, picks, sessionDispatch])

  const showField = useCallback(
    (directions: Direction[]) => {
      mapDispatch({ type: 'build-field', directions })
      announce(
        `Here are ${directions.length} directions that fit what you picked. Tap the flower on any you love.`,
      )
      window.setTimeout(() => canvas.current?.frame(), 120)
    },
    [announce, mapDispatch],
  )

  const onShowMeWhatFits = useCallback(() => {
    noteInteraction()
    clearHint()
    const shown = buildField()

    if (fieldIsGated(session)) return // the waiting screen takes over immediately

    setBuilding(true)
    window.setTimeout(() => {
      setBuilding(false)
      showField(shown)
    }, FIELD_BUILD_MS)
  }, [buildField, clearHint, noteInteraction, session, showField])

  // 6.5: the moment the support person approves, Eric's field is there.
  useEffect(() => {
    if (!session.approved || !session.fieldReady || map.fieldBuilt || phase === 'field') return
    showField(session.fieldShown.map((id) => DIRECTION_BY_ID[id]).filter(Boolean))
  }, [map.fieldBuilt, phase, session.approved, session.fieldReady, session.fieldShown, showField])

  const onMoreIdeas = useCallback(() => {
    noteInteraction()
    clearHint()
    setPromptFor(null)
    const shown = buildField()
    if (shown.length === 0) {
      announce('I do not have different ones to show you.')
      return
    }
    mapDispatch({ type: 'build-field', directions: shown })
    announce(`Here are ${shown.length} different ideas. The ones you said yes to stay.`)
  }, [announce, buildField, clearHint, mapDispatch, noteInteraction])

  const onSeeBigPicture = useCallback(() => {
    noteInteraction()
    clearHint()
    setPromptFor(null)
    mapDispatch({ type: 'build-vision', label: themeLabel(loved) })
    announce(
      loved.length === 1
        ? `${visionSentence(1)} Here it is, with the shape of it around it.`
        : `${visionSentence(loved.length)} Here they are, together.`,
    )
    window.setTimeout(() => canvas.current?.frame(), 140)
  }, [announce, clearHint, loved, mapDispatch, noteInteraction])

  /* ------------------------------------------------------------ 6.1 records */
  const onStatement = useCallback(
    (nodeId: string, statement: string): ComprehensionResult => {
      const direction = DIRECTION_BY_ID[nodeId.replace('dir:', '')]
      const result = checkComprehension(statement, direction)
      const id = `x${session.excitement.length + 1}`
      setLastRecordId(id)
      sessionDispatch({
        type: 'excitement',
        record: {
          id,
          directionId: direction.id,
          directionLabel: direction.label,
          statement,
          verdict: result.verdict,
          reflection: result.reflection,
          at: Date.now(),
        },
      })
      return result
    },
    [session.excitement.length, sessionDispatch],
  )

  /* ------------------------------------------------------- 6.3 stall detection */
  const stallActive = (phase === 'seed' || phase === 'expand' || phase === 'field') && !building && !waiting
  const stall = useStallTimer(stallActive)

  const nextThingToDo = useCallback((): { id?: string; primary?: boolean } => {
    if (phase === 'seed') {
      if (picks.length >= 2) return { primary: true }
      const target = nodes.find((n) => n.kind === 'interest' && !n.selected)
      return { id: target?.id }
    }
    if (phase === 'expand') {
      if (hasDepth(map, 3)) return { primary: true }
      const target = nodes.find((n) => n.selected && !n.expanded && n.depth < 3)
      return { id: target?.id ?? nodes.find((n) => n.kind === 'interest' && !n.expanded)?.id }
    }
    if (phase === 'field') {
      if (loved.length >= 1) return { primary: true }
      return { id: nodes.find((n) => n.kind === 'direction')?.id }
    }
    return {}
  }, [loved.length, map, nodes, phase, picks.length])

  const onShowMe = useCallback(() => {
    stall.dismiss('acted')
    const target = nextThingToDo()
    if (target.primary) {
      setHintPrimary(true)
      primaryRef.current?.focus({ preventScroll: true })
      announce('The orange button at the bottom is next.')
    } else if (target.id) {
      setHintId(target.id)
      canvas.current?.panTo([target.id], { force: true })
      focusNode(target.id)
      announce('This one is a good next thing to tap.')
    }
    window.setTimeout(clearHint, 6000)
  }, [announce, clearHint, nextThingToDo, stall])

  /**
   * Focus is a movement too. Tab, a screen reader's cursor and a tap all bring
   * the map to the node the same way — the canvas never scrolls itself.
   */
  const onNodeFocus = useCallback((node: MapNode) => {
    noteInteraction()
    canvas.current?.panTo([node.id])
  }, [noteInteraction])

  /* ------------------------------------------------------- keyboard movement */
  const onKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      const currentId = focusedNodeId()
      if (!currentId) return

      if (event.key === 'Escape') {
        const parent = map.nodes[currentId]?.parentId
        if (parent && focusNode(parent)) {
          event.preventDefault()
          canvas.current?.panTo([parent])
        }
        return
      }

      if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return
      const key = event.key as ArrowKey
      const nextId =
        phase === 'field' || phase === 'vision'
          ? spatialNeighbor(nodes, currentId, key, phase)
          : treeNeighbor(map, currentId, key)
      if (nextId && focusNode(nextId)) {
        event.preventDefault()
        canvas.current?.panTo([nextId])
      }
    },
    [map, nodes, phase],
  )

  /* ------------------------------------------------------------- back button */
  const goBack = useCallback(() => {
    noteInteraction()
    clearHint()
    setPromptFor(null)
    const previous: Record<Phase, Phase> = {
      setup: 'setup',
      seed: 'setup',
      expand: 'seed',
      field: 'expand',
      vision: 'field',
    }
    mapDispatch({ type: 'phase', phase: previous[phase] })
    window.setTimeout(() => canvas.current?.frame(), 120)
  }, [clearHint, mapDispatch, noteInteraction, phase])

  /* ------------------------------------------------------------------ render */
  if (phase === 'setup') {
    return (
      <SupportSetup
        level={session.supportLevel}
        supportPersonName={session.supportPersonName}
        reduced={reduced}
        onPick={(level) => sessionDispatch({ type: 'set-level', level })}
        onName={(name) => sessionDispatch({ type: 'set-name', name })}
        onStart={() => mapDispatch({ type: 'phase', phase: 'seed' })}
        openError={openError}
        onOpenFile={async (file) => {
          setOpenError(null)
          const result = parseSessionFile(await file.text())
          if (!result.ok) {
            setOpenError(result.reason)
            return
          }
          // Restore both halves together or neither. Session first, so the
          // support level is in place before the map decides what to render.
          sessionDispatch({ type: 'restore', session: result.session })
          mapDispatch({ type: 'restore', map: result.map })
          announce('Your map is open again. Everything you picked is still here.')
        }}
      />
    )
  }

  /**
   * §6.5's table. Saying yes always wins the --sun, because it is the move that
   * goes forward; "show me other ideas" only takes the band when there is no yes
   * to go forward with. There is never more than one --sun on screen.
   */
  const fieldPrimary =
    loved.length >= 1
      ? { label: 'Show me what I said yes to.', onClick: onSeeBigPicture }
      : rejected.length >= 1
        ? { label: 'Show me other ideas.', onClick: onMoreIdeas }
        : null

  const primary =
    phase === 'seed' && picks.length >= 2
      ? { label: 'Grow the map', onClick: () => { noteInteraction(); clearHint(); mapDispatch({ type: 'phase', phase: 'expand' }); announce('Now tap a circle to see what is inside it.'); window.setTimeout(() => canvas.current?.frame(), 100) } }
      : phase === 'expand' && hasDepth(map, 3)
        ? { label: 'Show me what fits', onClick: onShowMeWhatFits }
        : phase === 'field'
          ? fieldPrimary
          : null

  const promptNode = promptFor ? map.nodes[promptFor] : null
  const promptDirection = promptNode ? DIRECTION_BY_ID[promptNode.id.replace('dir:', '')] : null
  const headline = HEADLINES[phase]
  const overlay = building || waiting

  const trailFor = (node: MapNode): string[] => {
    const trail: string[] = []
    let current: MapNode | undefined = node.parentId ? map.nodes[node.parentId] : undefined
    while (current && current.kind !== 'root') {
      trail.unshift(current.label)
      current = current.parentId ? map.nodes[current.parentId] : undefined
    }
    return trail.length > 0 ? trail : ['Something you picked']
  }

  /**
   * State 3 is a list, not a canvas (§6.5). Everything else is still the one
   * persistent map — the list simply takes over as the interaction surface while
   * the map stays behind it.
   */
  if (phase === 'field' && !overlay) {
    return (
      <main className="relative h-full w-full overflow-hidden bg-sky" onKeyDown={onKeyDown}>
        <FieldList
          headline={headline.title}
          subline={headline.sub ?? ''}
          cards={nodes.filter((n) => n.kind === 'direction')}
          picks={picks}
          reduced={reduced}
          promptFor={promptNode && promptDirection && promptNode.loved ? promptNode.id : null}
          renderPrompt={() =>
            promptNode &&
            promptDirection && (
              <ExcitementPrompt
                key={promptNode.id}
                inFlow
                node={promptNode}
                direction={promptDirection}
                phase={phase}
                narrow={map.narrow}
                reduced={reduced}
                supportLevel={session.supportLevel}
                supportPersonName={session.supportPersonName}
                onStatement={(statement) => onStatement(promptNode.id, statement)}
                onResponse={(response) => {
                  if (lastRecordId) sessionDispatch({ type: 'excitement-response', id: lastRecordId, response })
                }}
                onClose={() => setPromptFor(null)}
              />
            )
          }
          renderCard={(card) => (
            <FieldCard
              node={card}
              reduced={reduced}
              onToggleLove={onLove}
              onToggleReject={onReject}
              onFocus={() => noteInteraction()}
            />
          )}
          footer={
            <>
              {loved.length >= 1 && rejected.length >= 1 && (
                /* Secondary, inside the list, never in the action band: there is
                   only ever one --sun, and going forward owns it. */
                <div className="mt-8">
                  <button type="button" className="btn-quiet" onClick={onMoreIdeas}>
                    Show me other ideas.
                  </button>
                  <p className="mt-2 font-body text-helper text-ink">The ones you said yes to stay.</p>
                </div>
              )}
              {/* §7.4.12. A short field after a rebuild means the pool ran out, and
                  showing four without saying so implies four is all there is. The
                  product says what it does not know, and names a person who can
                  look further. */}
              {map.fieldBuilt && nodes.filter((n) => n.kind === 'direction').length < 6 && (
                <p className="mt-8 max-w-measure font-body text-base text-ink">
                  I only found {nodes.filter((n) => n.kind === 'direction').length} ideas this time.
                  There may be more that I did not think of. {session.supportPersonName} can help you
                  look.
                </p>
              )}
              {rejected.length > 0 && rejected.length === nodes.filter((n) => n.kind === 'direction').length && (
                <p className="mt-8 max-w-measure font-body text-lead text-ink">
                  You said no to all {rejected.length} of them. I can look for different ones.
                </p>
              )}
            </>
          }
        />

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 bg-gradient-to-t from-sky via-sky to-transparent p-5 pt-10 sm:p-6 sm:pt-12">
          <BackButton onClick={goBack} />
          <AnimatePresence>
            {primary && (
              <motion.div
                key={primary.label}
                className="pointer-events-auto"
                initial={reduced ? false : { opacity: 0, scale: 0.85, y: 12 }}
                animate={reduced ? {} : { opacity: 1, scale: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={reduced ? { duration: 0 } : SPRING}
              >
                <button
                  ref={primaryRef}
                  type="button"
                  onClick={primary.onClick}
                  className={`btn-primary ${hintPrimary ? 'animate-hint-pulse' : ''}`}
                >
                  {primary.label}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
          <span className="w-tap-lg shrink-0" aria-hidden="true" />
        </div>

        {stall.showing && (
          <StallCard
            supportPersonName={session.supportPersonName}
            reduced={reduced}
            onShowMe={onShowMe}
            onFine={() => stall.dismiss('fine')}
            onDismiss={() => stall.dismiss('acted')}
          />
        )}
        <LiveRegion text={announcement.text} id={announcement.id} />
      </main>
    )
  }

  return (
    <main className="relative h-full w-full overflow-hidden bg-sky" onKeyDown={onKeyDown}>
      <div className={overlay ? 'invisible' : ''}>
        <MapCanvas
          ref={canvas}
          nodes={nodes}
          phase={phase}
          narrow={map.narrow}
          bloomBatch={map.bloomBatch}
          edges={edges}
          reducedMotion={reduced}
          renderNode={(node, delay) => {
            const parent = node.parentId ? map.nodes[node.parentId] : null
            const origin = parent ? positionOf(parent, phase) : { x: 0, y: 0 }

            if (node.kind === 'direction') {
              return (
                <DirectionCard
                  key={node.id}
                  node={node}
                  phase={phase}
                  narrow={map.narrow}
                  delay={delay}
                  reduced={reduced}
                  raised={promptFor === node.id}
                  onToggleLove={onLove}
                  onFocus={onNodeFocus}
                />
              )
            }

            if (node.kind === 'theme') {
              const point = positionOf(node, phase)
              return (
                <motion.div
                  key={node.id}
                  className="absolute left-0 top-0 flex items-center justify-center rounded-[36px] border-[5px] border-ink bg-cloud px-6 text-center shadow-lift"
                  style={{ width: 264, height: 132, zIndex: 25 }}
                  initial={reduced ? false : { opacity: 0, scale: 0, x: point.x - 132, y: point.y - 66 }}
                  animate={
                    reduced
                      ? { x: point.x - 132, y: point.y - 66 }
                      : { opacity: 1, scale: 1, x: point.x - 132, y: point.y - 66 }
                  }
                  transition={reduced ? { duration: 0 } : { ...SPRING, delay: 0.1 }}
                >
                  <h2 className="font-display text-title font-bold leading-tight text-ink">{node.label}</h2>
                </motion.div>
              )
            }

            return (
              <MapNodeButton
                key={node.id}
                node={node}
                phase={phase}
                delay={delay}
                reduced={reduced}
                hinted={hintId === node.id}
                quiet={phase === 'field'}
                decorative={phase === 'field'}
                origin={origin}
                onActivate={onActivate}
                onFocus={onNodeFocus}
              />
            )
          }}
        >
          {promptNode && promptDirection && promptNode.loved && phase === 'field' && (
            <ExcitementPrompt
              key={promptNode.id}
              node={promptNode}
              direction={promptDirection}
              phase={phase}
              narrow={map.narrow}
              reduced={reduced}
              supportLevel={session.supportLevel}
              supportPersonName={session.supportPersonName}
              onStatement={(statement) => onStatement(promptNode.id, statement)}
              onResponse={(response) => {
                if (lastRecordId) sessionDispatch({ type: 'excitement-response', id: lastRecordId, response })
                if (response === 'kept-looking') window.setTimeout(() => canvas.current?.frame(), 120)
              }}
              onClose={() => setPromptFor(null)}
            />
          )}
        </MapCanvas>

        <CanvasControls
          onFit={() => canvas.current?.frame()}
          onZoomIn={() => canvas.current?.zoomBy(1.25)}
          onZoomOut={() => canvas.current?.zoomBy(0.8)}
        />

        {/* pr leaves the top-right map controls their own room to live in. */}
        <header className="pointer-events-none absolute left-0 right-0 top-0 z-20 px-5 pr-24 pt-5 sm:px-8 sm:pr-28">
          <div className="max-w-measure rounded-3xl bg-sky/90 px-2 py-1">
            <h1 className="font-display text-headline font-bold leading-tight text-ink sm:text-headline-lg">
              {headline.title}
            </h1>
            {headline.sub && <p className="mt-1 font-body text-lead text-ink">{headline.sub}</p>}
          </div>
        </header>

        {phase === 'field' && (
          <p className="sr-only">
            Things you picked, now around the edge of your map: {picks.map((p) => p.label).join(', ')}.
          </p>
        )}

        {phase === 'vision' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center px-5 pb-28 sm:pb-8">
            <div className="max-w-measure rounded-3xl bg-sky/90 px-4 py-3 text-center">
              <p className="font-body text-lead font-bold text-ink">{visionSentence(loved.length)}</p>
              <p className="mt-2 font-body text-lead text-ink">
                When you&rsquo;re ready, you&rsquo;ll choose where to start. Not today.
              </p>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-between gap-4 p-5 sm:p-6">
          <BackButton onClick={goBack} />

          <AnimatePresence>
            {primary && (
              <motion.div
                key={primary.label}
                className="pointer-events-auto"
                initial={reduced ? false : { opacity: 0, scale: 0.85, y: 12 }}
                animate={reduced ? {} : { opacity: 1, scale: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.9 }}
                transition={reduced ? { duration: 0 } : SPRING}
              >
                <button
                  ref={primaryRef}
                  type="button"
                  onClick={primary.onClick}
                  className={`btn-primary ${hintPrimary ? 'animate-hint-pulse' : ''}`}
                >
                  {primary.label}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <span className="w-tap-lg shrink-0" aria-hidden="true" />
        </div>
      </div>

      {building && <FieldLoading reduced={reduced} />}

      {waiting && (
        <WaitingForSupport
          supportPersonName={session.supportPersonName}
          picks={picks.map((node) => ({ node, trail: trailFor(node) }))}
          reduced={reduced}
        />
      )}

      {stall.showing && !overlay && (
        <StallCard
          supportPersonName={session.supportPersonName}
          reduced={reduced}
          onShowMe={onShowMe}
          onFine={() => stall.dismiss('fine')}
          onDismiss={() => stall.dismiss('acted')}
        />
      )}

      <LiveRegion text={announcement.text} id={announcement.id} />
    </main>
  )
}
