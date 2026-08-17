// Drive a real headless Chrome over CDP so the frame loop actually runs.
import { spawn } from 'node:child_process'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const PORT = 9333
const profile = mkdtempSync(join(tmpdir(), 'bp-chrome-'))

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--headless=new',
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-gpu',
  `--window-size=${process.env.VW ?? 1280},${process.env.VH ?? 800}`,
  'about:blank',
], { stdio: 'ignore' })

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function targetUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`)
      const list = await res.json()
      const page = list.find((t) => t.type === 'page')
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl
    } catch {}
    await sleep(250)
  }
  throw new Error('Chrome did not come up')
}

const ws = new WebSocket(await targetUrl())
await new Promise((r) => (ws.onopen = r))

let id = 0
const pending = new Map()
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data)
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id)
    pending.delete(msg.id)
    msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result)
  }
}
const send = (method, params = {}) =>
  new Promise((resolve, reject) => {
    const n = ++id
    pending.set(n, { resolve, reject })
    ws.send(JSON.stringify({ id: n, method, params }))
  })

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? 'eval failed')
  return r.result.value
}

async function shot(name) {
  const { data } = await send('Page.captureScreenshot', { format: 'png' })
  const path = join(process.argv[2] ?? '.', `${name}.png`)
  writeFileSync(path, Buffer.from(data, 'base64'))
  return path
}

await send('Page.enable')
await send('Runtime.enable')
if (process.env.VW) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: Number(process.env.VW),
    height: Number(process.env.VH ?? 812),
    deviceScaleFactor: 2,
    mobile: true,
  })
}
await send('Page.navigate', { url: process.argv[3] ?? 'http://localhost:5173/' })
await sleep(2500)

// Helpers inside the page.
await evaluate(`
  window.__h = {
    wait: (ms) => new Promise(r => setTimeout(r, ms)),
    byText: (t) => [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith(t)),
    node: (id) => document.getElementById('node-' + id),
    until: async (fn, ms = 12000) => { const t0 = Date.now(); for(;;) { const v = fn(); if (v) return v; if (Date.now()-t0 > ms) throw new Error('timeout: ' + fn); await new Promise(r=>setTimeout(r,80)) } },
  };
  window.__h.tapText = async (t) => { (await window.__h.until(() => window.__h.byText(t))).click(); await window.__h.wait(120) };
  window.__h.tapNode = async (i) => { (await window.__h.until(() => window.__h.node(i))).click(); await window.__h.wait(120) };
  'ok'
`)

export { evaluate, shot, sleep, chrome, ws }
