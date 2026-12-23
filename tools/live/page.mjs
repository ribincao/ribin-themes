#!/usr/bin/env node
// Builds docs/live/index.html: the live scenes, playable in an ordinary browser, in one file with nothing to load.
//   node tools/live/page.mjs        (needs `acorn`; see build.mjs for the install line)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { MOCK_CSS, SAYS, TURNS, varsOf } from './mock.mjs'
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
  'storm-light': 'The beam goes where you point. Press the water for a great sea.',
  prism: 'The pointer holds the lamp. Press near a piece of glass to spin it.',
  'silk-embroidery': 'The pointer is the light, and the silk turns with it. Press the cloth.',
  'living-atlas': 'Hold the pointer still and the ground rises, even out at sea. Press for rain.',
  'night-train': 'Hold the pointer to the glass to see out. Press for the whistle.',
  'paper-lantern': 'The pointer is the lamp behind the paper. Press to send up petals.',
  'brass-orrery': 'The pointer is a candle. Press to wind the machine.',
  corkboard: 'Pass the pointer over the cards. Press to knock on the board.',
  notebook: 'Move to draw in pencil. Press and drag for ink.',
  'y2k-riverside': 'Press the sky for fireworks. Run the pointer over the water.',
  aurora: 'Draw the curtains aside with the pointer. Press the sky, or the lake.',
  'y2k-autumn': 'The pointer is a lantern, and a wind. Press to throw leaves up.',
}
// The newest first: they make the best opening.
const FIRST = ['storm-light', 'prism', 'silk-embroidery', 'living-atlas', 'night-train', 'paper-lantern', 'brass-orrery', 'stained-glass', 'station-07', 'liquid-chrome']
const thumbs = JSON.parse(/= (\{[\s\S]*\})/.exec(readFileSync(`${root}/hooks/live/thumbs.ts`, 'utf8'))[1])
const order = [...FIRST.map(id => SCENES.find(s => s.id === id)), ...SCENES.filter(s => !FIRST.includes(s.id))]
const scenes = order.map(s => ({ id: s.id, title: s.title, hint: HINTS[s.id], vars: varsOf(s), dark: s.window === 'dark', hasPlate: s.hasPlate, still: 'data:image/svg+xml;base64,' + Buffer.from(plateOf(s) ?? readFileSync(`${root}/preview/${s.id}.svg`)).toString('base64'), program: programOf(s.id) }))
const json = v => JSON.stringify(v).replace(/</g, '\\u003c')

