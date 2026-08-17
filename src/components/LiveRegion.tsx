/**
 * Everything that happens on the canvas is also said out loud. Eric may not see
 * the bloom — the map is not allowed to be the only way to know what changed.
 */
export function LiveRegion({ text, id }: { text: string; id: number }) {
  return (
    <div className="sr-only" aria-live="polite" aria-atomic="true">
      <span>{id % 2 === 0 ? text : ''}</span>
      <span>{id % 2 === 1 ? text : ''}</span>
    </div>
  )
}
