// ASCII scenes for ribin-themes, in the spirit of Handsher/ascii-wallpapers (MIT):
// a grid of character cells, brightness drawn as glyph density, motion as a flipbook of
// character frames switched with SMIL. Original scenes and code.
//
// Each row is one <text>, starting at its first cell; letter-spacing keeps the cells aligned,
// so no per-cell x lists: a frame of a 120 x 50 grid costs a few thousand characters.

const W = 1600, H = 900, COLS = 120, ROWS = 50
const CW = W / COLS, CH = H / ROWS
// Menlo, Monaco and Courier advance 0.6 em per character; letter-spacing makes each one exactly
// one cell wide, so every row lines up with the grid. (Stretching rows with textLength does not:
// it spreads leftover space over each row's own gaps, so rows of different lengths drift.)
const ADVANCE = 0.602
const FS = Math.round(CH * 0.86 * 100) / 100
const r1 = (n) => Math.round(n * 100) / 100
const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** A blank layer: ROWS strings of COLS spaces. */
export const blank = () => Array.from({ length: ROWS }, () => Array(COLS).fill(' '))

/** Put a character at (col, row) if it is on the grid. */
export const put = (g, c, r, ch) => { if (r >= 0 && r < ROWS && c >= 0 && c < COLS && ch !== ' ') g[r][c] = ch }

/** Stamp multi-line art with its top-left at (col, row); spaces are transparent. */
export const stamp = (g, c, r, art) => art.split('\n').forEach((line, i) => [...line].forEach((ch, j) => put(g, c + j, r + i, ch)))

/** A glyph for a brightness 0..1. */
const RAMP = ' .,:;-=+*%#@'
export const glyph = (v) => RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(v * (RAMP.length - 1))))]

/** A layer as SVG: one <text> per non-empty row, trimmed, stretched to its cells. */
export function layer(g, fill, extra = '') {
  let out = ''
  g.forEach((row, r) => {
    const line = row.join('')
    const first = line.search(/\S/)
    if (first < 0) return
    // Gaps inside a row as non-breaking spaces: SVG text collapses ordinary runs of spaces.
    const text = line.trimEnd().slice(first).replace(/ /g, '\u00a0')
    out += `<text x="${r1(first * CW)}" y="${r1((r + 0.8) * CH)}">${esc(text)}</text>`
  })
  return out ? `<g fill="${fill}"${extra}>${out}</g>` : ''
}

/** A flipbook: frames[i] is an SVG fragment shown only during slot i of the cycle (SMIL, discrete). */
export function flipbook(frames, seconds) {
  const n = frames.length
  return frames.map((art, i) => {
    const values = frames.map((_, j) => (j === i ? 1 : 0)).concat(i === 0 ? 1 : 0).join(';')
    const keyTimes = frames.map((_, j) => r1(j / n)).concat(1).join(';')
    return `<g opacity="${i === 0 ? 1 : 0}"><animate attributeName="opacity" calcMode="discrete" values="${values}" keyTimes="${keyTimes}" dur="${seconds}s" repeatCount="indefinite"/>${art}</g>`
  }).join('')
}

