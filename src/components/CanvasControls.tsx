import { FitIcon, MinusIcon, PlusIcon } from './icons'

/**
 * Map utilities. Quiet on purpose — the one --sun action per state is elsewhere.
 *
 * Every control carries a visible word beside its glyph (H:67). v0's own design
 * principles required it and v1 regressed to icon-only, which asks a user for
 * whom an unfamiliar glyph is a guess to guess. At narrow widths the cluster
 * stacks rather than dropping its labels: the label is never what gets cut.
 */
export function CanvasControls({
  onFit,
  onZoomIn,
  onZoomOut,
}: {
  onFit: () => void
  onZoomIn: () => void
  onZoomOut: () => void
}) {
  const style =
    'flex min-h-tap-lg items-center gap-2 rounded-full border-[3px] border-ink bg-cloud px-4 font-body text-helper font-bold text-ink shadow-node active:translate-y-[2px]'
  return (
    <div className="pointer-events-auto absolute right-4 top-4 z-30 flex flex-col items-end gap-2">
      <button type="button" className={style} onClick={onFit}>
        <FitIcon size={22} />
        Fit it all
      </button>
      <button type="button" className={style} onClick={onZoomIn}>
        <PlusIcon size={22} />
        Bigger
      </button>
      <button type="button" className={style} onClick={onZoomOut}>
        <MinusIcon size={22} />
        Smaller
      </button>
    </div>
  )
}
