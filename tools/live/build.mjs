#!/usr/bin/env node
// Builds what the live scenes need beside their shaders:
//   hooks/live/<id>/still.ts   the picture shown where the shader does not play (reduced motion, phones, a weak GPU)
//   hooks/live/thumbs.ts       a 48 x 27 thumbnail each, for /my-themes
//   hooks/live/colors.ts       the app's own colors, tuned to each scene
//   preview/<id>.svg           the still on its own
// The stills are traced from the shader itself, so the two never drift apart. A scene painted over a drawing
// (plates.mjs) has that drawing for its still: the shader reads it.
//
//   npm i --prefix /tmp/rec playwright-core acorn && ln -s /tmp/rec/node_modules node_modules
//   node tools/live/build.mjs [id ...]        (needs Google Chrome; node_modules is gitignored)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { SCENES, openPlayer, root } from './stage.mjs'
import { makeColors } from './make-colors.mjs'
import { PLATES } from './plates.mjs'

const want = process.argv.slice(2)
const quote = s => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`

// Runs in the page: the canvas shrunk to w x h, held to n colors, then as few rectangles as a greedy pass finds.
const trace = ([w, h, n]) => {
  const src = document.getElementById('c'), cv = new OffscreenCanvas(w, h), x = cv.getContext('2d', { willReadFrequently: true })
  let step = src, sw = src.width, sh = src.height
  while (sw > w * 2) { sw >>= 1; sh >>= 1; const t = new OffscreenCanvas(sw, sh); t.getContext('2d').drawImage(step, 0, 0, sw, sh); step = t }
  x.drawImage(step, 0, 0, w, h)
  const d = x.getImageData(0, 0, w, h).data, px = Array.from({ length: w * h }, (_, i) => [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]])
  let boxes = [px.map((_, i) => i)]
  while (boxes.length < n) { // median cut, widest box first, weighted by how many pixels it holds
    let best = -1, at = 0, lane = 0
    boxes.forEach((b, i) => { for (let l = 0; l < 3; l++) { let lo = 255, hi = 0; for (const p of b) { lo = Math.min(lo, px[p][l]); hi = Math.max(hi, px[p][l]) } const s = (hi - lo) * Math.pow(b.length, 0.35); if (b.length > 1 && s > best) { best = s; at = i; lane = l } } })
    if (best <= 0) break
    const b = boxes[at].sort((p, q) => px[p][lane] - px[q][lane]); boxes.splice(at, 1, b.slice(0, b.length >> 1), b.slice(b.length >> 1))
  }
  let pal = boxes.map(b => [0, 1, 2].map(l => b.reduce((s, p) => s + px[p][l], 0) / b.length))
  let own = []
  for (let k = 0; k < 6; k++) {
    own = px.map(p => { let m = 1e9, j = 0; pal.forEach((c, i) => { const e = (c[0] - p[0]) ** 2 + (c[1] - p[1]) ** 2 + (c[2] - p[2]) ** 2; if (e < m) { m = e; j = i } }); return j })
    pal = pal.map((c, i) => { const s = [0, 0, 0, 0]; own.forEach((o, p) => { if (o === i) { s[0] += px[p][0]; s[1] += px[p][1]; s[2] += px[p][2]; s[3]++ } }); return s[3] ? s.slice(0, 3).map(v => v / s[3]) : c })
  }
  const done = new Uint8Array(w * h), paths = pal.map(() => ({ d: '', x: 0, y: 0 })), area = pal.map((_, i) => own.filter(o => o === i).length)
  const base = area.indexOf(Math.max(...area))
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const c = own[y * w + i]; if (done[y * w + i] || c === base) continue
    let a = 1; while (i + a < w && own[y * w + i + a] === c && !done[y * w + i + a]) a++
    let b = 1; grow: while (y + b < h) { for (let k = 0; k < a; k++) if (own[(y + b) * w + i + k] !== c || done[(y + b) * w + i + k]) break grow; b++ }
    for (let v = 0; v < b; v++) for (let k = 0; k < a; k++) done[(y + v) * w + i + k] = 1
    const p = paths[c], dx = i - p.x, dy = y - p.y; p.d += `m${dx}${dy < 0 ? '' : ' '}${dy}h${a}v${b}h-${a}z`; p.x = i; p.y = y
  }
  const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')
  return { base: hex(pal[base]), body: paths.map((p, i) => p.d && `<path fill="${hex(pal[i])}" d="${p.d}"/>`).filter(Boolean).join('') }
}

const LIMIT = 90_000 // Under the app's 131,072 with room for a fireworks show drawn over it
const dir = `${root}/hooks/live`
mkdirSync(`${root}/preview`, { recursive: true })
const thumbs = {}
try { Object.assign(thumbs, JSON.parse(/= (\{[\s\S]*\})/.exec(readFileSync(`${dir}/thumbs.ts`, 'utf8'))[1])) } catch { /* the first build */ }
const stage = await openPlayer()
for (const s of SCENES) {
  if (want.length && !want.includes(s.id)) continue
  const page = await stage.scene(s, 1600, 1000)
  await stage.run(page, s.still)
  let svg = s.hasPlate ? PLATES[s.id]() : ''
  if (s.hasPlate) console.log(`${s.id.padEnd(16)} still drawn, ${svg.length} chars`)
  for (const w of s.hasPlate ? [] : [240, 220, 200, 184, 168, 152, 136, 120, 104]) {
    const h = Math.round(w * 0.625), { base, body } = await page.evaluate(trace, [w, h, 40]), k = 1600 / (w - 4)
    svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><defs><filter id="live-soft" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="0.55"/></filter></defs><rect width="1600" height="1000" fill="${base}"/><g transform="scale(${k.toFixed(4)}) translate(-2 -1.5)" filter="url(#live-soft)"><rect width="${w}" height="${h}" fill="${base}"/>${body}</g></svg>`
    if (svg.length < LIMIT) { console.log(`${s.id.padEnd(16)} still ${w} x ${h}, ${svg.length} chars`); break }
  }
  writeFileSync(`${dir}/${s.id}/still.ts`, `// Generated by tools/live/build.mjs, ${s.hasPlate ? 'drawn by tools/live/plates.mjs' : 'traced from ./scene.ts'}. Do not edit.\nexport const still = (): string =>\n  ${quote(svg)}\n`)
  writeFileSync(`${root}/preview/${s.id}.svg`, svg)
  const t = await page.evaluate(trace, [48, 27, 28])
  thumbs[s.id] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 27" preserveAspectRatio="none" shape-rendering="crispEdges"><rect width="48" height="27" fill="${t.base}"/>${t.body}</svg>`
  await page.close()
}
await stage.close()
writeFileSync(`${dir}/thumbs.ts`, `// Generated by tools/live/build.mjs. Do not edit.\n/** 48 x 27 pixel previews of the live scenes, by theme id, for /my-themes. */\nexport const LIVE_THUMBS: Record<string, string> = ${JSON.stringify(thumbs, null, 2)}\n`)

const colors = {}
for (const s of SCENES) {
  const { theme, problems } = makeColors({ label: s.title, id: s.id, only: s.window, roles: s.roles, [s.window]: { gray: { anchors: s.gray } } })
  const fatal = problems.filter(p => p.startsWith("Desktop won't paint"))
  if (fatal.length) throw new Error(`${s.id}: ${fatal.join('\n')}`)
  colors[s.id] = theme
}
writeFileSync(`${dir}/colors.ts`, `// Generated by tools/live/build.mjs from the palettes in tools/live/stage.mjs. Do not edit.\n/** The app's own colors under each live scene, by theme id. */\nexport const LIVE_COLORS: Record<string, object> = ${JSON.stringify(colors)}\n`)
