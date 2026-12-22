// Sky Lanterns. Pingxi on the night of the festival: a river valley, and paper lanterns going up with a wish on each.
//
// Press anywhere and a lantern leaves your hand. "fleet" keeps every one you let go: it fills with hot air, climbs, leans
// with the wind, is nudged by a passing pointer, and grows small as it goes. All of them light the haze and the river.
// Claude at work (`busy`) sends up more from the village, each finished turn (`turns`) lets three go together, and while
// Claude waits on you (`asks`) the flames sink and rise like a breath.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, picture, pointers, pow,
  shader, shapes, sin, size, smoothstep, step, table, time, unsigned, values, vec2, vec3, vec4,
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
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), 0, 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}
const layered = (q: vec2, seed: number): number =>
  noise(q, seed) * 0.52 + noise(vec2(q * 2.1 + 7), seed + 1) * 0.27 + noise(vec2(q * 4.3 + 3), seed + 2) * 0.14 + noise(vec2(q * 8.9 + 5), seed + 3) * 0.07

const SHORE = 0.185 // Where the river meets the far bank
const flame = (seed: number): number =>
  (0.93 + 0.07 * sin(time * (2.1 + seed) + seed * 40)) * (1 - live.asks * (0.28 + 0.28 * sin(time * 2.1 + seed)))

// --- The valley, painted once: color, and in alpha how much is hill --------------------------------------------------------
const valley = buffer({ scale: 1, once: true }, p => {
  const q = vec2(p.point / size.y)
  const wide = size.x / size.y
  const y = q.y
  const haze = layered(vec2(q.x * 2.2, y * 3.4), 3)
  let c = mix(vec3(0.115, 0.085, 0.165), vec3(0.012, 0.02, 0.062), smoothstep(SHORE, 0.92, y + (haze - 0.5) * 0.2))
  c = vec3(c + vec3(0.2, 0.085, 0.045) * exp(-(y - SHORE) * 5.4) * (0.45 + 0.9 * haze))
  // Stars, fewer toward the glow.
  const cell = vec2(q * 64)
  const h = hash(cell.x, cell.y, 5)
  const spot = vec2(fract(cell) - 0.5 - (vec2(hash(cell.x, cell.y, 6), hash(cell.x, cell.y, 7)) - 0.5) * 0.7)
  const bright = pow(hash(cell.x, cell.y, 8), 6)
  c = vec3(c + mix(vec3(1, 0.86, 0.72), vec3(0.72, 0.84, 1), hash(cell.x, cell.y, 9)) * step(0.68, h) * smoothstep(0.05 + 0.055 * bright, 0, length(spot)) * (0.22 + 0.9 * bright) * smoothstep(0.35, 0.8, y))
  // Three folds of hills, steep and round-backed as they are there, the nearer the darker.
  let hill = 0
  for (const k of [0, 1, 2]) {
    const x = q.x * (1.5 + 0.55 * k) + k * 9.7
    const side = abs(q.x / wide - 0.47) * 2
    const top = SHORE + 0.045 + (0.055 + 0.17 * side * side * (1 - 0.24 * k)) * (0.35 + 1.05 * noise(vec2(x, k), 11)) + 0.022 * noise(vec2(x * 4.6, k), 13) + 0.006 * noise(vec2(x * 26, k), 15) - 0.03 * k
    const inside = smoothstep(-0.0015, 0.002, top - y)
    const trees = noise(vec2(q.x * 60, y * 84), 17)
    const foot = smoothstep(top - SHORE, 0, y - SHORE)
    const tone = vec3(mix(vec3(0.05, 0.048, 0.1), vec3(0.013, 0.016, 0.034), k / 2) * (0.8 + 0.4 * trees) + vec3(0.17, 0.075, 0.035) * foot * foot * (0.62 - 0.2 * k))
    c = mix(c, tone, inside)
    hill = max(hill, inside)
  }
  // The village on the bank: roofs, and windows with somebody in.
  for (const k of [0, 1]) {
    const w = 0.03 - 0.006 * k
    const id = floor(q.x / w)
    const f = fract(q.x / w)
    const lives = smoothstep(0.5, 0.72, noise(vec2(q.x * 3.7 + 4, 0), 19) + 0.2 * smoothstep(0.62, 0.95, q.x / wide))
    const tall = (0.02 + 0.026 * hash(id, k, 21)) * lives * (1 - 0.25 * k)
    const roof = SHORE + tall + 0.006 * (1 - abs(f * 2 - 1)) * lives
    const house = smoothstep(0.001, -0.001, y - roof) * step(SHORE - 0.002, y) * step(0.002, tall)
    c = mix(c, vec3(0.026, 0.02, 0.03), house * 0.94)
    const pane = vec2(fract(f * 3) - 0.5, fract((y - SHORE) / 0.0125) - 0.5)
    const on = step(0.66, hash(id * 3 + floor(f * 3), floor((y - SHORE) / 0.0125), 23 + k))
    c = vec3(c + vec3(1, 0.6, 0.24) * smoothstep(0.32, 0.2, abs(pane.x)) * smoothstep(0.36, 0.24, abs(pane.y)) * on * step(y, SHORE + tall - 0.003) * step(SHORE + 0.003, y) * house * (0.3 + 0.6 * hash(id * 3 + floor(f * 3), floor((y - SHORE) / 0.0125), 27)))
  }
  return vec4(c, hill)
})

