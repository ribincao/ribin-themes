// Zen Garden. A dry garden seen from above, in low sun: raked gravel, five stones, moss, and the shade of a maple.
//
// The sand is a real surface: "sand" keeps its height, and the light only reads that. Drag the pointer and a rake goes
// through it, six tines wide; press and a pebble's rings are left. Claude at work (`busy`) sends the gardener round: a line
// crosses the garden and leaves the old pattern behind it. Each finished turn (`turns`) drops a maple leaf, up to fifteen,
// and while Claude waits on you (`asks`) the candle in the water bowl breathes.
import {
  PI, abs, atan, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, normalize, picture,
  pointers, pow, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const live = values({ busy: [0, 1], asks: [0, 1], turns: [0, 15] })

const sq = (x: number): number => x * x
const hash = (x: number, y: number, seed: number): number => {
  let h = int(int(floor(x)) * 1836311903 + int(floor(y)) * 1971215073 + int(seed) * 433494437)
  h = int(h ^ (h >>> 15))
  h = int(h * -2048144789)
  h = int(h ^ (h >>> 13))
  h = int(h * -1028477387)
  return unsigned(int(h ^ (h >>> 16))) / 4294967296
}
// Smooth noise from one read of a sheet of random texels.
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), hash(p.cell.x, p.cell.y, 2), 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}
const layered = (q: vec2, seed: number): number =>
  noise(q, seed) * 0.52 + noise(vec2(q * 2.1 + 7), seed + 1) * 0.27 + noise(vec2(q * 4.3 + 3), seed + 2) * 0.14 + noise(vec2(q * 8.9 + 5), seed + 3) * 0.07

// Everything is laid out in window heights, y up, x from the nearer side: a stone keeps its place at any width.
// Each: how far in from its side (left below 0), y, radius, how much longer than wide.
const STONES = table([
  [0.2, 0.7, 0.092, 1.25],
  [0.085, 0.555, 0.045, 0.9],
  [-0.17, 0.27, 0.105, 1.35],
  [-0.315, 0.165, 0.042, 1.1],
  [0.19, 0.2, 0.062, 1.15],
])
const COUNT = 5
const placeOf = (i: number, wide: number): vec2 => {
  const s = STONES.at(i)
  return vec2(s.x < 0 ? wide + s.x : s.x, s.y)
}
/** How far q is outside stone i, along its own rounded, uneven outline: 0 on it, below 0 within. */
const outside = (q: vec2, i: number, wide: number): number => {
  const s = STONES.at(i)
  const d = vec2(q - placeOf(i, wide))
  const a = i * 1.7 + 0.4
  const r = vec2((d.x * cos(a) + d.y * sin(a)) / s.w, (d.y * cos(a) - d.x * sin(a)) * sqrt(s.w))
  const ang = atan(r.y, r.x)
  return length(r) - s.z * (1 + 0.045 * sin(ang * 3 + i * 2) + 0.022 * sin(ang * 5 + i * 5))
}
const nearest = (q: vec2, wide: number): number => {
  let d = 9
  for (const i of [0, 1, 2, 3, 4]) {
    d = min(d, outside(q, i, wide))
  }
  return d
}

// --- The pattern the gardener leaves: rings round each stone, long lines between ----------------------------------------
const GROOVE = 0.0155 // from one furrow to the next
const wave = (d: number): number => {
  // A tine's furrow: a round valley, sharper crests.
  const s = 0.5 + 0.5 * cos((d / GROOVE) * 2 * PI)
  return pow(s, 0.8) * 2 - 1
}
const pattern = buffer({ scale: 0.56, float: 16, once: true }, p => {
  const q = vec2(p.point / size.y)
  const wide = size.x / size.y
  const d = nearest(q, wide)
  // The long lines bow a little, as an arm does.
  const line = q.y + 0.012 * sin(q.x * 2.3 + 0.6) + 0.004 * sin(q.x * 5.1)
  const rings = 1 - smoothstep(0.0855, 0.087, d)
  const h = mix(wave(line), wave(d + GROOVE * 0.5), rings)
  // Where the two meet the rake was lifted: a low bank.
  const seam = exp(-sq((d - 0.0862) / 0.0028))
  return vec4(h * (1 - seam * 0.8) + seam * 0.35, d, 0, 1)
})

