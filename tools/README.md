# tools/

Two scripts, both driving a real headless Chrome. `cdp.mjs` is for testing, `record.mjs` is for
the demo assets. They are deliberately independent so neither can break the other.

## `record.mjs` — demo recorder

Drives the app through a scripted set of beats and writes timestamped frames plus an ffmpeg
concat list, so the demo can be regenerated against the current build instead of going stale.
The shot list is the block marked `BEATS` near the bottom of the file. See the header comment for
the two ffmpeg invocations (mp4 for quality, GIF for inline README playback).

Requires ffmpeg on the path.

## `cdp.mjs` — headless browser driver

Drives a real headless Chrome over the DevTools Protocol, so the frame loop actually runs and
framer-motion animations can be sampled frame by frame. Node 24+ (uses the built-in `WebSocket`).

Import it from a sibling script; it launches Chrome, connects, navigates, and injects page helpers.

```js
import { evaluate, shot, sleep, chrome, ws } from './cdp.mjs'

try {
  await evaluate(`(async () => { const h = window.__h
    await h.tapText('Eric explores'); await h.tapText('Start my map'); return 'ok' })()`)
  await sleep(1500)
  await shot('seed')
} finally { ws.close(); chrome.kill() }
```

Run it with an output directory and a URL:

```bash
node your-script.mjs ./shots "http://localhost:5173/?field=800"
```

Set `VW` / `VH` to emulate a device viewport (`VW=390 VH=844 node …`). Note the standalone page
must carry a viewport meta tag for CSS media queries to see the emulated width; the app's
`index.html` has one.

### Page helpers injected as `window.__h`

| Helper | Does |
|---|---|
| `wait(ms)` | promise timeout |
| `byText(t)` | first `<button>` whose text starts with `t` |
| `node(id)` | `#node-<id>` — e.g. `node('movies/theaters')` |
| `until(fn, ms)` | poll until `fn()` is truthy |
| `tapText(t)` | click a button by text, then settle |
| `tapNode(id)` | click a map node by id, then settle |

**Return primitives from `evaluate`.** CDP serialises by value, and returning a DOM element fails
with *"Object reference chain is too long."* End page scripts with `return 'ok'`.

### Running axe-core against a live state

```js
const axeSrc = readFileSync('node_modules/axe-core/axe.min.js', 'utf8')
await evaluate(`(() => { const s = document.createElement('script')
  s.textContent = ${JSON.stringify(axeSrc)}; document.head.appendChild(s); return 'ok' })()`)
const violations = await evaluate(`(async () => {
  const r = await window.axe.run(document, { runOnly: { type: 'tag',
    values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','best-practice'] } })
  return r.violations.map(v => v.id + ' x' + v.nodes.length)
})()`)
```

Only one axe run may be in flight at a time; await each before starting the next.

### Lighthouse

```bash
CHROME_PATH="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  npx lighthouse@12 "http://localhost:5173/" --only-categories=accessibility \
  --output=json --output-path=./lh.json --chrome-flags="--headless=new --disable-gpu" --quiet
```

## Demo/test URL parameters

Configuration only — none of these are visible in the product.

| Parameter | Effect |
|---|---|
| `?stall=4` | stall prompt after 4s instead of 45s |
| `?stall2=10` | second stall window (default 90s) |
| `?field=800` | field build duration in ms (default 3500) |
| `?reduce=1` | force the reduced-motion build |
| `?motion=off` | land every animation on its final frame immediately |