// --- The lanterns you let go -------------------------------------------------------------------------------------------
// Row 0: x, y (0 to 1), how near (its size), its age in seconds, below 0 for none. Row 1: its speed, its seed, a spare.
// Texel 30 counts presses (x) and turns (y); texel 31 is the pointer, eased, with how fast it goes.
const HELD = 24
const WISHES = 6
const FLEET = 32
const fleet: Buffer = buffer({ size: [FLEET, 2], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const count = fleet.at(vec2(30, 0))
  const hand = fleet.at(vec2(31, 0))
  let pressed = 0
  let at = vec2(0.5, 0.5)
  let aim = hand.xy
  for (const q of pointers) {
    if (q.down > 0.5 && q.age === 0) {
      pressed = 1
      at = q.where.xy
    }
    if (q.gone === 0 && q.down < 0.5) {
      aim = q.where.xy
    }
  }
  const isTurn = live.turns > count.y + 0.6
  if (i === 30) {
    const seen = first ? live.turns : isTurn ? floor(live.turns + 0.5) : min(count.y, live.turns + 0.5)
    return vec4(first ? 0 : count.x + pressed, seen, 0, 1)
  }
  if (i === 31) {
    const to = first ? aim : mix(hand.xy, aim, 1 - exp(-dt * 9))
    return vec4(to, vec2((to - hand.xy) / max(dt, 0.008)))
  }
  const a = fleet.at(vec2(i, 0))
  const b = fleet.at(vec2(i, 1))
  let pos = vec4(a)
  let go = vec4(b)
  const mine = pressed > 0.5 && i < HELD && count.x % HELD === i
  const three = isTurn && i >= HELD && i < HELD + WISHES && floor((i - HELD) / 3) === floor(live.turns + 0.5) % 2
  if (first) {
    pos = vec4(0, 0, 0, -1)
    go = vec4(0)
  } else if (mine) {
    pos = vec4(at, 1, 0.001)
    go = vec4(0, 0, fract(count.x * 0.381 + 0.13), 0)
  } else if (three) {
    const n = (i - HELD) % 3
    pos = vec4(0.79 + 0.075 * n, SHORE - 0.03 - 0.02 * (n % 2), 0.92 - 0.12 * n, 0.001 + 0.0001 * n)
    go = vec4(0, 0, fract(n * 0.25 + 0.05 + live.turns * 0.31), 1)
  } else if (pos.w > 0) {
    // Hot air lifts it; a slow wind leans on it, and so does your hand going by.
    const seed = go.z
    const warm = smoothstep(0, 2.2, pos.w - (i % 3) * 0.5 * go.w)
    const wind = (noise(vec2(pos.x * 2.4 + time * 0.07, pos.y * 2 + seed * 5), 25) - 0.44) * 0.052
    const off = vec2((pos.xy - hand.xy) * vec2(size.x / size.y, 1))
    const near = exp(-dot(off, off) / 0.012) * smoothstep(0.4, 1.4, pos.w)
    const want = vec2(wind + sin(time * 0.7 + seed * 30) * 0.006, (0.05 + 0.016 * seed) * warm * (0.42 + 0.58 * pos.z))
    let v = mix(go.xy, want, 1 - exp(-dt * 1.3))
    v = vec2(v + (hand.zw * 0.9 + off * 0.5) * near * dt)
    pos = vec4(vec2(pos.xy + v * dt), pos.z * exp(-dt * 0.034 * warm), pos.w + dt)
    go = vec4(v, seed, go.w)
    if (pos.y > 1.12 || pos.w > 70) {
      pos = vec4(0, 0, 0, -1)
    }
  }
  return p.cell.y < 0.5 ? pos : go
})