// --- The sand itself ---------------------------------------------------------------------------------------------------
// x its height, y how newly it was raked (it is a touch darker, damp from below).
const front = (): number => fract(time / 26) * 1.3 - 0.15
const sand: Buffer = buffer({ scale: 0.56, float: 16 }, p => {
  const was = sand.at(p.cell)
  const rest = pattern.at(p.cell)
  let h = was.x
  let wet = was.y * exp(-dt / 14)
  // The gardener's line crosses while Claude works; the wind alone takes a minute or two.
  const pass = exp(-sq((p.uv.x - front()) / 0.02)) * live.busy
  h = mix(h, rest.x, clamp(1 - exp(-dt * (0.008 + 9 * pass)), 0, 1))
  wet = max(wet, pass * 0.6 * smoothstep(0.6, 1, pass))
  const u = size.y
  for (const k of pointers) {
    if (k.gone === 0 && k.down < 0.5) {
      const ab = vec2(k.at - k.was)
      const run = length(ab)
      if (run > 0.4) {
        const dir = vec2(ab / run)
        const ap = vec2(p.point - k.was)
        const along = dot(ap, dir)
        const across = (ap.x * dir.y - ap.y * dir.x) / u
        const w = GROOVE * 3
        const on = smoothstep(-5, 1, along) * smoothstep(run + 1.5, run - 1.5, along) * smoothstep(w + 0.002, w - 0.002, abs(across))
        // Six tines, and what they push up at the two sides.
        const cut = wave(across + GROOVE * 0.5) * 1.12 - 0.08
        h = mix(h, cut, on * smoothstep(0.4, 2, run))
        const bank = exp(-sq((abs(across) - w - 0.0035) / 0.0032)) * smoothstep(-2, 1, along) * smoothstep(run + 2, run - 1, along)
        h = mix(h, 0.95, bank * 0.6)
        wet = max(wet, on * 0.8)
      }
    }
    if (k.down > 0.5 && k.age < 0.5) {
      // A pebble dropped: rings run out from it and stay.
      const d = length(vec2(p.point - k.at)) / u
      const reach = 0.074 * smoothstep(0, 0.4, k.age + dt)
      const on = smoothstep(reach + 0.003, reach - 0.003, d)
      h = mix(h, wave(d) * (0.35 + 0.65 * smoothstep(0, 0.01, d)), on * 0.7)
      wet = max(wet, on * 0.5)
    }
  }
  return first ? vec4(rest.x, 0, 0, 1) : vec4(h, wet, 0, 1)
})