/** The whole SVG: a background, then layers drawn in a monospace font. */
export function scene(bg, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<rect width="${W}" height="${H}" fill="${bg}"/>` +
    `<g font-family="Menlo, Monaco, 'Courier New', monospace" font-size="${FS}" xml:space="preserve" style="white-space:pre;letter-spacing:${r1(CW - FS * ADVANCE)}px">${body}</g></svg>`
}

export const GRID = { COLS, ROWS }

// ---------------------------------------------------------------------------
// Scenes. Grid columns 89-113 and 17-30 stay clear of the chat column and the
// sidebar on a 1.6:1 window; the busy subjects live there.

function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

/** C++ napping on a windowsill while rain runs down the glass; a mug steams. */
export function catWindow() {
  const rnd = rng(11)
  // Window frame and mullions.
  const frame = blank()
  const top = 2, bottom = 42, left = 6, right = 113, midC = 60, midR = 21
  for (let c = left; c <= right; c++) { put(frame, c, top, '─'); put(frame, c, bottom, '─'); put(frame, c, midR, '─') }
  for (let r = top; r <= bottom; r++) { put(frame, left, r, '│'); put(frame, right, r, '│'); put(frame, midC, r, '│') }
  for (const [c, r, ch] of [[left, top, '┌'], [right, top, '┐'], [left, bottom, '└'], [right, bottom, '┘'], [midC, top, '┬'], [midC, bottom, '┴'], [left, midR, '├'], [right, midR, '┤'], [midC, midR, '┼']]) put(frame, c, r, ch)
  // A blurry city outside: warm and cool lights, dim haze.
  const haze = blank(), warm = blank(), cool = blank()
  for (let r = 24; r < bottom; r++) for (let c = left + 1; c < right; c++) if (rnd() < 0.05) put(haze, c, r, rnd() < 0.5 ? '.' : ':')
  for (let i = 0; i < 70; i++) put(rnd() < 0.6 ? warm : cool, left + 1 + Math.floor(rnd() * (right - left - 1)), 23 + Math.floor(rnd() * 18), ['o', 'O', '*', '°'][Math.floor(rnd() * 4)])
  // Rain on the glass: streaks slide down; 8 frames, each moving 2 rows.
  const streaks = Array.from({ length: 44 }, () => ({ c: left + 1 + Math.floor(rnd() * (right - left - 1)), y: Math.floor(rnd() * 40), len: 3 + Math.floor(rnd() * 5) }))
  const rainFrames = Array.from({ length: 8 }, (_, k) => {
    const g = blank()
    for (const s of streaks) {
      if (s.c === midC) continue
      for (let i = 0; i < s.len; i++) {
        const r = top + 1 + ((s.y + k * 2 + i) % (bottom - top - 1))
        if (r === midR || (s.c >= 84 && s.c <= 116 && r >= 31) || (s.c >= 17 && s.c <= 27 && r >= 33)) continue
        put(g, s.c, r, i === s.len - 1 ? 'o' : i === 0 ? '.' : '|')
      }
    }
    return layer(g, '#8fb3cf')
  })
  // Sill.
  const sill = blank()
  for (let c = 2; c < 118; c++) { put(sill, c, 43, '▀'); put(sill, c, 44, '▓') }
  // C++: a filled, shaded silhouette. Cream loaf body, round head with grey-brown ears,
  // face mask and tail, closed eyes. Breathes (body grows a row) and flicks the tail.
  const ASP = 13.33 / 18 // a cell is narrower than it is tall
  const catBody = (breath) => {
    const cream = blank(), brown = blank(), dark = blank()
    // Body inside the clear right strip; the head sits to its left, slightly raised.
    const bx = 100.5, by = 39.4 - breath * 0.35, brx = 7.5, bry = 3.3 + breath * 0.35
    const hx = 90, hy = 37, hr = 3.4
    for (let r = 30; r < 43; r++) for (let c = 80; c < 114; c++) {
      const inBody = ((c - bx) * ASP / (brx * ASP)) ** 2 + ((r - by) / bry) ** 2 <= 1 && r <= 42
      const hdx = (c - hx) * ASP, hdy = r - hy
      const inHead = hdx * hdx + hdy * hdy <= hr * hr
      const earL = r >= hy - hr - 1.6 && r <= hy - hr + 0.6 && Math.abs(c - (hx - 2.5)) <= (r - (hy - hr - 1.6)) * 0.9
      const earR = r >= hy - hr - 1.6 && r <= hy - hr + 0.6 && Math.abs(c - (hx + 2.5)) <= (r - (hy - hr - 1.6)) * 0.9
      if (earL || earR) put(brown, c, r, '#')
      else if (inHead) {
        const mask = hdx * hdx + (hdy - 0.6) ** 2 <= 2.2 * 2.2 // darker muzzle and mask
        put(mask ? brown : cream, c, r, mask ? glyph(0.75) : glyph(0.95 - (hdy + hr) / (2 * hr) * 0.25))
      } else if (inBody) {
        const shade = 0.95 - ((r - (by - bry)) / (2 * bry)) * 0.35 // lighter on top
        put(cream, c, r, glyph(shade))
      }
    }
    // Closed eyes and nose: clear the fur in those cells first, so the glyphs don't overlap.
    for (const [c, r, ch] of [[hx - 2, Math.round(hy), '-'], [hx + 1, Math.round(hy), '-'], [hx - 1, Math.round(hy) + 1, 'w']]) {
      cream[r][c] = ' '; brown[r][c] = ' '; put(dark, c, r, ch)
    }
    return { cream, brown, dark }
  }
  const tail = (k) => {
    const g = blank(), paths = [
      [[108, 41], [109, 40], [109, 39], [108, 38]],
      [[108, 41], [109, 41], [110, 40], [110, 39]],
      [[108, 41], [109, 40], [110, 39], [110, 38]],
    ]
    for (const [c, r] of paths[k]) { put(g, c, r, '@'); put(g, c - 1, r, '#') }
    return g
  }
  const catFrames = [0, 1, 2, 1, 0, 0, 1, 2].map((t, i) => {
    const { cream, brown, dark } = catBody(i < 4 ? 0 : 1)
    return layer(cream, '#efe3cc') + layer(brown, '#8f7260') + layer(tail(t), '#8f7260') + layer(dark, '#f7ecd8')
  })
  // Keep rain and city lights off the cat and the mug.
  const covered = (c, r) => (c >= 84 && c <= 116 && r >= 31) || (c >= 17 && c <= 27 && r >= 33)
  for (const g of [haze, warm, cool]) for (let r = 0; r < 50; r++) for (let c = 0; c < 120; c++) if (covered(c, r)) g[r][c] = ' '
  // A mug on the left strip, steam rising.
  const mug = blank()
  stamp(mug, 19, 39, ' _____\n|     |)\n|_____|')
  const steamFrames = Array.from({ length: 6 }, (_, k) => {
    const g = blank()
    for (let i = 0; i < 4; i++) { const r = 38 - ((i * 2 + k) % 8); stamp(g, 21 + ((i + k) % 2), r, ['(', ')', '~', 'S'][(i + k) % 4]) }
    return layer(g, '#a9b4c4')
  })
  const body0 = layer(haze, '#2c3550') + layer(warm, '#c98a4e') + layer(cool, '#5c7fb0') + flipbook(rainFrames, 1.2) + layer(frame, '#3e475e') + layer(sill, '#6e4f39') +
    layer(mug, '#c9a27a') + flipbook(steamFrames, 2.4) + flipbook(catFrames, 4.8)
  return scene('#0b1020', body0)
}

/** A lighthouse on a cliff at night: its beam sweeps the sky, waves roll in, spray at the rocks. */
export function lighthouse() {
  const rnd = rng(29)
  const LX = 101, LY = 13 // lantern
  // Stars, a few twinkling.
  const stars = blank(), twinkle = Array.from({ length: 4 }, () => blank())
  for (let i = 0; i < 160; i++) {
    const c = Math.floor(rnd() * 120), r = Math.floor(rnd() * 30)
    if (rnd() < 0.25) put(twinkle[i % 4], c, r, '*'); else put(stars, c, r, rnd() < 0.7 ? '.' : '+')
  }
  const starFrames = [0, 1, 2, 3].map((k) => layer(twinkle[k], '#e8eeff'))
  // Cliff on the right, grass on its top edge.
  // A flat top under the tower (row 29, from column 90), sloping down to the sea.
  const cliffEdge = (r) => (r < 29 ? 120 : Math.max(0, 90 - (r - 29) * 1.6 + Math.sin(r * 1.7) * 1.2))
  const cliff = blank(), grass = blank()
  for (let r = 29; r < 50; r++) {
    const e = Math.floor(cliffEdge(r))
    for (let c = e; c < 120; c++) put(cliff, c, r, glyph(0.55 + 0.35 * Math.sin(c * 0.9 + r * 1.3) * Math.cos(c * 0.3)))
    put(grass, e, r - 1, '"'); put(grass, e + 1, r - 1, ',')
  }
  // Tower: red and white bands, lantern room, roof.
  const white = blank(), red = blank(), lamp = blank(), roof = blank()
  for (let r = 16; r < 29; r++) { const half = 2 + Math.floor((r - 16) / 6); for (let c = LX - half; c <= LX + half; c++) put(Math.floor((r - 16) / 2) % 2 ? red : white, c, r, '█') }
  stamp(roof, LX - 3, 10, '  /^\\\n /___\\')
  stamp(lamp, LX - 3, 12, '[=@@@=]')
  stamp(white, LX - 3, 15, '|_____|')
  // Beam: a cone from the lantern turning once in 16 frames (8 s); brightest near the lamp.
  const aspect = 13.33 / 18
  // Beam: sweeps back and forth over the sky and sea on the left (145°–215°) in 16 frames.
  const beamFrames = Array.from({ length: 16 }, (_, k) => {
    const g = blank(), deg = 180 + 35 * Math.sin((k / 16) * 2 * Math.PI)
    const a0 = Math.atan2(-Math.sin(deg * Math.PI / 180), Math.cos(deg * Math.PI / 180))
    for (let r = 0; r < 44; r++) for (let c = 0; c < 120; c++) {
      const dx = (c - LX) * aspect, dy = r - LY, d = Math.hypot(dx, dy)
      if (d < 2 || d > 110) continue
      let diff = Math.atan2(dy, dx) - a0
      diff = Math.atan2(Math.sin(diff), Math.cos(diff))
      const spread = 0.11
      if (Math.abs(diff) < spread) put(g, c, r, glyph((1 - d / 110) * (1 - Math.abs(diff) / spread) * 1.25 + 0.12))
    }
    return layer(g, '#ffd98a')
  })
  // Sea: rows 36-49 left of the cliff, waves sliding left; 8 frames.
  const seaFrames = Array.from({ length: 8 }, (_, k) => {
    const deep = blank(), crest = blank(), spray = blank()
    for (let r = 36; r < 50; r++) {
      const e = Math.floor(cliffEdge(r))
      for (let c = 0; c < e; c++) {
        const v = 0.5 + 0.5 * Math.sin(c * 0.32 + r * 0.8 + k * (Math.PI / 4)) * Math.cos(c * 0.07 - r * 0.2)
        if (v > 0.82) put(crest, c, r, '~'); else if (v > 0.45) put(deep, c, r, v > 0.65 ? '-' : '.')
      }
      if ((r + k) % 3 === 0) for (let j = 1; j < 4; j++) put(spray, e - j - ((k + r) % 3), r - 1, ['*', '.', 'o'][(j + k) % 3])
    }
    return layer(deep, '#2a4f7a') + layer(crest, '#7fb0d8') + layer(spray, '#e8f2ff')
  })
  const body0 = layer(stars, '#8e9bc4') + flipbook(starFrames, 3.2) + flipbook(beamFrames, 8) + layer(cliff, '#3b3a48') + layer(grass, '#3f5e45') +
    layer(white, '#e8e8ec') + layer(red, '#c84b3c') + layer(roof, '#55505e') + layer(lamp, '#ffe08a') + flipbook(seaFrames, 2.4)
  return scene('#060a17', body0)
}