// Four words to wish on a lantern, a stroke a row: from x, y to x, y. 平 安 大 吉
const STROKES = table([
  [-0.6, 0.8, 0.62, 0.84], [-0.42, 0.55, -0.24, 0.24], [0.44, 0.58, 0.22, 0.22], [-0.95, 0.02, 0.95, 0.06], [0, 0.82, 0, -1], [0, 0.82, 0, -1], [0, 0.82, 0, -1], [0, 0.82, 0, -1],
  [0, 1, 0.06, 0.8], [-0.82, 0.64, 0.84, 0.68], [-0.82, 0.64, -0.9, 0.36], [0.84, 0.68, 0.68, 0.42], [-0.08, 0.46, -0.44, -0.28], [-0.44, -0.28, 0.62, -0.96], [0.42, 0.1, -0.66, -0.98], [-0.95, 0.06, 0.95, 0.1],
  [-0.88, 0.3, 0.88, 0.36], [0, 0.98, -0.06, 0.22], [-0.06, 0.22, -0.82, -0.94], [0.02, 0.22, 0.88, -0.92], [0.02, 0.22, 0.88, -0.92], [0.02, 0.22, 0.88, -0.92], [0.02, 0.22, 0.88, -0.92], [0.02, 0.22, 0.88, -0.92],
  [-0.84, 0.66, 0.84, 0.7], [0, 1, 0, 0.28], [-0.56, 0.26, 0.56, 0.29], [-0.56, -0.12, 0.56, -0.09], [-0.56, -0.12, -0.5, -0.9], [0.56, -0.09, 0.5, -0.9], [-0.5, -0.86, 0.5, -0.86], [-0.5, -0.86, 0.5, -0.86],
])
/** Paper, by a lantern's seed: vermilion, orange, yellow, rose. */
const paperOf = (seed: number): vec3 =>
  seed < 0.45 ? vec3(1, 0.2, 0.05) : seed < 0.74 ? vec3(1, 0.36, 0.06) : seed < 0.9 ? vec3(1, 0.54, 0.1) : vec3(1, 0.2, 0.24)
/** The bag: half its width at height y, 0 at the mouth to 1 at the crown. */
const girth = (y: number): number => (0.37 + 0.2 * smoothstep(0, 0.72, y)) * pow(clamp(1 - pow(max(y - 0.62, 0) / 0.385, 2.6), 0, 1), 0.5)
const bag = (q: vec2, seed: number, blur: number, power: number): vec4 => {
  const w = girth(clamp(q.y, 0, 1))
  const m = smoothstep(blur, -blur, abs(q.x) - w) * smoothstep(-blur, blur, q.y) * smoothstep(1.004 + blur, 1.004 - blur, q.y)
  const round = q.x / max(w, 0.05)
  // Lit from the mouth: nearly white by the flame, deep at the crown and where the paper turns away.
  const heat = exp(-(sq(q.x * 1.7) + sq((q.y - 0.06) * 1.45)) * 2.3)
  const rib = smoothstep(0.075, 0, abs(abs(round) - 0.56)) * 0.2 + smoothstep(0.05, 0, abs(round)) * 0.05
  const crease = 0.06 * sin(q.y * 46 + round * 5 + seed * 30) * (1 - heat)
  const paper = paperOf(seed)
  const lum = (0.62 + 2.2 * heat) * (1 - 0.42 * round * round) * (1 - rib) * (1 + crease)
  let c = vec3(mix(paper, vec3(1, 0.78, 0.4), heat * 0.82) * lum)
  const hoop = smoothstep(0.022 + blur, 0.006, abs(q.y - 0.018))
  c = mix(c, vec3(1, 0.86, 0.55), hoop * 0.45)
  return vec4(vec3(c * m * power), m)
}

