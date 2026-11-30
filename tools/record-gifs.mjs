#!/usr/bin/env node
// Records docs/gifs/<id>.gif for each of my themes: the scene behind a mock desktop
// chat window (sidebar, a short typed-out exchange, the prompt box), frame by frame.
//
// Needs Google Chrome, ffmpeg and playwright-core (not a dependency of the plugin):
//   npm i --prefix /tmp/rec playwright-core && NODE_PATH=/tmp/rec/node_modules node tools/record-gifs.mjs [id ...]
// Run from the plugin folder after tools/build-mine.mjs.

import { readFileSync, mkdirSync, rmSync, statSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright-core')

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
// 1440×900 is the window shape the scenes are drawn for: the chat column sits at scene
// x 418–1182 (here 338–1102 px), the sidebar over the scene's left margin.
const W = 1440, H = 900, FPS = 12, SECONDS = 6, OUT_W = 960, CHAT_X = 338, CHAT_W = 764
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

// Theme rows (title, window kind, glass) from the generated list.
const index = readFileSync(resolve(root, 'hooks/mine/index.ts'), 'utf8')
const themes = [...index.matchAll(/\{ id: "([^"]+)", title: "([^"]+)", blurb: "([^"]+)", window: "(\w+)",.*?glass: (\{[^}]+\})/g)]
  .map(([, id, title, blurb, win, glass]) => ({ id, title, blurb, win, glass: JSON.parse(glass) }))
const want = process.argv.slice(2)
// Where each loop starts in the scene's own time, so slow events (a shooting star,
// a firework) land inside the 6 seconds.
// Fewer palette colours for scenes that are nearly one hue, to keep every GIF under 5 MB.
const COLORS = { 'digital-rain': 32 }
const START = { 'y2k-riverside': 9.5, 'y2k-autumn': 8, aurora: 6.5, 'black-hole': 2, 'taipei-101': 0.5 }

const hexA = (hex, a) => `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

function page(t) {
  const dark = t.win === 'dark'
  const ink = dark ? '#ecebf2' : '#1d1b22', soft = dark ? 'rgba(236,235,242,.62)' : 'rgba(29,27,34,.6)'
  const line = dark ? 'rgba(255,255,255,.12)' : 'rgba(0,0,0,.1)'
  const glass = `background:${hexA(t.glass.tint, Math.min(0.9, t.glass.opacity + 0.2))};backdrop-filter:blur(${Math.max(6, t.glass.blur * 2)}px);-webkit-backdrop-filter:blur(${Math.max(6, t.glass.blur * 2)}px);border:1px solid ${line}`
  const svg = readFileSync(resolve(root, 'preview', `${t.id}.svg`), 'utf8')
  const reply = `Switched to ${t.title}. ${t.blurb}`
  return `<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0}
body{width:${W}px;height:${H}px;overflow:hidden;font:17px/1.55 -apple-system,BlinkMacSystemFont,"Helvetica Neue",sans-serif;color:${ink};background:#000}
#bg{position:absolute;inset:0}#bg>svg{width:100%;height:100%;display:block}
.bar{position:absolute;left:0;right:0;top:0;height:38px;display:flex;align-items:center;gap:8px;padding-left:16px}
.bar i{width:12px;height:12px;border-radius:50%;display:block}
.side{position:absolute;left:10px;top:44px;bottom:10px;width:176px;border-radius:14px;padding:14px 12px;${glass}}
.side h4{font-size:12px;font-weight:600;color:${soft};margin:4px 6px 10px;letter-spacing:.02em}
.side div{font-size:14px;padding:7px 8px;border-radius:8px;color:${soft};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.side .on{background:${dark ? 'rgba(255,255,255,.1)' : 'rgba(0,0,0,.06)'};color:${ink}}
.chat{position:absolute;left:${CHAT_X}px;width:${CHAT_W}px;top:60px;bottom:116px;display:flex;flex-direction:column;gap:16px;justify-content:flex-end;padding:20px 24px;border-radius:16px;${glass}}
.me{align-self:flex-end;max-width:70%;padding:8px 14px;border-radius:14px;background:${dark ? 'rgba(255,255,255,.14)' : 'rgba(0,0,0,.07)'};font-family:ui-monospace,Menlo,monospace;font-size:16px}
.ai{max-width:100%}.ai b{font-weight:600}
.card{margin-top:10px;padding:10px 12px;border-radius:10px;border:1px solid ${line};font-size:15px;color:${soft};display:flex;gap:10px;align-items:center}
.card span{display:inline-block;width:10px;height:10px;border-radius:3px;background:${dark ? '#7fe0c4' : '#2f8f6f'}}
.caret{display:inline-block;width:8px;height:17px;vertical-align:-3px;background:${ink};margin-left:2px}
.box{position:absolute;left:${CHAT_X}px;width:${CHAT_W}px;bottom:22px;height:76px;border-radius:16px;padding:14px 18px;color:${soft};${glass}}
.box .send{position:absolute;right:12px;bottom:12px;width:30px;height:30px;border-radius:9px;background:${dark ? 'rgba(255,255,255,.16)' : 'rgba(0,0,0,.1)'}}
</style>
<div id="bg">${svg}</div>
<div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div>
<div class="side"><h4>Sessions</h4><div class="on">Pick a theme</div><div>Fix flaky login test</div><div>Pixel art pipeline</div><div>Refactor settings</div><div>Weekly notes</div></div>
<div class="chat"><div class="me" id="me">/my-themes</div><div class="ai" id="ai"></div></div>
<div class="box">Reply…<div class="send"></div></div>
<script>
const REPLY = ${JSON.stringify(reply)}, TITLE = ${JSON.stringify(t.title)}
window.render = (sec) => {
  // 0–0.6s: prompt only; 0.6–3.8s: reply types out; then the "applied" card; caret blinks.
  const me = document.getElementById('me'), ai = document.getElementById('ai')
  me.style.opacity = sec < 0.25 ? 0 : 1
  const n = Math.max(0, Math.min(REPLY.length, Math.floor((sec - 0.6) / 3.2 * REPLY.length)))
  const shown = REPLY.slice(0, n).replace(TITLE, '<b>' + TITLE + '</b>')
  const caret = n < REPLY.length || Math.floor(sec * 2) % 2 === 0 ? '<span class="caret"></span>' : ''
  ai.innerHTML = sec < 0.6 ? '' : shown + caret + (sec > 4 ? '<div class="card"><span></span>Theme applied to this project</div>' : '')
}
</script>`
}

async function record(browser, t) {
  const tmp = resolve(root, '.gif-frames', t.id)
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true })
  const p = await browser.newPage({ viewport: { width: W, height: H } })
  await p.setContent(page(t))
  const start = START[t.id] ?? 1
  for (let f = 0; f < FPS * SECONDS; f++) {
    const sec = f / FPS
    await p.evaluate(([s, scene]) => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = scene * 1000 }
      for (const svg of document.querySelectorAll('#bg svg')) { svg.pauseAnimations?.(); svg.setCurrentTime?.(scene) }
      window.render(s)
    }, [sec, start + sec])
    await p.screenshot({ path: `${tmp}/${String(f).padStart(3, '0')}.png` })
  }
  await p.close()
  const out = resolve(root, 'docs/gifs', `${t.id}.gif`)
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${tmp}/%03d.png`, '-vf',
    `scale=${OUT_W}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${COLORS[t.id] ?? 256}:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, out])
  rmSync(tmp, { recursive: true, force: true })
  console.log(`${t.id.padEnd(22)} ${(statSync(out).size / 1048576).toFixed(2)} MB`)
}

mkdirSync(resolve(root, 'docs/gifs'), { recursive: true })
const browser = await chromium.launch({ executablePath: CHROME })
for (const t of themes) if (!want.length || want.includes(t.id)) await record(browser, t)
await browser.close()
rmSync(resolve(root, '.gif-frames'), { recursive: true, force: true })
