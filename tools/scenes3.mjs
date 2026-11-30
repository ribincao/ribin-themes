// Two Y2K pixel-art scenes for ribin-themes. The still art is an original picture
// (generated with an image model in that style; the source PNGs are not kept here),
// turned into colour blocks by tools/pixelize.py and kept in tools/pixel/.
// The animation on top is drawn here, in grid units (one unit = one art pixel).

import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const REDUCED = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'

function frag(name) {
  const [size, starLine, ...body] = readFileSync(resolve(here, 'pixel', name), 'utf8').split('\n')
  const [cols, rows] = size.split(' ').map(Number)
  const stars = starLine.split(' ').slice(1).filter(Boolean).map((p) => p.split(',').map(Number))
  return { cols, rows, stars, body: body.join('') }
}
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
const open = (cols, rows) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="xMidYMid slice">`

// Twinkling stars: 1-pixel stars, and a few 5-pixel crosses, each on one of 4 rhythms.
function starField(p, list, extra, rnd, color = '#fff6d8') {
  const pts = [...list]
  for (let i = 0; i < extra.n; i++) pts.push([Math.floor(extra.x0 + rnd() * (extra.x1 - extra.x0)), Math.floor(extra.y0 + rnd() * (extra.y1 - extra.y0))])
  const groups = [[], [], [], []]
  pts.forEach(([x, y], i) => {
    const cross = i % 5 === 0
    groups[i % 4].push(cross ? `M${x} ${y - 1}h1v3h-1zM${x - 1} ${y}h3v1h-3z` : `M${x} ${y}h1v1h-1z`)
  })
  const css = `@keyframes ${p}-tw{0%,100%{opacity:1}50%{opacity:.15}}` +
    groups.map((_, k) => `.${p}-s${k}{animation:${p}-tw ${[2.6, 3.4, 4.3, 5.5][k]}s steps(3) infinite ${k * 0.7}s}`).join('')
  return { css, svg: groups.map((g, k) => `<path class="${p}-s${k}" fill="${color}" d="${g.join('')}"/>`).join('') }
}

// ------------------------------------------------------------- riverside skyline
export function y2kRiverside() {
  const f = frag('y2k-riverside.frag'), rnd = rng(7)
  const st = starField('rv', f.stars, { n: 24, x0: 2, x1: 254, y0: 2, y1: 40 }, rnd)
  // Bank lamps (grid x, y from the picture) breathe; their glow spills onto the water.
  const lamps = [5, 22, 42, 76, 98, 119, 141, 160, 175, 191, 208, 229, 249]
  const lampCols = ['#ffe36a', '#ff6ad5', '#6ae8ff', '#7dff8a']
  const lampSvg = lamps.map((x, i) => `<circle class="rv-l${i % 3}" cx="${x + 0.5}" cy="102" r="3" fill="${lampCols[i % 4]}" opacity=".35"/>`).join('')
  // Water: bright ripple dashes slide sideways under the skyline.
  let rip = ''
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(rnd() * 250), y = 112 + Math.floor(rnd() * 23), w = 2 + Math.floor(rnd() * 4)
    rip += `<path class="rv-w${i % 3}" d="M${x} ${y}h${w}v1h-${w}z" fill="${['#ffffff', '#ffe9a8', '#bfe9ff'][i % 3]}" opacity=".7"/>`
  }
  // Red aircraft beacons on the two tall towers, and a shooting star now and then.
  const beacons = `<path class="rv-bc" fill="#ff3b3b" d="M20 4h2v2h-2zM236 27h2v2h-2z"/>`
  const shoot = `<g class="rv-sh"><path fill="#fff" d="M190 8h2v1h-2z"/><path fill="#cfd8ff" opacity=".7" d="M192 7h3v1h-3zM195 6h3v1h-3z"/><path fill="#8f9cff" opacity=".4" d="M198 5h4v1h-4z"/></g>`
  const css = st.css +
    '@keyframes rv-lg{0%,100%{opacity:.2}50%{opacity:.5}}.rv-l0{animation:rv-lg 3s ease-in-out infinite}.rv-l1{animation:rv-lg 3.8s ease-in-out infinite 1s}.rv-l2{animation:rv-lg 4.6s ease-in-out infinite 2s}' +
    '@keyframes rv-wv{0%,100%{transform:translateX(0);opacity:.75}50%{transform:translateX(3px);opacity:.2}}.rv-w0{animation:rv-wv 2.4s steps(4) infinite}.rv-w1{animation:rv-wv 3.1s steps(4) infinite .8s}.rv-w2{animation:rv-wv 3.9s steps(4) infinite 1.6s}' +
    '@keyframes rv-b{0%,60%{opacity:1}61%,100%{opacity:.1}}.rv-bc{animation:rv-b 1.8s steps(1) infinite}' +
    '@keyframes rv-s{0%,88%{transform:translate(0,0);opacity:0}89%{opacity:1}96%{transform:translate(-60px,24px);opacity:0}100%{opacity:0}}.rv-sh{animation:rv-s 13s linear infinite 4s;opacity:0}' + REDUCED
  return open(f.cols, f.rows) + `<style>${css}</style>` + f.body + st.svg + beacons + shoot + lampSvg + rip + `</svg>`
}

// ------------------------------------------------------------- autumn terrace
export function y2kAutumn() {
  const f = frag('y2k-autumn.frag'), rnd = rng(11)
  const st = starField('at', f.stars, { n: 14, x0: 72, x1: 160, y0: 4, y1: 70 }, rnd)
  // Moon halo breathes (moon at grid 52,30).
  const moon = `<circle class="at-halo" cx="52.5" cy="30" r="20" fill="url(#at-glow)"/>`
  // Maple leaves fall from the tree (top left) and the bushes (right), drifting and spinning.
  const leafCols = ['#ff7a1a', '#ffb02e', '#e8461c', '#ffcf4a']
  let leaves = '', lcss = '@keyframes at-fall{0%{transform:translate(0,0) rotate(0);opacity:0}8%{opacity:1}50%{transform:translate(9px,60px) rotate(180deg)}90%{opacity:1}100%{transform:translate(-4px,120px) rotate(360deg);opacity:0}}'
  const spots = [[10, 20], [24, 30], [36, 12], [48, 40], [60, 10], [72, 28], [86, 6], [18, 48], [204, 70], [222, 62], [240, 80], [232, 96]]
  spots.forEach(([x, y], i) => {
    const dur = (9 + rnd() * 7).toFixed(1), delay = (rnd() * 12).toFixed(1)
    lcss += `.at-f${i}{animation:at-fall ${dur}s linear infinite ${delay}s;transform-origin:${x + 1}px ${y + 1}px;opacity:0}`
    leaves += `<path class="at-f${i}" fill="${leafCols[i % 4]}" d="M${x + 1} ${y}h1v1h1v1h-1v1h-1v-1h-1v-1h1z"/>`
  })
  // Warm light from the glass doors flickers gently; city lights twinkle across the bay.
  const doorGlow = `<rect class="at-door" x="182" y="32" width="52" height="56" fill="#ffcc66" opacity="0"/>`
  let city = ''
  for (let i = 0; i < 26; i++) {
    const x = Math.floor(2 + rnd() * 90), y = Math.floor(86 + rnd() * 28)
    city += `<path class="at-c${i % 3}" fill="${['#ffe48a', '#ff8ad8', '#8ae8ff'][i % 3]}" d="M${x} ${y}h1v1h-1z"/>`
  }
  const shoot = `<g class="at-sh"><path fill="#fff" d="M120 34h2v1h-2z"/><path fill="#d8e0ff" opacity=".7" d="M122 33h3v1h-3zM125 32h3v1h-3z"/><path fill="#8f9cff" opacity=".4" d="M128 31h4v1h-4z"/></g>`
  const css = st.css + lcss +
    '@keyframes at-h{0%,100%{opacity:.35}50%{opacity:.6}}.at-halo{animation:at-h 6s ease-in-out infinite}' +
    '@keyframes at-d{0%,100%{opacity:0}40%{opacity:.08}55%{opacity:.03}70%{opacity:.1}}.at-door{animation:at-d 5s ease-in-out infinite}' +
    '@keyframes at-ct{0%,100%{opacity:1}50%{opacity:.1}}.at-c0{animation:at-ct 2.2s steps(2) infinite}.at-c1{animation:at-ct 3.1s steps(2) infinite .9s}.at-c2{animation:at-ct 4s steps(2) infinite 1.7s}' +
    '@keyframes at-s{0%,90%{transform:translate(0,0);opacity:0}91%{opacity:1}97%{transform:translate(-40px,18px);opacity:0}100%{opacity:0}}.at-sh{animation:at-s 15s linear infinite 6s;opacity:0}' + REDUCED
  return open(f.cols, f.rows) + `<defs><radialGradient id="at-glow"><stop offset=".45" stop-color="#fff2b8" stop-opacity=".5"/><stop offset="1" stop-color="#fff2b8" stop-opacity="0"/></radialGradient></defs>` +
    `<style>${css}</style>` + f.body + moon + st.svg + shoot + city + doorGlow + leaves + `</svg>`
}