// --- Light ----------------------------------------------------------------------------------------------------------------
const lit = buffer({ float: 16 })
const CROWD = 170
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
// The village's own: small ones far off, a few that come by close.
const crowd = shapes(
  { count: 4, instances: CROWD, draw: 'strip', cover: 0.16, into: lit, clear: true },
  (v, i) => {
    const u = size.y / 945
    // The far ones first, so the near ones pass in front.
    const near = pow((i + 0.5) / CROWD, 5)
    const h1 = hash(i, 1, 31)
    const h2 = hash(i, 2, 31)
    const h3 = hash(i, 3, 31)
    const r = mix(2.6, 25, near) * (0.8 + 0.4 * h3) * u
    const climb = 0.0052 + 0.008 * near + 0.0035 * h3
    const t = fract(h2 + time * climb)
    // They leave the bank by the village and spread as they climb, most of them to the sides of the words.
    const side = h1 < 0.36 ? h1 * 0.72 : h1 < 0.5 ? 0.26 + (h1 - 0.36) * 3 : 0.68 + (h1 - 0.5) * 0.64
    const x = mix(mix(0.82, 0.16, step(h1, 0.4)), side, smoothstep(0, 0.4 + 0.3 * h3, t)) + 0.012 * sin(time * 0.23 + i) * (0.4 + near) + 0.02 * sin(t * 9 + i * 2)
    const y = SHORE + 0.01 + t * (1.02 - 0.2 * (1 - near)) * 0.86
    // More of them while Claude works.
    const here = smoothstep(h3 - 0.06, h3 + 0.06, 0.52 + 0.5 * live.busy)
    const show = here * smoothstep(0, 0.04, t) * smoothstep(1, 0.86, t)
    const hand = fleet.at(vec2(31, 0)).xy
    const off = vec2((vec2(x, y) - hand) * vec2(size.x / size.y, 1))
    const pushed = vec2(vec2(x, y) + off * exp(-dot(off, off) / 0.01) * 0.35 * near)
    const c = corner(v)
    const tilt = 0.09 * sin(time * 0.5 + i)
    const local = vec2(c.x * 0.66, c.y * 0.56 + 0.5)
    const turned = vec2(local.x - (local.y - 0.4) * tilt, local.y + local.x * tilt)
    const at = vec2(pushed + (vec2(turned.x, turned.y - 0.4) * r * 2) / size)
    return { at: vec2(at * 2 - 1), a: vec4(local, hash(i, 4, 31), show * flame(h1) * mix(0.62, 1, near)), b: vec4(1 / max(r * 2, 1), 0, 0, 0), hide: show < 0.01 }
  },
  s => vec4(bag(s.a.xy, s.a.z, max(s.b.x, 0.01), 1) * s.a.w),
)
const yours = shapes(
  { count: 4, instances: HELD + WISHES, draw: 'strip', cover: 0.5, into: lit },
  (v, i) => {
    const u = size.y / 945
    const a = fleet.at(vec2(i, 0))
    const b = fleet.at(vec2(i, 1))
    const c = corner(v)
    const grow = smoothstep(0, 0.7, a.w)
    const r = 47 * a.z * u * (0.55 + 0.45 * grow)
    const local = vec2(c.x * 0.66, c.y * 0.56 + 0.5)
    const tilt = clamp(-b.x * 3.4 + 0.045 * sin(time * 0.9 + b.z * 30), -0.4, 0.4)
    const turned = vec2(local.x - (local.y - 0.4) * tilt, local.y + local.x * tilt)
    const at = vec2(a.xy + (vec2(turned.x, turned.y - 0.4) * r * 2) / size)
    const light = grow * smoothstep(1.1, 0.96, a.y) * flame(b.z)
    return { at: vec2(at * 2 - 1), a: vec4(local, b.z, light), b: vec4(1 / max(r * 2, 1), i, 0, 0), hide: a.w < 0 }
  },
  s => {
    const blur = max(s.b.x, 0.004)
    const q = s.a.xy
    const base = bag(q, s.a.z, blur, 1)
    // The wish, in ink, on the side that faces you.
    const word = floor(fract(s.a.z * 7.3 + s.b.y * 0.25) * 3.999)
    const g = vec2(q.x / 0.215, (q.y - 0.5) / 0.215)
    let d = 9
    for (let k = 0; k < 8; k++) {
      const st = STROKES.at(word * 8 + k)
      const ab = vec2(st.zw - st.xy)
      const ap = vec2(g - st.xy)
      const t = clamp(dot(ap, ab) / max(dot(ab, ab), 0.001), 0, 1)
      // A brush: heavy where it lands, light where it leaves.
      d = min(d, length(vec2(ap - ab * t)) - mix(0.135, 0.075, t))
    }
    const ink = smoothstep(blur * 5, -blur * 2, d) * 0.88
    return vec4(vec4(base.rgb * (1 - ink), base.a) * s.a.w)
  },
)

