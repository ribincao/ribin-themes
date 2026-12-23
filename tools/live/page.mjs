#!/usr/bin/env node
// Builds docs/live/index.html: the live scenes, playable in an ordinary browser, in one file with nothing to load.
//   node tools/live/page.mjs        (needs `acorn`; see record.mjs for the install line)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { MOCK_CSS, MOCK_HTML, SAYS, varsOf } from './mock.mjs'
import { PLAYER, SCENES, plateOf, programOf, root } from './stage.mjs'

const HINTS = {
  'event-horizon': 'Move to look around the hole. Press near the disk to drop gas in.',
  'rain-on-glass': 'Wipe the mist off the glass with the pointer. Press to splash a drop.',
  'ink-mountains': 'Drag the pointer through the mountains, then let them settle. Press to let ink fall.',
  'sky-lanterns': 'Press anywhere to let a lantern go.',
  'zen-garden': 'Rake the sand with the pointer. Press to set a ring in it.',
  'soap-bubble': 'Stir the film with the pointer. Press to blow a bubble.',
  'station-07': 'The pointer is a lamp. Press and drag to scrape the wet paint.',
  corkboard: 'Pass the pointer over the cards. Press to knock on the board.',
  notebook: 'Move to draw in pencil. Press and drag for ink.',
  'y2k-riverside': 'Press the sky for fireworks. Run the pointer over the water.',
  aurora: 'Draw the curtains aside with the pointer. Press the sky, or the lake.',
  'y2k-autumn': 'The pointer is a lantern, and a wind. Press to throw leaves up.',
}
const scenes = SCENES.map(s => ({ id: s.id, title: s.title, hint: HINTS[s.id], vars: varsOf(s), dark: s.window === 'dark', hasPlate: s.hasPlate, still: 'data:image/svg+xml;base64,' + Buffer.from(plateOf(s) ?? readFileSync(`${root}/preview/${s.id}.svg`)).toString('base64'), program: programOf(s.id) }))
const json = v => JSON.stringify(v).replace(/</g, '\\u003c')

const app = () => {
  const $ = id => document.getElementById(id), root = document.documentElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let now, player, state = 'idle', turns = 0, job = 0, wants = !calm.matches, last = 0, load = 0
  const say = k => { state = k; $('row').className = 'row ' + SAYS[k].cls; $('say').textContent = SAYS[k].text; if (player) Object.assign(player.values, { busy: k === 'busy' ? 1 : 0, asks: k === 'asks' ? 1 : 0, turns }) }
  const fit = async () => { if (!player) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h))); await player.resize(w, h, d) }
  const show = async id => {
    const mine = ++load
    now = SCENES.find(s => s.id === id) ?? SCENES[0]; player = null; clearTimeout(job); turns = 0
    root.style.cssText = now.vars; root.style.colorScheme = now.dark ? 'dark' : 'light'
    document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === now.id)))
    $('hint').textContent = now.hint; $('still').src = now.still; history.replaceState(null, '', '#' + now.id)
    // Each scene gets a canvas of its own: the old one's GPU memory goes with it.
    const old = $('c'), c = old.cloneNode(); c.style.opacity = 0; old.replaceWith(c); window.P?.gl.getExtension('WEBGL_lose_context')?.loseContext(); window.P = null
    say('idle'); $('play').hidden = wants
    if (!wants) return
    try {
      let art
      if (now.hasPlate) { art = new Image(); art.src = now.still; await art.decode(); if (mine !== load) return }
      const p = new Player(c, now.program, art); window.P = p; player = p; await fit(); if (mine !== load) return
      say(state); c.style.opacity = 1
    } catch (e) { player = null; $('hint').textContent = 'This browser cannot play the scene, so its still picture shows, as it would in the app.'; console.warn(e) }
  }
  const at = e => [e.clientX / innerWidth, 1 - e.clientY / innerHeight]
  addEventListener('pointermove', e => player?.move(...at(e), 0))
  addEventListener('pointerdown', e => { if (!e.target.closest('button,a')) player?.press(...at(e), 0) })
  addEventListener('pointerup', e => { player?.lift(); if (e.pointerType !== 'mouse') player?.leave() })
  addEventListener('pointercancel', () => { player?.lift(); player?.leave() })
  document.addEventListener('pointerleave', () => player?.leave())
  let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(fit, 150) })
  const work = () => { clearTimeout(job); say('busy'); job = setTimeout(finish, 9000) }
  const finish = () => { clearTimeout(job); turns = (turns + 1) % 16; say('done') }
  $('send').onclick = work; $('finish').onclick = finish; $('ask').onclick = () => { clearTimeout(job); say('asks') }
  $('play').onclick = () => { wants = true; show(now.id) }
  document.querySelectorAll('nav button').forEach(b => { b.onclick = () => show(b.dataset.id) })
  const loop = t => { requestAnimationFrame(loop); if (!player || document.hidden || t - last < 32) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; if (player.size) player.step(dt) }
  requestAnimationFrame(loop); show(location.hash.slice(1))
}

mkdirSync(`${root}/docs/live`, { recursive: true })
const out = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ribin-themes: live scenes</title>
<style>*{box-sizing:border-box;margin:0}html,body{height:100%;overflow:hidden;background:var(--back)}body{touch-action:none;user-select:none;-webkit-user-select:none;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink)}
#still,#c{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#c{transition:opacity .5s}${MOCK_CSS}
.top{position:absolute;z-index:2;left:16px;right:16px;top:16px;display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none}
.top .pane,.acts{position:static}nav,.acts{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;padding:4px;pointer-events:auto}
button{font:inherit;font-size:14px;min-height:36px;padding:0 13px;border:0;border-radius:10px;background:none;color:var(--soft);cursor:pointer}
button:hover{background:var(--fill)}button[aria-pressed=true]{background:var(--fill);color:var(--ink)}button:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
#hint{color:var(--soft);text-align:center;font-size:14px;max-width:40em}.chat .acts{padding:0;justify-content:flex-start;margin:2px 0 0 -4px}.acts button{border:1px solid var(--line);color:var(--ink)}
.box{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.box a{color:var(--soft);pointer-events:auto}</style></head>
<body><img id="still" alt=""><canvas id="c"></canvas>
<div class="top"><nav class="pane" aria-label="Scenes">${scenes.map(s => `<button data-id="${s.id}">${s.title}</button>`).join('')}</nav><p id="hint"></p><button id="play" class="pane" style="pointer-events:auto" hidden>Play the scene (your system asks for less motion)</button></div>
${MOCK_HTML.replace('</div></div><div class="pane box">Reply…</div>', `</div><div class="acts"><button id="send">Start work</button><button id="ask">Ask a question</button><button id="finish">Finish the turn</button></div></div><div class="pane box">A mock, not the app. <a href="https://github.com/ribincao/ribin-themes">Install the themes</a></div>`)}
<script>${PLAYER.replace(/<\/script/g, '<\\/script')}</script>
<script>const SCENES=${json(scenes)},SAYS=${json(SAYS)};(${app})()</script></body></html>
`
writeFileSync(`${root}/docs/live/index.html`, out)
console.log(`docs/live/index.html ${(out.length / 1024).toFixed(0)} KB`)
