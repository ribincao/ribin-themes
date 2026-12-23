#!/usr/bin/env node
// Builds docs/live/index.html: the live scenes, playable in an ordinary browser, in one file with nothing to load.
//   node tools/live/page.mjs        (needs `acorn`; see build.mjs for the install line)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { MOCK_CSS, SAYS, varsOf } from './mock.mjs'
import { PLAYER, SCENES, plateOf, programOf, root } from './stage.mjs'

const HINTS = {
  'event-horizon': 'Move to look around the hole. Press near the disk to drop gas in.',
  'rain-on-glass': 'Wipe the mist off the glass with the pointer. Press to splash a drop.',
  'ink-mountains': 'Drag the pointer through the mountains, then let them settle. Press to let ink fall.',
  'sky-lanterns': 'Press anywhere to let a lantern go.',
  'zen-garden': 'Rake the sand with the pointer. Press to set a ring in it.',
  'soap-bubble': 'Stir the film with the pointer. Press to blow a bubble.',
  'station-07': 'The pointer is a lamp. Press and drag to scrape the wet paint.',
  'liquid-chrome': 'The pointer is a magnet. Press to burst the metal.',
  'stained-glass': 'The pointer is the sun behind the wall. Press to light the panes.',
  'brass-orrery': 'The pointer is a candle. Press to wind the machine.',
  corkboard: 'Pass the pointer over the cards. Press to knock on the board.',
  notebook: 'Move to draw in pencil. Press and drag for ink.',
  'y2k-riverside': 'Press the sky for fireworks. Run the pointer over the water.',
  aurora: 'Draw the curtains aside with the pointer. Press the sky, or the lake.',
  'y2k-autumn': 'The pointer is a lantern, and a wind. Press to throw leaves up.',
}
// The newest first: they make the best opening.
const FIRST = ['brass-orrery', 'stained-glass', 'station-07', 'liquid-chrome']
const thumbs = JSON.parse(/= (\{[\s\S]*\})/.exec(readFileSync(`${root}/hooks/live/thumbs.ts`, 'utf8'))[1])
const order = [...FIRST.map(id => SCENES.find(s => s.id === id)), ...SCENES.filter(s => !FIRST.includes(s.id))]
const scenes = order.map(s => ({ id: s.id, title: s.title, hint: HINTS[s.id], vars: varsOf(s), dark: s.window === 'dark', hasPlate: s.hasPlate, still: 'data:image/svg+xml;base64,' + Buffer.from(plateOf(s) ?? readFileSync(`${root}/preview/${s.id}.svg`)).toString('base64'), program: programOf(s.id) }))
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
    document.querySelectorAll('nav button').forEach(b => {
      const isOn = b.dataset.id === now.id; b.setAttribute('aria-pressed', String(isOn))
      if (isOn) { const n = b.parentElement; n.scrollTo({ left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' }) }
    })
    document.title = now.title + ' · Ribin Themes'; $('name').textContent = now.title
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
  addEventListener('pointerdown', e => { if (!e.target.closest('button,a,nav,dialog')) player?.press(...at(e), 0) })
  addEventListener('pointerup', e => { player?.lift(); if (e.pointerType !== 'mouse') player?.leave() })
  addEventListener('pointercancel', () => { player?.lift(); player?.leave() })
  document.addEventListener('pointerleave', () => player?.leave())
  let sized; addEventListener('resize', () => { clearTimeout(sized); sized = setTimeout(fit, 150) })
  // Left alone, it shows once by itself what a turn of Claude's does to a scene.
  let demo = setTimeout(() => { if (state === 'idle' && player) work() }, 8000)
  const work = () => { clearTimeout(job); say('busy'); job = setTimeout(finish, 9000) }
  const finish = () => { clearTimeout(job); turns = (turns + 1) % 16; say('done') }
  const mine = f => () => { clearTimeout(demo); f() }
  $('send').onclick = mine(work); $('finish').onclick = mine(finish); $('ask').onclick = mine(() => { clearTimeout(job); say('asks') })
  const box = $('install'); $('get').onclick = () => box.showModal(); $('shut').onclick = () => box.close()
  box.onclick = e => { if (e.target === box) box.close() }
  document.querySelectorAll('[data-copy]').forEach(b => { b.onclick = async () => {
    const code = b.previousElementSibling
    try { await navigator.clipboard.writeText(code.textContent); b.textContent = 'Copied' } catch { getSelection().selectAllChildren(code); b.textContent = 'Press ⌘C' }
    setTimeout(() => { b.textContent = 'Copy' }, 1600)
  } })
  addEventListener('hashchange', () => { const id = location.hash.slice(1); if (id !== now.id && SCENES.some(s => s.id === id)) show(id) })
  $('play').onclick = () => { wants = true; show(now.id) }
  document.querySelectorAll('nav button').forEach(b => { b.onclick = () => show(b.dataset.id) })
  const loop = t => { requestAnimationFrame(loop); if (!player || document.hidden || t - last < 32) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; if (player.size) player.step(dt) }
  requestAnimationFrame(loop); show(location.hash.slice(1))
}

mkdirSync(`${root}/docs/live`, { recursive: true })
const SHORT = { 'brass-orrery': 'Orrery', 'stained-glass': 'Glass', 'liquid-chrome': 'Chrome', 'event-horizon': 'Horizon', 'rain-on-glass': 'Rain', 'ink-mountains': 'Ink', 'sky-lanterns': 'Lanterns', 'zen-garden': 'Zen', 'soap-bubble': 'Bubble', 'y2k-riverside': 'Riverside', 'y2k-autumn': 'Autumn' }
const REPO = 'https://github.com/ribincao/ribin-themes'
const SITE = 'https://themes.caolibin.com'
const WHAT = 'Live backdrops for the Claude desktop app. They answer your pointer and change as Claude works.'
const step = code => `<div class="code"><code>${code}</code><button data-copy>Copy</button></div>`
const icon = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#e9c9a2"/><circle cx="16" cy="15" r="8.5" fill="#c4552f"/><path d="M3 23h26" stroke="#5a3d2b" stroke-width="2.6" stroke-linecap="round"/></svg>')}`
const out = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>Ribin Themes: live backdrops for the Claude desktop app</title>
<meta name="description" content="${WHAT}"><link rel="canonical" href="${SITE}/"><link rel="icon" href="${icon}">
<meta property="og:type" content="website"><meta property="og:url" content="${SITE}/"><meta property="og:title" content="Ribin Themes"><meta property="og:description" content="${WHAT}"><meta property="og:image" content="${SITE}/card.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="An oil painting of a village courtyard under a spaceport, one of the live scenes">
<meta name="twitter:card" content="summary_large_image">
<style>*{box-sizing:border-box;margin:0}[hidden]{display:none!important}html,body{height:100%;overflow:hidden;background:var(--back)}body{touch-action:none;user-select:none;-webkit-user-select:none;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:var(--ink)}
#still,#c{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#c{transition:opacity .5s}${MOCK_CSS}
button,.link{font:inherit;font-size:14px;min-height:36px;padding:0 13px;border:0;border-radius:10px;background:none;color:var(--ink);cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
button:hover,.link:hover{background:var(--fill)}button:focus-visible,a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
header{position:absolute;z-index:2;left:20px;right:20px;top:20px;display:flex;justify-content:space-between;align-items:flex-start;gap:16px;pointer-events:none}
header .pane,.strip{position:static}.about{padding:14px 18px 15px;max-width:372px}h1{font-size:19px;line-height:1.3;font-weight:650;letter-spacing:-.01em}.about p{color:var(--soft);font-size:14px;margin-top:4px;text-wrap:pretty}
.go{display:flex;gap:4px;padding:4px;pointer-events:auto}.main,.main:hover{background:var(--ink);color:var(--back)}
.dock{position:absolute;z-index:2;left:0;right:0;bottom:max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:10px;padding:0 16px;pointer-events:none}
.dock .pane{position:static;transform:none}.dock .chat{width:min(520px,100%);padding:14px 16px;gap:10px}.acts{display:flex;flex-wrap:wrap;gap:6px;pointer-events:auto}.acts button{border:1px solid var(--line)}
.tip{color:var(--soft);font-size:14px}.tip b{color:var(--ink);font-weight:600}
nav{display:flex;gap:4px;padding:6px;max-width:100%;overflow-x:auto;pointer-events:auto;touch-action:pan-x;scrollbar-width:none}nav::-webkit-scrollbar{display:none}
nav button{flex:none;width:84px;height:auto;padding:4px 4px 5px;flex-direction:column;gap:4px;font-size:12px;line-height:1.3;color:var(--soft);border-radius:9px}nav img{width:76px;height:43px;border-radius:6px;display:block}nav span{max-width:76px;overflow:hidden;text-overflow:ellipsis}
nav button[aria-pressed=true]{background:var(--fill);color:var(--ink)}nav button[aria-pressed=true] img{outline:2px solid var(--accent);outline-offset:1px}
dialog{margin:auto;width:min(560px,calc(100% - 32px));max-height:calc(100% - 32px);overflow:auto;padding:24px;border:1px solid var(--line);border-radius:16px;background:var(--back);color:var(--ink);user-select:text;-webkit-user-select:text;touch-action:auto}dialog::backdrop{background:rgba(0,0,0,.4)}
dialog h2{font-size:19px;line-height:1.3}dialog p{color:var(--soft);margin-top:8px;text-wrap:pretty}dialog a:not(.link){color:var(--accent)}
.code{display:flex;align-items:center;gap:8px;margin-top:8px;padding:4px 4px 4px 14px;border-radius:12px;background:var(--fill)}.code code{flex:1;min-width:0;overflow-x:auto;white-space:nowrap;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;scrollbar-width:none}.code button{background:var(--back)}
.end{display:flex;justify-content:flex-end;gap:6px;margin-top:18px}.small{font-size:13px}
@media (max-width:640px){header{left:12px;right:12px;top:12px;flex-direction:column;gap:8px}.about{max-width:none;padding:11px 14px 12px}.dock{padding:0 12px}.dock .chat{padding:11px 12px;gap:8px}.acts button{padding:0 11px}.code{padding:8px 4px 8px 12px}.code code{white-space:normal;overflow-wrap:anywhere}}
@media (max-height:620px){.tip{display:none}.about p{display:none}}</style></head>
<body><img id="still" alt=""><canvas id="c"></canvas>
<header><div class="pane about"><h1>Ribin Themes</h1><p>${WHAT}</p></div><div class="pane go"><a class="link" href="${REPO}">GitHub</a><button id="get" class="main">Install</button></div></header>
<div class="dock"><button id="play" class="pane" style="pointer-events:auto" hidden>Play the scene (your system asks for less motion)</button>
<div class="pane chat"><p class="tip"><b id="name"></b> · <span id="hint"></span></p><div class="row" id="row"><i></i><span id="say"></span></div><div class="acts"><button id="send">Give it work</button><button id="ask">Let it ask</button><button id="finish">Finish the turn</button></div></div>
<nav class="pane strip" aria-label="Scenes">${scenes.map(s => `<button data-id="${s.id}"><img src="data:image/svg+xml;base64,${Buffer.from(thumbs[s.id]).toString('base64')}" alt=""><span>${SHORT[s.id] ?? s.title}</span></button>`).join('')}</nav></div>
<dialog id="install" aria-labelledby="how"><h2 id="how">Install in Claude Code</h2><p>For the Claude desktop app, in the Code tab. Send these two commands, one at a time:</p>
${step('/plugin marketplace add ribincao/ribin-themes')}${step('/plugin install ribin-themes@ribin-themes')}
<p>Restart the app, then send <b>/my-themes</b> and pick one. If Anthropic's theme-examples plugin is on, turn it off first.</p>
<p class="small">A personal project, free and open source under Apache-2.0. Not made or endorsed by Anthropic; it builds on their <a href="https://github.com/anthropics/claude-plugins-official">theme-examples</a> plugin. The chat on this page is a mock.</p>
<div class="end"><a class="link" href="${REPO}">See it on GitHub</a><button id="shut" class="main">Done</button></div></dialog>
<script>${PLAYER.replace(/<\/script/g, '<\\/script')}</script>
<script>const SCENES=${json(scenes)},SAYS=${json(SAYS)};(${app})()</script></body></html>
`
writeFileSync(`${root}/docs/live/index.html`, out)
console.log(`docs/live/index.html ${(out.length / 1024).toFixed(0)} KB`)