// The same light spread through the air, in a small sheet of its own whose smaller copies are the wider halos.
const air = buffer({ size: [256, 160], float: 16, filter: 'mipmap' }, p => {
  let c = vec3(0)
  for (const j of [-1.5, -0.5, 0.5, 1.5]) {
    for (const i of [-1.5, -0.5, 0.5, 1.5]) {
      c = vec3(c + lit.sample(vec2(p.uv + vec2(i / 1024, j / 640))).rgb)
    }
  }
  return vec4(vec3(c / 16), 1)
})
const night = picture(p => {
  const u = size.y / 945
  const y = p.uv.y
  // Below the bank the river gives it all back, broken by ripples.
  const depth = max(SHORE - y, 0)
  const isRiver = smoothstep(0.0012, -0.0012, y - SHORE)
  const fine = noise(vec2(p.point.x / (46 * u), (p.point.y / (5 * u)) * (1 - depth * 2) - time * 0.7), 41) - 0.5
  const broad = noise(vec2(p.point.x / (150 * u) + time * 0.12, p.point.y / (15 * u) + time * 0.25), 43) - 0.5
  const wave = (fine * 0.6 + broad) * (0.004 + depth * 0.11)
  const at = vec2(p.uv.x + wave * 0.5 * isRiver, mix(y, SHORE + depth * 1.75 + abs(wave) * 1.5, isRiver))

  const land = valley.sample(at)
  let c = vec3(land.rgb * mix(1, 0.62, isRiver))
  const lamp = lit.sample(at)
  // Air full of smoke: each light swells into it, more over the hills' feet.
  let swell = vec3(0)
  for (const l of [0.6, 2, 3.2, 4.4]) {
    // Read off its grid a little, or the widest halos show their squares.
    const o = vec2(vec2(0.55, 0.35) * pow(2, l) / vec2(256, 160))
    swell = vec3(swell + (air.sample(vec2(at + o), l).rgb + air.sample(vec2(at - o), l).rgb) * (0.13 + 0.085 * l))
  }
  const thick = 0.7 + 0.75 * layered(vec2(p.uv.x * 3 - time * 0.012, y * 4 + time * 0.006), 45)
  c = vec3(c + swell * thick * mix(1, 0.8, isRiver) * vec3(1, 0.74, 0.55))
  c = mix(c, vec3(c * (1 - lamp.a) + lamp.rgb * 1.12), mix(1, 0.8, isRiver))
  // The water's own dark, and glints on it.
  c = vec3(c * mix(1, 0.8 - depth * 1.4, isRiver) + vec3(1, 0.62, 0.32) * isRiver * smoothstep(0.24, 0.42, fine + broad * 0.6) * (0.02 + dot(swell, vec3(0.4))))
  c = vec3(c + vec3(0.4, 0.2, 0.11) * exp(-sq((y - SHORE) * 260)) * 0.4)
  // Low mist drifting on the river.
  const mist = layered(vec2(p.uv.x * 4 - time * 0.02, y * 13), 49)
  c = mix(c, vec3(vec3(0.16, 0.1, 0.115) + swell * 0.6), smoothstep(0.4, 0.8, mist) * exp(-sq((y - SHORE - 0.012) * 17)) * 0.5)

  const v = vec2(p.uv - 0.5)
  c = vec3(c * (1 - 0.5 * dot(v, v)))
  c = vec3(1 - exp(-c * 1.28))
  return vec4(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

export default shader({ fps: 30, passes: [dice, valley, fleet, lit, crowd, yours, air, night] })
