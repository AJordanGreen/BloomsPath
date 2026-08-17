/**
 * Records the app driving itself, for the demo assets.
 *
 * Screen-recording a person is not repeatable; this is. The beats are code, so
 * the demo can be regenerated against whatever version is current instead of
 * going stale the first time the UI changes.
 *
 * Capture is screenshot polling at ~17fps rather than Page.startScreencast:
 * headless Chrome stops pushing screencast frames after a few hundred
 * milliseconds, and a demo that silently records nothing is worse than a slower
 * one that always works.
 *
 *   node tools/record.mjs ./out "http://localhost:5173/"
 *   ffmpeg -y -f concat -safe 0 -i out/frames/list.txt \
 *     -vf "fps=30,scale=1280:-2:flags=lanczos,format=yuv420p" \
 *     -c:v libx264 -crf 20 -movflags +faststart out/demo.mp4
 *   ffmpeg -y -f concat -safe 0 -i out/frames/list.txt \
 *     -vf "fps=15,scale=900:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" \
 *     -loop 0 out/demo.gif
 *
 * Self-contained on purpose: tools/cdp.mjs is the test driver and the two should
 * not be able to break each other.
 */
import { spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9444
const OUT = process.argv[2] ?? '.'
const URL = process.argv[3] ?? 'http://localhost:5173/'
const FRAMES = join(OUT, 'frames')

rmSync(FRAMES, { recursive: true, force: true })
mkdirSync(FRAMES, { recursive: true })

const profile = mkdtempSync(join(tmpdir(), 'bp-cap-'))
const chrome = spawn(
  CHROME,
  [
    `--remote-debugging-port=${PORT}`,
    `--user-data-dir=${profile}`,
    '--headless=new',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    '--hide-scrollbars',
    '--force-device-scale-factor=2',
    '--window-size=1280,800',
    'about:blank',
  ],
  { stdio: 'ignore' },
)

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function socketUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()
      const page = list.find((t) => t.type === 'page')
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(250)
  }
  throw new Error('Chrome did not come up')
}

const ws = new WebSocket(await socketUrl())
await new Promise((r) => (ws.onopen = r))

let id = 0
const pending = new Map()
const listeners = new Map()
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
    return
  }
  const handler = listeners.get(msg.method)
  if (handler) handler(msg.params)
}
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id
    pending.set(n, { resolve, reject })
    ws.send(JSON.stringify({ id: n, method, params }))
  })
const on = (method, handler) => listeners.set(method, handler)
void on

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval failed')
  return r.result.value
}

try {
  await send('Page.enable')
  await send('Runtime.enable')
  await send('Page.navigate', { url: URL })
  await sleep(2500)

  await evaluate(`
    window.__h = {
      wait: (ms) => new Promise(r => setTimeout(r, ms)),
      byText: (t) => [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith(t)),
      node: (i) => document.getElementById('node-' + i),
      until: async (fn, ms = 12000) => { const t0 = Date.now(); for(;;) { const v = fn(); if (v) return v; if (Date.now()-t0 > ms) throw new Error('timeout'); await new Promise(r=>setTimeout(r,80)) } },
    };
    window.__h.tapText = async (t) => { (await window.__h.until(() => window.__h.byText(t))).click(); await window.__h.wait(120) };
    window.__h.tapNode = async (i) => { (await window.__h.until(() => window.__h.node(i))).click(); await window.__h.wait(120) };
    'ok'
  `)

  /* -------------------------------------------------------------------------
     BEATS — the shot list. Update it when the flow changes.
     ---------------------------------------------------------------------- */

  const frames = []
  let n = 0
  let recording = true
  const t0 = Date.now()
  const loop = (async () => {
    while (recording) {
      const started = Date.now()
      const { data } = await send('Page.captureScreenshot', { format: 'jpeg', quality: 88, optimizeForSpeed: true })
      const file = `f${String(n++).padStart(5, '0')}.jpg`
      writeFileSync(join(FRAMES, file), Buffer.from(data, 'base64'))
      frames.push({ file, t: (started - t0) / 1000 })
      const spent = Date.now() - started
      if (spent < 40) await sleep(40 - spent)
    }
  })()

  const h = (js) => evaluate(`(async () => { const h = window.__h; ${js} ; return 'ok' })()`)

  await sleep(1800)                                            // 1. State 0
  await h(`await h.tapText('Eric explores')`); await sleep(1200)
  await h(`await h.tapText('Start my map')`); await sleep(2200) // 2. the seed arrives
  await h(`await h.tapNode('movies')`); await sleep(900)
  await h(`await h.tapNode('people')`); await sleep(1400)
  await h(`await h.tapText('Grow the map')`); await sleep(1600)
  await h(`h.node('movies').click()`); await sleep(3800)        // 3. THE BLOOM
  await h(`await h.until(() => h.node('movies/theaters'), 9000); h.node('movies/theaters').click()`)
  await sleep(3600)                                            // 4. deeper
  await h(`await h.until(() => h.node('movies/theaters/tickets'), 9000); h.node('movies/theaters/tickets').click()`)
  await sleep(1400)
  await h(`await h.tapText('Show me what fits')`); await sleep(3000) // 5. the narrated wait
  await h(`await h.until(() => document.querySelector('[data-node-id^="dir:"]'), 15000)`)
  await sleep(2600)                                            // 6. the ideas
  await h(`document.getElementById('node-dir:theater-host').click()`); await sleep(2200) // 7. yes
  await h(`await h.tapText('I want to be outside a lot')`); await sleep(4200) // 8. THE CHECK
  await h(`await h.tapText('No, I like this one')`); await sleep(1600)        // 9. his call stands
  const rejectOne = `const b=document.querySelector('[data-node-reject]'); if(b) b.click();`
  await h(rejectOne); await sleep(2400)                        // 10. and he can say no
  await h(`await h.tapText('Show me what I said yes to.')`); await sleep(3800) // 11. the vision
  await evaluate(`(() => { window.dispatchEvent(new KeyboardEvent('keydown',{key:'S',ctrlKey:true,shiftKey:true,bubbles:true})); return 'ok' })()`)
  await sleep(3200)                                            // 12. what the counselor sees

  recording = false
  await loop

  // Variable frame timing → a concat list with real per-frame durations.
  const lines = []
  for (let i = 0; i < frames.length; i++) {
    const dur = i < frames.length - 1 ? Math.max(0.016, frames[i + 1].t - frames[i].t) : 0.1
    lines.push(`file '${frames[i].file}'`, `duration ${dur.toFixed(4)}`)
  }
  if (frames.length) lines.push(`file '${frames[frames.length - 1].file}'`)
  writeFileSync(join(FRAMES, 'list.txt'), lines.join('\n'))

  const span = frames.length > 1 ? frames[frames.length - 1].t - frames[0].t : 0
  console.log(
    JSON.stringify({
      frames: frames.length,
      seconds: +span.toFixed(2),
      fps: span > 0 ? +(frames.length / span).toFixed(1) : 0,
    }),
  )
} finally {
  ws.close()
  chrome.kill()
}