const app = () => {
  const $ = id => document.getElementById(id), root = document.documentElement
  const calm = matchMedia('(prefers-reduced-motion: reduce)')
  let now, player, state = 'idle', turns = 0, wants = !calm.matches, last = 0, load = 0
  const say = k => { state = k; $('row').className = 'row ' + SAYS[k].cls; $('say').textContent = SAYS[k].text; if (player) Object.assign(player.values, { busy: k === 'busy' ? 1 : 0, asks: k === 'asks' ? 1 : 0, turns }) }
  const fit = async () => { if (!player) return; const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, Math.sqrt(2.6e6 / (w * h))); await player.resize(w, h, d)
    // The scenes keep quiet round the prompt box, as in the app: this one stands here.
    const b = $('write').getBoundingClientRect(); player.composer = [b.left / w, 1 - b.bottom / h, b.right / w, 1 - b.top / h] }
  const show = async id => {
    const mine = ++load
    now = SCENES.find(s => s.id === id) ?? SCENES[0]; player = null
    root.style.cssText = now.vars; root.style.colorScheme = now.dark ? 'dark' : 'light'
    document.querySelectorAll('nav button').forEach(b => {
      const isOn = b.dataset.id === now.id; b.setAttribute('aria-pressed', String(isOn))
      if (isOn) { const n = b.parentElement; n.scrollTo({ left: b.offsetLeft - (n.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? 'auto' : 'smooth' }) }
    })
    document.title = now.title + ' · Ribin Themes'; $('name').textContent = now.title
    $('hint').textContent = now.hint; $('still').src = now.still; history.replaceState(null, '', '#' + now.id)
    // Each scene gets a canvas of its own: the old one's GPU memory goes with it.
    const old = $('c'), c = old.cloneNode(); c.style.opacity = 0; old.replaceWith(c); window.P?.gl.getExtension('WEBGL_lose_context')?.loseContext(); window.P = null
    $('play').hidden = wants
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
  // The mock chat. A turn is a list of steps with waits between; `skip` ends the wait it is in, `isFast` all that follow.
  const log = $('log'), make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e }
  const add = e => { log.append(e); while (log.children.length > 40) log.firstChild.remove(); log.scrollTop = log.scrollHeight; return e }
  const write = (e, text) => e.replaceChildren(...text.split('`').map((t, i) => i % 2 ? make('code', '', t) : t))
  let run, next = 0
  const wait = (r, ms) => r.isFast ? undefined : new Promise(done => { const t = setTimeout(done, ms); r.skip = () => { clearTimeout(t); done() } })
  const permit = async (r, what) => {
    r.wantsAsk = false; say('asks')
    const card = make('div', 'asks'), words = make('span'), acts = make('div'); write(words, 'Allow Claude to ' + what + '?'); card.append(words, acts)
    await new Promise(done => {
      const over = () => { clearTimeout(r.gives); done() }
      r.skip = over; for (const [k, cls] of [['Deny', ''], ['Allow', 'main']]) { const b = make('button', cls, k); b.onclick = over; acts.append(b) }
      add(card); if (r.isDemo) r.gives = setTimeout(over, 4500)
    })
    card.remove(); say('busy')
  }
  const take = async (options = {}) => {
    const r = run = { ...options }, turn = TURNS[next]; next = (next + 1) % TURNS.length
    say('busy'); add(make('p', 'you', turn.you)); await wait(r, 700)
    for (const s of turn.steps) {
      if (s.say) {
        const p = add(make('p', 'said')), words = s.say.split(' ')
        for (let i = 1; i < words.length && !r.isFast && !r.wantsAsk && !calm.matches; i++) { write(p, words.slice(0, i).join(' ')); log.scrollTop = log.scrollHeight; await wait(r, 45) }
        write(p, s.say)
      } else {
        const [name, what, out] = s.tool
        if (r.wantsAsk && !r.isFast) await permit(r, `${{ Bash: 'run', Edit: 'edit', Read: 'read', Grep: 'search for' }[name]} \`${what}\``)
        const e = make('div', 'tool on'), head = make('div', 'head'), end = make('span', 'out', 'running'); head.append(make('b', '', name), make('code', '', what), end); e.append(head); add(e)
        await wait(r, 1300)
        e.className = 'tool'; end.textContent = out
        if (s.diff) { const d = make('div', 'diff'); d.append(make('code', 'cut', s.diff[0]), make('code', 'add', s.diff[1])); e.append(d) }
      }
      log.scrollTop = log.scrollHeight; await wait(r, 350)
    }
    run = null; turns = (turns + 1) % 16; say('done')
  }
  const finish = () => { if (!run) return take({ isFast: true }); run.isFast = true; run.skip?.() }
  const ask = () => { if (!run) take({ wantsAsk: true }); else if (state !== 'asks') { run.wantsAsk = true; run.skip?.() } }
  // Left alone, it takes a turn by itself and asks once in it, to show what each does to a scene.
  let demo = setTimeout(() => { if (!run && player) take({ isDemo: true, wantsAsk: true }) }, 5000)
  const mine = f => () => { clearTimeout(demo); f() }
  $('send').onclick = mine(() => { if (!run) take(); else if (state === 'asks') run.skip() }); $('finish').onclick = mine(finish); $('ask').onclick = mine(ask)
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
  requestAnimationFrame(loop); take({ isFast: true }).then(() => { turns = 0; say('idle') }); show(location.hash.slice(1))
}

