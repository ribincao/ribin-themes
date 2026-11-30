#!/usr/bin/env node
// Builds hooks/mine/: my themes, appended to the theme list in hooks/themes.ts.
//
// - Uses the retro desktop scenes (day with rain, night with snow) snapshotted from my
//   claude-xp-theme into tools/desktop-scenes.json.
// - Generates two scenes here: digital rain and the deep-space black hole.
//
// Every SVG id has a hyphen: the desktop app silently strips ids that match built-in
// web names (`open`, `clear`, ...), which breaks anything that references them.
//
// Run from the plugin folder:  node tools/build-mine.mjs

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { catWindow, lighthouse } from './ascii.mjs'
import { corkboard, notebook } from './paper.mjs'
import { taipei101, aurora } from './scenes2.mjs'
import { y2kRiverside, y2kAutumn } from './scenes3.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LIMIT = 125_000

const readStringExport = (file) => { const t = readFileSync(file, 'utf8'); return JSON.parse(t.slice(t.indexOf('= ') + 2).trim().replace(/\n.*$/s, '')) }

// ---------- snapshots ----------
const desktop = JSON.parse(readFileSync(resolve(root, 'tools/desktop-scenes.json'), 'utf8'))

// The desktop scenes carry render-time placeholders: no live clock here, fixed cloud offsets.
const fillDesktop = (svg) => svg.replace('__CLOCK__', '').replace(/__D(\d+)__/g, (_, i) => `-${40 + Number(i) * 37}s`)
// Keep the orange pet in the clear strip right of the chat column (the frosted glass behind
// the text hides anything under it): the walk runs 1200→1420 instead of 330→1190, and the
// night pet sits at 1320 instead of 1040.
const petRight = (svg) => svg
  .replace('translate(330 660)', 'translate(1200 660)')
  .replace('50%{transform:translate(860px,0px)}', '50%{transform:translate(220px,0px)}')
  .replace(/\.walk\{animation:walk \d+s/, '.walk{animation:walk 18s')
  .replace('translate(1040 660)', 'translate(1320 660)')

// ---------- generated: digital rain ----------
function digitalRain() {
  let seed = 42
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const glyphs = [...'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜﾝ0123456789:=*+']
  const W = 1600, H = 1000
  let css = '', cols = ''
  const layers = [{ size: 14, step: 18, n: 70, op: 0.35, dur: [14, 26] }, { size: 22, step: 26, n: 34, op: 0.85, dur: [7, 13] }]
  let k = 0
  for (const L of layers) for (let i = 0; i < L.n; i++) {
    const x = Math.round((i + rnd() * 0.6) * (W / L.n)), len = 10 + Math.floor(rnd() * 16), h = len * L.step
    const d = (L.dur[0] + rnd() * (L.dur[1] - L.dur[0])).toFixed(1), delay = (-rnd() * d).toFixed(1)
    css += `@keyframes rn-f${k}{from{transform:translateY(-${h}px)}to{transform:translateY(${H + 40}px)}}`
    let t = ''
    for (let j = 0; j < len - 1; j++) t += `<tspan x="0" dy="${L.step}">${glyphs[Math.floor(rnd() * glyphs.length)]}</tspan>`
    cols += `<g transform="translate(${x} 0)" opacity="${L.op}"><g style="animation:rn-f${k} ${d}s linear ${delay}s infinite"><text font-size="${L.size}" fill="url(#rn-trail)" font-family="Menlo,monospace">${t}</text><text y="${h}" font-size="${L.size}" fill="#e2ffec" font-family="Menlo,monospace">${glyphs[Math.floor(rnd() * glyphs.length)]}</text></g></g>`
    k++
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>` +
    `<radialGradient id="rn-bg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#06180d"/><stop offset="1" stop-color="#020805"/></radialGradient>` +
    `<linearGradient id="rn-trail" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1aff6a" stop-opacity="0"/><stop offset=".7" stop-color="#1aff6a" stop-opacity=".55"/><stop offset="1" stop-color="#8dffb4"/></linearGradient>` +
    `<radialGradient id="rn-vignette" r="75%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>` +
    `</defs><style>${css}@media (prefers-reduced-motion:reduce){*{animation:none!important}}</style>` +
    `<rect width="${W}" height="${H}" fill="url(#rn-bg)"/>${cols}<rect width="${W}" height="${H}" fill="url(#rn-vignette)"/></svg>`
}

// ---------- generated: deep-space black hole ----------
function blackHole() {
  const W = 1600, H = 900
  let seed = 7
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
  const r1 = (n) => Math.round(n * 10) / 10
  // Stars in three depths; some twinkle.
  let stars = ''
  for (let layer = 0; layer < 3; layer++) {
    let dots = ''
    for (let i = 0; i < [220, 120, 40][layer]; i++) {
      const x = r1(rnd() * W), y = r1(rnd() * H), r = [0.6, 1, 1.6][layer] * (0.7 + rnd() * 0.6)
      const tw = layer > 0 && rnd() < 0.3 ? ` class="bh-tw${i % 3}"` : ''
      dots += `<circle cx="${x}" cy="${y}" r="${r1(r)}"${tw}/>`
    }
    stars += `<g fill="${['#8e9bc4', '#cfd8ff', '#ffffff'][layer]}" class="bh-drift${layer}">${dots}</g>`
  }
  // Right of the chat column, so the glass behind the text covers as little of it as possible.
  const cx = 1220, cy = 330
  // Accretion disk streaks: arcs of varying warmth on a ring, rotated as one group.
  let streaks = ''
  for (let i = 0; i < 90; i++) {
    const r = 120 + rnd() * 150, a0 = rnd() * Math.PI * 2, a1 = a0 + 0.3 + rnd() * 0.9
    const hot = 1 - (r - 120) / 150
    const color = hot > 0.7 ? '#fff4d6' : hot > 0.45 ? '#ffc76b' : hot > 0.2 ? '#ff8a3d' : '#c2452b'
    const p = (a) => `${r1(Math.cos(a) * r)} ${r1(Math.sin(a) * r)}`
    streaks += `<path d="M${p(a0)}A${r1(r)} ${r1(r)} 0 0 1 ${p(a1)}" stroke="${color}" stroke-width="${r1(1 + rnd() * 3.5)}" stroke-linecap="round" fill="none" opacity="${r1(0.35 + rnd() * 0.6)}"/>`
  }
  const disk = (half) => `<g transform="translate(${cx} ${cy}) scale(1 0.26) rotate(-8)"${half ? ` clip-path="url(#bh-front-clip)"` : ''}>` +
    `<circle r="290" fill="url(#bh-disk)"/><g class="bh-spin">${streaks}</g></g>`
  const css = [
    '@keyframes bh-spin{to{transform:rotate(360deg)}}',
    '.bh-spin{animation:bh-spin 26s linear infinite;transform-origin:0 0}',
    '@keyframes bh-pulse{0%,100%{transform:scale(1);opacity:.9}50%{transform:scale(1.06);opacity:1}}',
    `.bh-glow{animation:bh-pulse 7s ease-in-out infinite;transform-origin:${cx}px ${cy}px}`,
    '@keyframes bh-tw{0%,100%{opacity:1}50%{opacity:.15}}',
    '.bh-tw0{animation:bh-tw 3.1s ease-in-out infinite}.bh-tw1{animation:bh-tw 4.7s ease-in-out infinite 1.2s}.bh-tw2{animation:bh-tw 6.3s ease-in-out infinite 2.6s}',
    '@keyframes bh-d0{to{transform:translateX(-40px)}}@keyframes bh-d1{to{transform:translateX(-90px)}}@keyframes bh-d2{to{transform:translateX(-160px)}}',
    '.bh-drift0{animation:bh-d0 120s linear infinite alternate}.bh-drift1{animation:bh-d1 120s linear infinite alternate}.bh-drift2{animation:bh-d2 120s linear infinite alternate}',
    '@keyframes bh-neb{0%,100%{transform:translate(0,0);opacity:.85}50%{transform:translate(30px,-14px);opacity:1}}',
    '.bh-neb{animation:bh-neb 40s ease-in-out infinite}',
    '@keyframes bh-cloud{to{transform:translateX(-170px)}}.bh-clouds{animation:bh-cloud 60s linear infinite}',
    '@keyframes bh-shoot{0%,88%{transform:translate(0,0);opacity:0}90%{opacity:1}97%{transform:translate(-520px,260px);opacity:0}100%{opacity:0}}',
    '.bh-shoot{animation:bh-shoot 17s ease-in infinite}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('')
  // Earth bottom-left with drifting cloud bands inside its disc; the Moon orbits it.
  const ex = 250, ey = 760, er = 150
  // The Moon's orbit: a tilted ellipse around the Earth, one lap every 20 s, sampled at
  // 48 points for a smooth SMIL translate. Two copies follow it: the far one is drawn
  // behind the Earth and shows on the upper half of the orbit, the near one in front on
  // the lower half; each hops off-canvas (discrete translate) for the other half.
  const MOON_N = 48, MOON_DUR = 20, orx = 235, ory = 62, tilt = 0.2
  const orbitPts = Array.from({ length: MOON_N + 1 }, (_, i) => {
    const t = (2 * Math.PI * i) / MOON_N
    return [r1(ex + orx * Math.cos(t)), r1(ey + ory * Math.sin(t) - tilt * orx * Math.cos(t)), Math.sin(t) > 0]
  })
  const moonArt = `<circle r="32" fill="url(#bh-moon-fill)"/><circle cx="-9" cy="-9" r="6" fill="#8a877f" opacity=".55"/><circle cx="11" cy="6" r="4.5" fill="#8a877f" opacity=".5"/><circle cx="-3" cy="14" r="3.2" fill="#8a877f" opacity=".45"/><circle cx="14" cy="-12" r="2.4" fill="#8a877f" opacity=".4"/>`
  const keyTimes = orbitPts.map((_, i) => r1((i / MOON_N) * 1000) / 1000).join(';')
  const moon = (near) => {
    const show = orbitPts.slice(0, MOON_N).map(([, , front]) => (front === near ? '0 0' : '0 3000')).concat(near === orbitPts[0][2] ? '0 0' : '0 3000').join(';')
    return `<g><animateTransform attributeName="transform" type="translate" values="${orbitPts.map(([x, y]) => `${x} ${y}`).join(';')}" keyTimes="${keyTimes}" dur="${MOON_DUR}s" repeatCount="indefinite"/>` +
      `<g><animateTransform attributeName="transform" type="translate" calcMode="discrete" values="${show}" keyTimes="${keyTimes}" dur="${MOON_DUR}s" repeatCount="indefinite"/>${moonArt}</g></g>`
  }
  let land = '', clouds = ''
  const greens = ['#3f7d35', '#5a9445', '#8a8456']
  for (const [ox, oy, n] of [[-60, -55, 26], [50, 40, 22], [-40, 75, 14]]) {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * 48
      land += `<ellipse cx="${r1(ex + ox + Math.cos(a) * d * 1.3)}" cy="${r1(ey + oy + Math.sin(a) * d * 0.8)}" rx="${r1(6 + rnd() * 16)}" ry="${r1(4 + rnd() * 10)}" fill="${greens[i % 3]}"/>`
    }
  }
  for (let i = 0; i < 26; i++) { const x = ex - 200 + rnd() * 560, y = ey - 140 + rnd() * 280, w = 14 + rnd() * 46; clouds += `<path d="M${r1(x)} ${r1(y)}q${r1(w / 2)} -${r1(3 + rnd() * 5)} ${r1(w)} 0" stroke="#fff" stroke-width="${r1(2 + rnd() * 3.5)}" stroke-linecap="round" fill="none"/>` }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>` +
    `<radialGradient id="bh-space" cx="68%" cy="36%" r="80%"><stop offset="0" stop-color="#0c0a1c"/><stop offset=".5" stop-color="#05060f"/><stop offset="1" stop-color="#010104"/></radialGradient>` +
    `<radialGradient id="bh-neb-a" cx="25%" cy="30%" r="35%"><stop offset="0" stop-color="#5b2a8a" stop-opacity=".45"/><stop offset="1" stop-color="#5b2a8a" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="bh-neb-b" cx="85%" cy="80%" r="40%"><stop offset="0" stop-color="#173f7a" stop-opacity=".4"/><stop offset="1" stop-color="#173f7a" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="bh-halo"><stop offset=".25" stop-color="#ffb24a" stop-opacity=".55"/><stop offset=".55" stop-color="#ff6a2b" stop-opacity=".18"/><stop offset="1" stop-color="#ff6a2b" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="bh-disk"><stop offset=".38" stop-color="#ffe9b8" stop-opacity="0"/><stop offset=".42" stop-color="#fff6dc"/><stop offset=".55" stop-color="#ffbe5c"/><stop offset=".75" stop-color="#ff7a33" stop-opacity=".7"/><stop offset="1" stop-color="#b8341f" stop-opacity="0"/></radialGradient>` +
    `<linearGradient id="bh-lens" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff8a3d" stop-opacity="0"/><stop offset=".5" stop-color="#ffe2a6"/><stop offset="1" stop-color="#ff8a3d" stop-opacity="0"/></linearGradient>` +
    `<radialGradient id="bh-ocean" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="#4fa3e3"/><stop offset=".6" stop-color="#1c5c9e"/><stop offset="1" stop-color="#081e3d"/></radialGradient>` +
    `<radialGradient id="bh-atmo"><stop offset=".9" stop-color="#5fb8ff" stop-opacity="0"/><stop offset=".96" stop-color="#7cc6ff" stop-opacity=".6"/><stop offset="1" stop-color="#7cc6ff" stop-opacity="0"/></radialGradient>` +
    `<radialGradient id="bh-moon-fill" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ece9e2"/><stop offset=".7" stop-color="#9a978f"/><stop offset="1" stop-color="#3f3e3b"/></radialGradient>` +
    `<radialGradient id="bh-shade" cx="20%" cy="20%" r="95%"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>` +
    `<clipPath id="bh-front-clip"><rect x="-400" y="0" width="800" height="400"/></clipPath>` +
    `<clipPath id="bh-earth-clip"><circle cx="${ex}" cy="${ey}" r="${er}"/></clipPath>` +
    `<filter id="bh-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>` +
    `<filter id="bh-bloom" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>` +
    `</defs><style>${css}</style>` +
    `<rect width="${W}" height="${H}" fill="url(#bh-space)"/>` +
    `<g class="bh-neb"><rect width="${W}" height="${H}" fill="url(#bh-neb-a)"/><rect width="${W}" height="${H}" fill="url(#bh-neb-b)"/></g>` +
    stars +
    `<g class="bh-shoot"><path d="M1500 60l-90 45" stroke="#fff" stroke-width="2" stroke-linecap="round"/></g>` +
    // Black hole: halo, far half of the disk, lensed arc over the top, horizon, photon ring, near half of the disk.
    `<g class="bh-glow"><circle cx="${cx}" cy="${cy}" r="360" fill="url(#bh-halo)"/></g>` +
    disk(false) +
    `<path d="M${cx - 132} ${cy + 8}A132 122 0 0 1 ${cx + 132} ${cy - 10}" stroke="url(#bh-lens)" stroke-width="30" fill="none" filter="url(#bh-bloom)"/>` +
    `<path d="M${cx - 118} ${cy + 6}A118 110 0 0 1 ${cx + 118} ${cy - 8}" stroke="#fff1cf" stroke-width="5" fill="none" filter="url(#bh-soft)"/>` +
    `<path d="M${cx - 112} ${cy + 18}A112 70 0 0 0 ${cx + 112} ${cy + 4}" stroke="#ffc477" stroke-width="3" fill="none" filter="url(#bh-soft)" opacity=".55"/>` +
    `<circle cx="${cx}" cy="${cy}" r="96" fill="#000"/>` +
    `<circle cx="${cx}" cy="${cy}" r="100" fill="none" stroke="#ffd9a0" stroke-width="2.5" opacity=".85" filter="url(#bh-soft)"/>` +
    disk(true) +
    // Earth and Moon: the far Moon goes behind the Earth, the near Moon in front.
    moon(false) +
    `<circle cx="${ex}" cy="${ey}" r="${er + 14}" fill="url(#bh-atmo)"/>` +
    `<circle cx="${ex}" cy="${ey}" r="${er}" fill="url(#bh-ocean)"/>` +
    `<g clip-path="url(#bh-earth-clip)"><g opacity=".92">${land}</g><g opacity=".6" class="bh-clouds">${clouds}</g><circle cx="${ex}" cy="${ey}" r="${er}" fill="url(#bh-shade)"/></g>` +
    moon(true) +
    `</svg>`
}


// ---------- write modules + the theme list ----------
const DARK_GLASS = (tint) => ({ blur: 10, tint, opacity: 0.5 })
const entries = [
  { id: 'retro-desktop', title: 'Retro Desktop, Rain', blurb: 'The retro desktop on a rainy day: grey clouds, slanted rain, the orange pet under its umbrella.', window: 'light', twin: 'retro-desktop-night', glass: { blur: 10, tint: '#eaf3ff', opacity: 0.45 }, svg: petRight(fillDesktop(desktop['cpp-world-desktop-day-rain'])) },
  { id: 'retro-desktop-night', title: 'Retro Desktop, Snow Night', blurb: 'Snowfall over the retro desktop at night: white hills, drifting flakes, the pet watching the moon.', window: 'dark', twin: 'retro-desktop', glass: DARK_GLASS('#0e1530'), svg: petRight(fillDesktop(desktop['cpp-world-desktop-night-snow'])) },
  { id: 'digital-rain', title: 'Digital Rain', blurb: 'Falling green katakana and digits in two depths on near-black glass.', window: 'dark', glass: DARK_GLASS('#04110a'), svg: digitalRain() },
  { id: 'ascii-rain-window', title: 'Rainy Window (ASCII)', blurb: 'In characters: C++ naps on the sill while rain runs down the glass and a mug steams.', window: 'dark', glass: { blur: 3, tint: '#0b1020', opacity: 0.35 }, svg: catWindow() },
  { id: 'ascii-lighthouse', title: 'Lighthouse (ASCII)', blurb: 'In characters: a lighthouse beam sweeps the night sky as waves roll in below the cliff.', window: 'dark', glass: { blur: 3, tint: '#060a17', opacity: 0.35 }, svg: lighthouse() },
  { id: 'corkboard', title: 'Corkboard', blurb: 'A scrapbook corkboard: polaroids, a C++ sketch, stamps and a ticket pinned around a torn paper sheet.', window: 'light', glass: { blur: 2, tint: '#f3ecdc', opacity: 0.25 }, svg: corkboard() },
  { id: 'notebook', title: 'Notebook', blurb: 'Lined notebook paper: margin doodles, a C++ sticky note that blinks, tallies and a to-do list.', window: 'light', glass: { blur: 2, tint: '#f6f4ee', opacity: 0.25 }, svg: notebook() },
  { id: 'black-hole', title: 'Black Hole', blurb: 'A glowing accretion disk spins around a black hole while the Earth and Moon drift below.', window: 'dark', glass: { blur: 3, tint: '#06060f', opacity: 0.35 }, svg: blackHole() },
  { id: 'taipei-101', title: 'Taipei 101 Fireworks', blurb: 'New Year over Taipei: fireworks bloom around Taipei 101 above a twinkling skyline.', window: 'dark', glass: { blur: 3, tint: '#0b1030', opacity: 0.35 }, svg: taipei101() },
  { id: 'y2k-riverside', title: 'Y2K Riverside Night', blurb: 'Millennium-era pixel art: a neon skyline across the river, lamps glowing on the bank, stars twinkling.', window: 'dark', glass: { blur: 3, tint: '#140c3a', opacity: 0.35 }, svg: y2kRiverside() },
  { id: 'aurora', title: 'Aurora', blurb: 'Green and violet aurora ribbons drift over snowy peaks and a still lake; a shooting star passes.', window: 'dark', glass: { blur: 3, tint: '#071226', opacity: 0.35 }, svg: aurora() },
  { id: 'y2k-autumn', title: 'Y2K Autumn Night', blurb: 'Millennium-era pixel art: a full moon over a hillside terrace, maple leaves falling, warm light in the windows.', window: 'dark', glass: { blur: 3, tint: '#0d1636', opacity: 0.35 }, svg: y2kAutumn() },
]

mkdirSync(resolve(root, 'hooks/mine'), { recursive: true })
mkdirSync(resolve(root, 'preview'), { recursive: true })
const camel = (id) => id.replace(/-(\w)/g, (_, c) => c.toUpperCase()) + 'Svg'
for (const e of entries) {
  if (e.svg.length >= LIMIT) throw new Error(`${e.id}: ${e.svg.length} characters (limit ${LIMIT})`)
  writeFileSync(resolve(root, `hooks/mine/${e.id}.ts`), `// Generated by tools/build-mine.mjs. Do not edit.\nexport const ${camel(e.id)}: string = ${JSON.stringify(e.svg)}\n`)
  writeFileSync(resolve(root, `preview/${e.id}.svg`), e.svg)
  console.log(e.id.padEnd(20), e.svg.length, 'chars')
}
const index = `// Generated by tools/build-mine.mjs. Do not edit.
import type { Theme } from '../themes'
${entries.map((e) => `import { ${camel(e.id)} } from './${e.id}'`).join('\n')}

/** My themes, appended to THEMES in ../themes.ts. */
export const MY_THEMES: Theme[] = [
${entries.map((e) => `  { id: ${JSON.stringify(e.id)}, title: ${JSON.stringify(e.title)}, blurb: ${JSON.stringify(e.blurb)}, window: ${JSON.stringify(e.window)},${e.twin ? ` twin: ${JSON.stringify(e.twin)},` : ''} glass: ${JSON.stringify(e.glass)}, scene: () => ${camel(e.id)} },`).join('\n')}
]
`
writeFileSync(resolve(root, 'hooks/mine/index.ts'), index)