// --- Stones and moss, once: how high (r), what it is (g: 0 sand, 1 moss, 2 stone, 3 water), its shade of color (b) --------
const BOWL = [0.33, 0.115, 0.05] as const
const relief = buffer({ scale: 1, float: 16, once: true }, p => {
  const q = vec2(p.point / size.y)
  const wide = size.x / size.y
  let high = 0
  let kind = 0
  let tone = 0
  for (const i of [0, 1, 2, 3, 4]) {
    const r = STONES.at(i).z
    const d = outside(q, i, wide)
    const rag = (layered(vec2(q * 26), 11) - 0.5) * 0.028
    // Moss lies round its foot, thicker on one side.
    const lean = dot(vec2(q - placeOf(i, wide)), vec2(-0.6, 0.8)) / r
    const m = smoothstep(0.002, -0.002, d - r * (0.2 + 0.13 * lean) + rag)
    if (m > 0.5) {
      kind = max(kind, 1)
      const fluff = layered(vec2(q * 70), 13)
      high = max(high, 0.006 + 0.008 * smoothstep(0, -0.012, d - r * (0.2 + 0.13 * lean) + rag) + 0.007 * fluff)
      tone = fluff
    }
    if (d < 0) {
      kind = 2
      const t = clamp(-d / r, 0, 1)
      // A round back broken by flat faces.
      const c = vec2((q - placeOf(i, wide)) / r)
      const chip = abs(noise(vec2(c * 2.1 + i * 5), 15) - 0.5) * 0.24 + abs(noise(vec2(c * 4.7 + i * 3), 17) - 0.5) * 0.09 + noise(vec2(c * 15 + i), 19) * 0.035
      high = r * (0.92 * sqrt(clamp(1 - sq(1 - t), 0, 1)) + 0.08 - chip)
      tone = layered(vec2(c * 5 + i * 9), 21)
    }
  }
  // The water bowl, cut from one stone.
  const b = length(vec2(q - vec2(BOWL[0], BOWL[1]))) + 0.0016 * sin(atan(q.y - BOWL[1], q.x - BOWL[0]) * 4)
  if (b < BOWL[2]) {
    kind = b < BOWL[2] * 0.72 ? 3 : 2
    high = b < BOWL[2] * 0.72 ? 0.012 : 0.03 * sqrt(clamp(1 - sq((b / BOWL[2] - 0.84) / 0.17), 0, 1)) + 0.004 * noise(vec2(q * 300), 23)
    tone = 0.45 + 0.3 * noise(vec2(q * 90), 25)
  }
  return vec4(high, kind, tone, 1)
})
const SUN = normalize(vec3(-0.62, 0.5, 0.52))
// Shade the stones throw on the sand, and how the color of each point turns to the sun: once, since neither moves.
const lay = buffer({ scale: 1, once: true }, p => {
  const h = relief.sample(p.uv)
  let dark = 0
  for (let i = 1; i < 15; i++) {
    const s = 0.0085 * i
    const o = relief.sample(vec2(p.uv + (SUN.xy * s * size.y) / size)).x
    dark = max(dark, smoothstep(0, 0.012 + s * 0.16, o - h.x - s * 0.72))
  }
  // Ground darkens close under a stone from every side.
  let close = 0
  for (const a of [0, 1, 2, 3, 4, 5]) {
    const o = vec2(cos(a * 1.047), sin(a * 1.047))
    close += clamp((relief.sample(vec2(p.uv + (o * 0.014 * size.y) / size)).x - h.x) * 22, 0, 1) / 6
  }
  const e = 1 / size.y
  const l = relief.sample(vec2(p.uv - vec2(1.2, 0) / size)).x
  const r = relief.sample(vec2(p.uv + vec2(1.2, 0) / size)).x
  const d = relief.sample(vec2(p.uv - vec2(0, 1.2) / size)).x
  const t = relief.sample(vec2(p.uv + vec2(0, 1.2) / size)).x
  const n = normalize(vec3(l - r, d - t, 2.4 * e))
  return vec4(dark, close, dot(n, SUN) * 0.5 + 0.5, n.z)
})

// --- Leaves --------------------------------------------------------------------------------------------------------------
/** A maple leaf at q (its half-width 1): its cover, and how near its veins. */
const maple = (q: vec2, blur: number): vec2 => {
  const r = length(q)
  const a = atan(q.x, q.y + 0.16)
  // Seven points, the middle ones longest, each toothed.
  const f = a / 0.76
  const id = clamp(floor(f + 0.5), -3, 3)
  const t = abs(f - id)
  const long = 1 - 0.03 * id * id - 0.05 * step(2.5, abs(id))
  // Broad fingers that join well above the stem, then taper to a point.
  const edge = long * (0.44 + 0.56 * pow(clamp(1 - t * 1.95, 0, 1), 0.82)) + 0.022 * sin(t * 44) * smoothstep(0.02, 0.15, t)
  const rr = length(vec2(q.x, q.y + 0.16))
  const blade = smoothstep(blur, -blur, rr - edge) * step(abs(f), 3.55)
  const stem = smoothstep(0.03 + blur, 0.012, abs(q.x - 0.07 * sq(q.y + 0.2))) * step(-0.98, q.y) * step(q.y, -0.12)
  const vein = smoothstep(0.045, 0, abs(t) * rr) * step(rr, long * 0.92)
  return vec2(max(blade, stem * step(r, 1)), vein)
}
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
const LEAVES = 20
const leaf = (v: number, i: number, isShade: boolean) => {
  const wide = size.x / size.y
  const isOld = i < 5
  const n = i - 5
  const h1 = hash(i, 1, 41)
  const h2 = hash(i, 2, 41)
  const h3 = hash(i, 3, 41)
  // They fall to the two sides; a few came down before you did.
  const isLeft = (i % 5) < 2
  const x = isLeft ? 0.05 + 0.4 * h1 : wide - 0.05 - 0.4 * h1
  const land = vec2(x, 0.07 + 0.86 * fract(h2 + i * 0.618))
  const down = isOld ? 1 : smoothstep(0, 1, clamp(live.turns - n, 0, 1))
  const up = 1 - down
  const swing = up * sin(up * 9 + h3 * 6)
  const at = vec2(land + vec2(swing * 0.07 - up * 0.1, up * 0.24))
  const spin = h3 * 6.28 + up * 4 + 0.05 * live.busy * sin(time * 2.1 + i * 2)
  const r = (0.024 + 0.011 * h1) * (1 + up * 0.7)
  const c = corner(v)
  const flat = 1 - 0.55 * up * abs(sin(up * 8))
  const l = vec2(c.x * r * flat, c.y * r)
  const turned = vec2(l.x * cos(spin) - l.y * sin(spin), l.x * sin(spin) + l.y * cos(spin))
  const off = isShade ? vec2(vec2(0.0042, -0.0036) + vec2(0.13, -0.11) * up) : vec2(0, 0)
  const pos = vec2((at + turned + off) * size.y / size)
  const show = isOld ? 1 : smoothstep(0, 0.12, down)
  return { at: vec2(pos * 2 - 1), a: vec4(c, h2, show), b: vec4(1.4 / (r * size.y), up, h3, 0), hide: show < 0.01 }
}