mkdirSync(`${root}/docs/live`, { recursive: true })
const SHORT = { 'storm-light': 'Storm', 'silk-embroidery': 'Silk', 'living-atlas': 'Atlas', 'night-train': 'Train', 'paper-lantern': 'Paper', 'brass-orrery': 'Orrery', 'stained-glass': 'Glass', 'liquid-chrome': 'Chrome', 'event-horizon': 'Horizon', 'rain-on-glass': 'Rain', 'ink-mountains': 'Ink', 'sky-lanterns': 'Lanterns', 'zen-garden': 'Zen', 'soap-bubble': 'Bubble', 'y2k-riverside': 'Riverside', 'y2k-autumn': 'Autumn' }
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
header{position:absolute;z-index:3;left:16px;right:16px;top:16px;display:flex;justify-content:space-between;align-items:center;gap:12px;pointer-events:none}
h1{display:flex;align-items:center;gap:8px;padding:0 13px 0 9px;height:38px;border-radius:12px;font-size:14px;font-weight:600}h1 img{width:20px;height:20px;display:block}
.go{display:flex;gap:2px;padding:2px;border-radius:12px;pointer-events:auto}.go .link,.go button{min-height:32px}.main,.main:hover{background:var(--ink);color:var(--back)}
.dock{position:absolute;z-index:2;inset:0;padding:16px 16px max(16px,env(safe-area-inset-bottom));display:flex;flex-direction:column;align-items:center;gap:10px;pointer-events:none}
.dock .chat{flex:1;width:clamp(440px,45vw,720px);max-width:100%}.acts button,.asks button{min-height:32px;font-size:13px;pointer-events:auto}.acts button:not(.main),.asks button:not(.main){border:1px solid var(--line)}
nav{display:flex;gap:4px;padding:6px;max-width:100%;overflow-x:auto;pointer-events:auto;touch-action:pan-x;scrollbar-width:none}nav::-webkit-scrollbar{display:none}
nav button{flex:none;width:84px;height:auto;padding:4px 4px 5px;flex-direction:column;gap:4px;font-size:12px;line-height:1.3;color:var(--soft);border-radius:9px}nav img{width:76px;height:43px;border-radius:6px;display:block}nav span{max-width:76px;overflow:hidden;text-overflow:ellipsis}
nav button[aria-pressed=true]{background:var(--fill);color:var(--ink)}nav button[aria-pressed=true] img{outline:2px solid var(--accent);outline-offset:1px}
dialog{margin:auto;width:min(560px,calc(100% - 32px));max-height:calc(100% - 32px);overflow:auto;padding:24px;border:1px solid var(--line);border-radius:16px;background:var(--back);color:var(--ink);user-select:text;-webkit-user-select:text;touch-action:auto}dialog::backdrop{background:rgba(0,0,0,.4)}
dialog h2{font-size:19px;line-height:1.3}dialog p{color:var(--soft);margin-top:8px;text-wrap:pretty}dialog a:not(.link){color:var(--accent)}
.code{display:flex;align-items:center;gap:8px;margin-top:8px;padding:4px 4px 4px 14px;border-radius:12px;background:var(--fill)}.code code{flex:1;min-width:0;overflow-x:auto;white-space:nowrap;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace;scrollbar-width:none}.code button{background:var(--back)}
.end{display:flex;justify-content:flex-end;gap:6px;margin-top:18px}.small{font-size:13px}
@media (max-width:640px){header{left:12px;right:12px;top:12px}.dock{padding:12px 12px max(12px,env(safe-area-inset-bottom));justify-content:flex-end}.dock .chat{flex:0 1 54%;width:100%}.log{padding:14px}.bar{padding:9px 14px}.write{margin:0 8px 8px}.acts button{padding:0 11px}.code{padding:8px 4px 8px 12px}.code code{white-space:normal;overflow-wrap:anywhere}}
@media (min-width:641px) and (max-width:1000px){.dock{padding-top:66px}}@media (max-height:560px){.write p{display:none}.acts{margin-top:0}}</style></head>
<body><img id="still" alt=""><canvas id="c"></canvas>
<header><h1 class="pane"><img src="${icon}" alt="">Ribin Themes</h1><div class="pane go"><a class="link" href="${REPO}">GitHub</a><button id="get" class="main">Install</button></div></header>
<div class="dock"><section class="pane chat" aria-label="A mock chat with Claude"><div class="bar"><b id="name"></b><span class="row" id="row"><i></i><span id="say"></span></span></div><div class="log" id="log"></div>
<div class="write" id="write"><p id="hint"></p><div class="acts"><button id="send" class="main">Give it work</button><button id="ask">Let it ask</button><button id="finish">Finish the turn</button></div></div></section>
<button id="play" class="pane" style="pointer-events:auto" hidden>Play the scene (your system asks for less motion)</button>
<nav class="pane strip" aria-label="Scenes">${scenes.map(s => `<button data-id="${s.id}"><img src="data:image/svg+xml;base64,${Buffer.from(thumbs[s.id]).toString('base64')}" alt=""><span>${SHORT[s.id] ?? s.title}</span></button>`).join('')}</nav></div>
<dialog id="install" aria-labelledby="how"><h2 id="how">Install in Claude Code</h2><p>For the Claude desktop app, in the Code tab. Send these two commands, one at a time:</p>
${step('/plugin marketplace add ribincao/ribin-themes')}${step('/plugin install ribin-themes@ribin-themes')}
<p>Restart the app, then send <b>/my-themes</b> and pick one. If Anthropic's theme-examples plugin is on, turn it off first.</p>
<p class="small">A personal project, free and open source under Apache-2.0. Not made or endorsed by Anthropic; it builds on their <a href="https://github.com/anthropics/claude-plugins-official">theme-examples</a> plugin. The chat on this page is a mock.</p>
<div class="end"><a class="link" href="${REPO}">See it on GitHub</a><button id="shut" class="main">Done</button></div></dialog>
<script>${PLAYER.replace(/<\/script/g, '<\\/script')}</script>
<script>const SCENES=${json(scenes)},SAYS=${json(SAYS)},TURNS=${json(TURNS)};(${app})()</script></body></html>
`
writeFileSync(`${root}/docs/live/index.html`, out)
console.log(`docs/live/index.html ${(out.length / 1024).toFixed(0)} KB`)