const scene2 = picture(p => {
  const u = size.y / 945
  const q = vec2(p.point / size.y)
  const wide = size.x / size.y
  const what = relief.sample(p.uv)
  const lit = lay.sample(p.uv)
  const e = vec2(1.1 * u, 0)
  // The sand's slope, straight off its height.
  const s0 = sand.sample(p.uv)
  const slope = vec2(
    sand.sample(vec2(p.uv + e / size)).x - sand.sample(vec2(p.uv - e / size)).x,
    sand.sample(vec2(p.uv + e.yx / size)).x - sand.sample(vec2(p.uv - e.yx / size)).x,
  )
  // Quieter where the words are.
  const mid = smoothstep(0.42, 0.22, abs(p.uv.x - 0.52))
  const deep = mix(0.46, 0.17, mid)
  const n = normalize(vec3(-slope.x * deep, -slope.y * deep, 1))
  const sun = max(dot(n, SUN), 0) / SUN.z
  const grit = dice.sample(vec2(p.point / (1.5 * u * 256))).xy
  const coarse = noise(vec2(p.point / (2.6 * u)), 27)
  const drift = layered(vec2(q * 2.2), 29)
  let c = mix(vec3(0.83, 0.795, 0.725), vec3(0.9, 0.87, 0.805), drift)
  c = vec3(c * (0.9 + 0.13 * coarse + 0.07 * grit.x) * (1 - 0.16 * s0.y) * (0.94 + 0.06 * smoothstep(-1, 0.4, s0.x)))
  c = vec3(c * (0.3 + 0.7 * sun))

  // Moss, stone, water.
  const isMoss = smoothstep(0.4, 0.6, what.y) * smoothstep(1.6, 1.4, what.y)
  const isStone = smoothstep(1.45, 1.6, what.y) * smoothstep(2.6, 2.4, what.y)
  const isWater = smoothstep(2.45, 2.6, what.y)
  const face = clamp(lit.z * 2 - 1, 0, 1)
  const moss = vec3(mix(vec3(0.15, 0.23, 0.07), vec3(0.45, 0.52, 0.17), what.z) * (0.42 + 1.05 * face))
  c = mix(c, moss, isMoss)
  const lichen = smoothstep(0.62, 0.7, what.z)
  const rock = vec3(mix(vec3(0.33, 0.33, 0.335), vec3(0.56, 0.54, 0.505), what.z) * (0.42 + 1.15 * face) + vec3(0.09, 0.1, 0.07) * lichen)
  c = mix(c, rock, isStone)

  // Shade: the stones', then the maple's, moving.
  const breeze = 0.35 + live.busy
  const g = vec2(q + vec2(sin(time * 0.5) * 0.005, sin(time * 0.37 + 1) * 0.004) * breeze)
  const leaves = noise(vec2(g * 7.5 + 3), 31) * 0.55 + noise(vec2(g * 17 + vec2(sin(time * 0.8), cos(time * 0.63)) * 0.09 * breeze), 33) * 0.45
  const reach = smoothstep(0.95, 0.1, length(vec2((q.x - wide * 1.02) * 0.75, q.y - 1.05))) + smoothstep(0.62, 0.05, length(vec2(q.x * 0.8, q.y - 1.02))) * 0.9
  const dapple = smoothstep(0.5, 0.66, leaves + reach * 0.42 - 0.16) * smoothstep(0.02, 0.4, reach)
  const shade = max(lit.x * (1 - isStone * 0.35), dapple * 0.52)
  c = vec3(c * mix(vec3(1), vec3(0.47, 0.51, 0.62), shade) * (1 - 0.4 * lit.y))

  // The bowl: still water, rings now and then, and a candle afloat in it.
  const w = vec2(q - vec2(BOWL[0], BOWL[1]))
  const wr = length(w) / (BOWL[2] * 0.72)
  const breath = 1 - live.asks * (0.5 + 0.5 * cos(time * 2.1))
  const flame = (0.82 + 0.1 * sin(time * 3.1) + 0.08 * sin(time * 5.3 + 1)) * mix(0.75, 1.9 * breath + 0.25, live.asks)
  const ring = sin(wr * 26 - time * 2.4) * 0.5 * smoothstep(1, 0.2, wr)
  const sky = noise(vec2(w * 22 + ring * 0.12 + 5), 35)
  let water = vec3(mix(vec3(0.09, 0.13, 0.14), vec3(0.42, 0.5, 0.5), smoothstep(0.42, 0.75, sky)) + vec3(0.05) * ring)
  water = vec3(water + vec3(1, 0.55, 0.2) * exp(-wr * wr * 5) * 0.7 * flame)
  const cup = smoothstep(0.31, 0.27, wr)
  water = mix(water, vec3(0.93, 0.86, 0.72), cup)
  water = mix(water, vec3(vec3(1, 0.8, 0.42) * (0.7 + 0.4 * flame)), smoothstep(0.24, 0.05, wr))
  water = mix(water, vec3(1, 0.97, 0.86), smoothstep(0.1, 0.05, wr))
  c = mix(c, water, isWater)
  const near = length(w)
  c = vec3(c + vec3(1, 0.5, 0.16) * exp(-near * near * 190) * 0.42 * flame * (1 - isWater) * (0.25 + 0.75 * live.asks))

  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - vec3(0.2, 0.23, 0.26) * smoothstep(0.3, 0.75, length(v))))
  return vec4(vec3(c * vec3(1.02, 1, 0.965) + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})
const underLeaf = shapes(
  { count: 4, instances: LEAVES, draw: 'strip', cover: 0.05 },
  (v, i) => leaf(v, i, true),
  s => {
    const a = maple(s.a.xy, s.b.x * 1.5 + 0.12 + 0.4 * s.b.y).x * s.a.w * (0.42 - 0.25 * s.b.y)
    return vec4(vec3(vec3(0.1, 0.09, 0.12) * a), a)
  },
)
const leaves = shapes(
  { count: 4, instances: LEAVES, draw: 'strip', cover: 0.05 },
  (v, i) => leaf(v, i, false),
  s => {
    const q = s.a.xy
    const m = maple(q, max(s.b.x, 0.02))
    const a = m.x * s.a.w
    const hue = s.a.z
    const base = mix(vec3(0.76, 0.13, 0.07), hue > 0.6 ? vec3(0.93, 0.5, 0.1) : vec3(0.86, 0.27, 0.08), 0.35 + 0.65 * smoothstep(-0.8, 0.9, q.y + (s.b.z - 0.5)))
    const c = vec3(base * (0.86 + 0.24 * noise(vec2(q * 3 + s.b.z * 20), 51) + 0.12 * (q.y - q.x)) * (1 - 0.22 * m.y))
    return vec4(vec3(c * a), a)
  },
)

export default shader({ fps: 30, passes: [dice, pattern, sand, relief, lay, scene2, underLeaf, leaves] })
