// Soap Bubble. Bubbles over a meadow at the end of the day, and in their skins the colors a soap film really has.
//
// Light bounces off the film's front and its back, and the two meet: which colors survive depends on how thick the film is
// and how steeply you look. "colors" works that out once, wavelength by wavelength, for every thickness and slant. "film"
// is the thickness, a skin of water that drains, swirls and is stirred by the pointer. Press the air to blow a bubble,
// press a big one and it wobbles. Claude at work (`busy`) stirs the skins and sends up more, each finished turn (`turns`)
// blows a string of three, and while Claude waits on you (`asks`) the evening light in them breathes.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, normalize, picture, pointers,
  pow, shader, shapes, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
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

// --- The colors of a film: across, its thickness from 0 to 1100 nm; up, how squarely it is seen -----------------------------
const bell = (x: number, at: number, left: number, right: number): number => exp(-0.5 * sq((x - at) / (x < at ? left : right)))
const colors = buffer({ size: [512, 32], float: 16, once: true }, p => {
  const thick = p.uv.x * 1100
  const cosAir = 0.04 + 0.96 * p.uv.y
  const n = 1.333
  const cosIn = sqrt(1 - (1 - cosAir * cosAir) / (n * n))
  // How much one face gives back, the mean of both polarizations.
  const s = sq((cosAir - n * cosIn) / (cosAir + n * cosIn))
  const t = sq((n * cosAir - cosIn) / (n * cosAir + cosIn))
  const face = (s + t) / 2
  let xyz = vec3(0)
  for (let i = 0; i < 24; i++) {
    const wave = 400 + 12.6 * (i + 0.5)
    const phase = (4 * PI * n * thick * cosIn) / wave
    // Two faces, the first turning the wave over: they cancel where the film is thinnest.
    const back = (2 * face * (1 - cos(phase))) / (1 + face * face - 2 * face * cos(phase))
    // The eye's three answers to a wavelength (Wyman's fit).
    const x = 1.056 * bell(wave, 599.8, 37.9, 31) + 0.362 * bell(wave, 442, 16, 26.7) - 0.065 * bell(wave, 501.1, 20.4, 26.2)
    const y = 0.821 * bell(wave, 568.8, 46.9, 40.5) + 0.286 * bell(wave, 530.9, 16.3, 31.1)
    const z = 1.217 * bell(wave, 437, 11.8, 36) + 0.681 * bell(wave, 459, 26, 13.8)
    xyz = vec3(xyz + (vec3(x, y, z) * back * 12.6) / 106.9)
  }
  return vec4(
    max(3.2406 * xyz.x - 1.5372 * xyz.y - 0.4986 * xyz.z, 0),
    max(-0.9689 * xyz.x + 1.8758 * xyz.y + 0.0415 * xyz.z, 0),
    max(0.0557 * xyz.x - 0.204 * xyz.y + 1.057 * xyz.z, 0),
    1,
  )
})

// --- The evening, once ------------------------------------------------------------------------------------------------------
const HORIZON = 0.2
const evening = buffer({ scale: 0.5, once: true }, p => {
  const q = vec2(p.point / size.y)
  const wide = size.x / size.y
  const y = q.y
  const cloud = noise(vec2(q.x * 1.5, y * 5), 3) * 0.6 + noise(vec2(q.x * 3.4 + 2, y * 12), 5) * 0.4
  let c = mix(vec3(0.06, 0.1, 0.15), vec3(0.012, 0.024, 0.06), smoothstep(0.3, 1.05, y))
  c = mix(vec3(0.27, 0.14, 0.105), c, smoothstep(HORIZON - 0.02, 0.56, y + (cloud - 0.5) * 0.12))
  // The sun has just gone, at the right.
  const glow = length(vec2((q.x - wide * 0.83) * 0.62, (y - HORIZON) * 1.35))
  c = vec3(c + vec3(0.55, 0.25, 0.09) * exp(-glow * glow * 11) + vec3(0.12, 0.05, 0.05) * exp(-glow * 3))
  // Far trees, then the meadow, all out of focus.
  const far = HORIZON + 0.035 + 0.05 * noise(vec2(q.x * 3.1, 1), 7) + 0.014 * noise(vec2(q.x * 11, 1), 9)
  c = mix(c, vec3(vec3(0.05, 0.062, 0.07) + vec3(0.14, 0.055, 0.02) * exp(-sq((q.x - wide * 0.83) * 1.6))), smoothstep(0.02, -0.03, y - far))
  const field = HORIZON - 0.012 + 0.012 * sin(q.x * 2.2 + 1)
  const blades = noise(vec2(q.x * 2.4, y * 34), 11) * 0.6 + noise(vec2(q.x * 7, y * 60), 12) * 0.4
  const turf = vec3(mix(vec3(0.028, 0.05, 0.042), vec3(0.1, 0.11, 0.045), blades * smoothstep(0, field, y)) + vec3(0.16, 0.075, 0.02) * exp(-sq((q.x - wide * 0.83) * 1.3)) * sq(y / field) * blades)
  c = mix(c, turf, smoothstep(0.012, -0.014, y - field))
  // Lights far off and drops on the grass: round spots, as a lens gives them.
  for (const k of [0, 1, 2]) {
    const n = 7 + 5 * k
    const g = vec2(q * n + vec2(0, k * 3.3))
    const id = floor(g)
    const h = hash(id.x, id.y, 13 + k)
    const at = vec2(fract(g) - 0.5 - (vec2(hash(id.x, id.y, 17 + k), hash(id.x, id.y, 21 + k)) - 0.5) * 0.5)
    const r = 0.13 + 0.12 * hash(id.x, id.y, 25 + k)
    const row = exp(-sq((y - HORIZON + 0.05 - 0.05 * k) / (0.06 + 0.02 * k)))
    const d = length(at)
    c = vec3(c + mix(vec3(0.95, 0.56, 0.22), vec3(0.5, 0.75, 0.55), step(0.6, hash(id.x, id.y, 29 + k))) * smoothstep(r, r * 0.86, d) * (0.6 + 0.4 * smoothstep(r * 0.5, r, d)) * step(0.62, h) * row * 0.26)
  }
  return vec4(sqrt(clamp(c, vec3(0), vec3(1))), 1)
})

// --- The skin of water -------------------------------------------------------------------------------------------------------
// Two big ones hang at the sides. Each: how far in from its side (left below 0), y, radius, all in window heights.
const homeOf = (i: number, wide: number): vec3 => {
  const at = i < 0.5 ? vec3(wide - 0.215, 0.575, 0.186) : vec3(0.165, 0.37, 0.104)
  return vec3(at.x + 0.012 * sin(time * 0.31 + i * 2), at.y + 0.016 * sin(time * 0.43 + i * 3), at.z)
}
// Texel 0, 1: how the big ones wobble (stretch, its speed, where from). 2: the pointer, eased. 3: presses and turns counted.
const wobble: Buffer = buffer({ size: [4, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const was = wobble.at(p.cell)
  const wide = size.x / size.y
  let aim = was.xy
  let hit = 0
  let from = was.z
  let pressed = 0
  for (const k of pointers) {
    const q = vec2(k.at / size.y)
    if (k.gone === 0 && k.down < 0.5) {
      aim = k.where.xy
    }
    if (k.down > 0.5 && k.age === 0) {
      pressed = 1
      if (i < 2) {
        const b = homeOf(i, wide)
        const d = vec2(q - b.xy)
        if (length(d) < b.z * 1.25) {
          hit = 1
          from = d.x < 0 ? 0 : 1
        }
      }
    }
  }
  if (first) {
    return i === 2 ? vec4(aim, 0, 0) : i === 3 ? vec4(0, live.turns, 0, 1) : vec4(0)
  }
  if (i === 2) {
    const to = mix(was.xy, aim, 1 - exp(-dt * 10))
    return vec4(to, vec2((to - was.xy) / max(dt, 0.008)))
  }
  if (i === 3) {
    const isTurn = live.turns > was.y + 0.6
    return vec4(was.x + pressed, isTurn ? floor(live.turns + 0.5) : min(was.y, live.turns + 0.5), 0, 1)
  }
  // A spring that rings a few times and dies.
  const v = (was.y - was.x * 80 * dt) * exp(-dt * 2.4) + hit * 0.85
  return vec4(was.x + v * dt, v, from, 1)
})
const film: Buffer = buffer({ size: [256, 256], float: 16 }, p => {
  const wide = size.x / size.y
  // The skin as a disc: middle at the middle, rim at 1.
  const q = vec2(p.uv * 2 - 1)
  const t = time * (0.05 + 0.03 * live.busy)
  const e = 0.12
  const psi = (o: vec2): number => noise(vec2(o * 1.9 + vec2(t, -t * 0.7)), 31) + 0.5 * noise(vec2(o * 4.1 + vec2(-t * 1.6, t)), 33)
  const drift = vec2(psi(vec2(q + vec2(0, e))) - psi(vec2(q - vec2(0, e))), psi(vec2(q - vec2(e, 0))) - psi(vec2(q + vec2(e, 0))))
  let v = vec2(drift * (0.17 + 0.3 * live.busy))
  // The pointer over either big one drags its skin; both share it.
  const hand = wobble.at(vec2(2, 0))
  for (const i of [0, 1]) {
    const b = homeOf(i, wide)
    const at = vec2((vec2(hand.x * wide, hand.y) - b.xy) / b.z)
    const push = vec2(clamp(vec2(hand.zw * vec2(wide, 1)) / b.z, vec2(-5), vec2(5)))
    v = vec2(v + push * 0.42 * exp(-dot(vec2(q - at), vec2(q - at)) / 0.09) * smoothstep(1.25, 0.95, length(at)))
  }
  const back = vec2(q - v * dt)
  const was = film.sample(vec2(back * 0.5 + 0.5)).x
  // Water sinks: thin at the crown, thick at the foot, always fed from below in slow plumes.
  const plume = noise(vec2(q.x * 3 + t * 2, q.y * 2 - t * 3), 35) - 0.5
  const rest = 0.44 - 0.25 * q.y + 0.03 * q.y * q.y + plume * 0.3
  return vec4(first ? rest : clamp(mix(was, rest, 1 - exp(-dt * 0.16)), 0.02, 0.98), 0, 0, 1)
})

// --- What the skin gives back -----------------------------------------------------------------------------------------------
const breath = (): number => 1 + live.asks * 0.55 * sin(time * 2.1)
/** The evening as a direction sees it: warm low at the right, blue above, a window's four panes high at the left. */
const around = (d: vec3): vec3 => {
  const up = d.y
  let c = mix(vec3(0.62, 0.4, 0.3), vec3(0.34, 0.5, 0.72), smoothstep(-0.05, 0.7, up))
  c = mix(vec3(0.045, 0.06, 0.05), c, smoothstep(-0.12, 0.04, up))
  const s = vec3(0.72, 0.1, 0.55)
  c = vec3(c + vec3(2.6, 1.35, 0.55) * pow(clamp(dot(d, s) / 0.912, 0, 1), 26) * breath())
  const a = vec2((d.x + 0.56) / 0.2, (d.y - 0.6) / 0.17)
  const pane = smoothstep(1, 0.93, abs(a.x)) * smoothstep(1, 0.93, abs(a.y)) * smoothstep(0.05, 0.1, abs(a.x)) * smoothstep(0.05, 0.1, abs(a.y))
  return vec3(c + vec3(3.1, 3.2, 3.3) * pane * step(0, d.z))
}
/** A bubble at q (its rim at 1), its thickness there: light to add, and in alpha how much it covers. */
const skin = (q: vec2, thick: number, blur: number): vec4 => {
  const r2 = dot(q, q)
  const m = smoothstep(1 + blur, 1 - blur, sqrt(r2))
  const z = sqrt(max(1 - r2, 0.0004))
  const n = vec3(q, z)
  const tone = colors.sample(vec2(thick, clamp((z - 0.04) / 0.96, 0.02, 0.98))).rgb
  // The near face mirrors the world upright, the far one turns it over, smaller.
  const near = around(vec3(2 * z * n.x, 2 * z * n.y, 2 * z * z - 1))
  const farther = around(vec3(-1.6 * n.x * z, -1.6 * n.y * z, 0.4))
  const rim = pow(1 - z, 3)
  const c = vec3(tone * (near * 1.25 + farther * 0.7 + 0.3 + rim * 0.7) * 1.75)
  const soft = mix(c, vec3(dot(c, vec3(0.3, 0.6, 0.1))), 0.2)
  return vec4(vec3((1 - exp(-soft * 1.15)) * m), m * (0.05 + 0.34 * rim))
}

const FLEET = 32
const HELD = 20
// Row 0: x, y (0 to 1), size, age (below 0: none). Row 1: speed, seed, when it pops.
const fleet: Buffer = buffer({ size: [FLEET, 2], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const a = fleet.at(vec2(i, 0))
  const b = fleet.at(vec2(i, 1))
  const count = wobble.at(vec2(3, 0))
  const hand = wobble.at(vec2(2, 0))
  const wide = size.x / size.y
  let pos = vec4(a)
  let go = vec4(b)
  let born = 0
  let at = vec2(0.5)
  for (const k of pointers) {
    if (k.down > 0.5 && k.age === 0) {
      const q = vec2(k.at / size.y)
      const b0 = homeOf(0, wide)
      const b1 = homeOf(1, wide)
      born = min(step(b0.z * 1.25, length(vec2(q - b0.xy))), step(b1.z * 1.25, length(vec2(q - b1.xy))))
      at = k.where.xy
    }
  }
  // "wobble" has run already this frame, so a turn shows as its fresh count: kept here in texel 31 and compared.
  if (i === 31) {
    return vec4(count.x, count.y, 0, 1)
  }
  const seen = fleet.at(vec2(31, 0))
  const isTurn = count.y > seen.y + 0.5
  const slot = floor(seen.x) % 7
  if (first) {
    pos = vec4(0, 0, 0, -1)
    go = vec4(0)
  } else if (born > 0.5 && i < HELD - 5 && floor(i / 2) === slot) {
    // One breath blows a bubble and a small one after it.
    const h = fract(seen.x * 0.381 + i * 0.27)
    pos = vec4(at, i % 2 === 0 ? 0.036 + 0.026 * h : 0.013 + 0.008 * h, 0.001)
    go = vec4((h - 0.5) * 0.05, 0.05 + 0.04 * h, h, 9 + 7 * h)
  } else if (isTurn && i >= HELD && i < HELD + 6 && floor((i - HELD) / 3) === floor(count.y + 0.5) % 2) {
    const n = (i - HELD) % 3
    pos = vec4(0.13 + 0.035 * n, 0.08 + 0.03 * n, 0.05 - 0.012 * n, 0.001)
    go = vec4(0.05 + 0.02 * n, 0.14 + 0.03 * n, fract(n * 0.37 + count.y * 0.21), 13 + n * 2)
  } else if (pos.w > 0) {
    const seed = go.z
    const want = vec2((noise(vec2(pos.x * 3 + time * 0.1, pos.y * 3 + seed * 9), 41) - 0.47) * 0.07, 0.026 + 0.55 * (0.06 - pos.z) + 0.012 * sin(time * 0.8 + seed * 20))
    let v = mix(go.xy, want, 1 - exp(-dt * 1.1))
    const off = vec2((pos.xy - hand.xy) * vec2(wide, 1))
    v = vec2(v + (off * 1.5 + hand.zw * 0.8) * exp(-dot(off, off) / 0.008) * smoothstep(0.3, 1, pos.w) * dt)
    pos = vec4(vec2(pos.xy + v * dt), pos.z, pos.w + dt)
    go = vec4(v, seed, go.w)
    if (pos.w > go.w + 0.35 || pos.y > 1.1) {
      pos = vec4(0, 0, 0, -1)
    }
  }
  return p.cell.y < 0.5 ? pos : go
})

const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
const back = picture(p => {
  const e = evening.sample(p.uv).rgb
  let c = vec3(e * e)
  // Seeds and dust, adrift in the last light.
  const wide = size.x / size.y
  const q = vec2(p.uv * vec2(wide, 1))
  for (const k of [0, 1]) {
    const g = vec2(q * (6 + 4 * k) + vec2(-time * (0.05 + 0.05 * live.busy) * (1 + k), -time * 0.03 + 0.2 * sin(time * 0.2 + q.x * 3)))
    const id = floor(g)
    const d = length(vec2(fract(g) - 0.5 - (vec2(hash(id.x, id.y, 51), hash(id.x, id.y, 53)) - 0.5) * 0.8))
    c = vec3(c + vec3(1, 0.68, 0.36) * smoothstep(0.035, 0, d) * step(0.7, hash(id.x, id.y, 55 + k)) * 0.4 * (0.5 + 0.5 * sin(time * 0.9 + id.x * 5)) * smoothstep(0.75, 0.2, q.y))
  }
  c = vec3(c * breathLow())
  const v = vec2(p.uv - 0.5)
  c = vec3(sqrt(clamp(c * (1 - 0.7 * dot(v, v)), vec3(0), vec3(1))))
  return vec4(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})
const breathLow = (): number => 1 + live.asks * 0.1 * sin(time * 2.1)
// The village's children, out of sight, blow the rest: small and far, more of them while Claude works.
const FAR = 34
const others = shapes(
  { count: 4, instances: FAR, draw: 'strip', cover: 0.12 },
  (v, i) => {
    const wide = size.x / size.y
    const h1 = hash(i, 1, 61)
    const h2 = hash(i, 2, 61)
    const h3 = hash(i, 3, 61)
    const t = fract(h2 + time * (0.014 + 0.012 * h3))
    const r = 0.006 + 0.022 * h3 * h3
    const side = h1 < 0.45 ? h1 * 0.62 : 0.72 + (h1 - 0.45) * 0.5
    const at = vec2(side * wide + 0.03 * sin(time * 0.3 + i * 2) + 0.05 * sin(t * 6 + i), 0.12 + t * 0.95)
    const show = smoothstep(h1 * 0.6 - 0.1, h1 * 0.6 + 0.1, 0.24 + 0.5 * live.busy + step(i, 8)) * smoothstep(0, 0.08, t) * smoothstep(1, 0.9, t)
    const c = corner(v)
    return { at: vec2((at + c * r * 1.08) / vec2(wide, 1) * 2 - 1), a: vec4(c * 1.08, h2, show), b: vec4(1.2 / (r * size.y), 0, 0, 0), hide: show < 0.01 }
  },
  s => {
    const q = s.a.xy
    const t = 0.3 + 0.35 * s.a.z - 0.16 * q.y + 0.1 * sin(q.x * 2.6 + time * 0.5 + s.a.z * 20)
    return vec4(skin(q, t, s.b.x) * s.a.w)
  },
)
const yours = shapes(
  { count: 4, instances: HELD + 6, draw: 'strip', cover: 0.25 },
  (v, i) => {
    const wide = size.x / size.y
    const a = fleet.at(vec2(i, 0))
    const b = fleet.at(vec2(i, 1))
    const grow = 1 - exp(-a.w * 5) * cos(a.w * 11)
    const pop = clamp((a.w - b.w) / 0.3, 0, 1)
    const r = max(a.z * grow * (1 + pop * 0.35), 0.001)
    const c = corner(v)
    // It is still ringing from your breath.
    const ring = 0.11 * exp(-a.w * 0.9) * sin(a.w * 13)
    const l = vec2(c * vec2(1 + ring, 1 - ring))
    const at = vec2(a.x * wide, a.y)
    return { at: vec2(((at + l * r * 1.15) / vec2(wide, 1)) * 2 - 1), a: vec4(c * 1.15, b.z, pop), b: vec4(1.2 / (r * size.y), 0, 0, 0), hide: a.w < 0 }
  },
  s => {
    const q = s.a.xy
    const swirl = noise(vec2(q * 1.7 + vec2(s.a.z * 40, time * 0.22)), 63) - 0.5
    const t = 0.36 + 0.24 * s.a.z - 0.2 * q.y + 0.3 * swirl
    const base = skin(q, t, s.b.x)
    // The skin tears from the top and goes to drops at the rim.
    const torn = smoothstep(-0.1, 0.1, 1 - s.a.w * 2.4 - q.y * 0.9 + swirl * 0.5)
    const keep = s.a.w > 0 ? torn : 1
    const ang = noise(vec2(normalize(q) * 9 + s.a.z * 10), 65)
    const drops = s.a.w > 0 ? smoothstep(0.62, 0.72, ang) * exp(-sq((length(q) - 1.02) / 0.035)) * (1 - s.a.w) * 0.7 : 0
    return vec4(base * keep + vec4(vec3(0.9, 0.95, 1) * drops, 0))
  },
)
const big = shapes(
  { count: 4, instances: 2, draw: 'strip', cover: 0.26 },
  (v, i) => {
    const wide = size.x / size.y
    const b = homeOf(i, wide)
    const w = wobble.at(vec2(i, 0))
    const c = corner(v)
    const k = clamp(w.x, -0.14, 0.14) + 0.008 * sin(time * 1.1 + i * 2)
    return { at: vec2(((b.xy + c * vec2(1 + k, 1 - k * 0.9) * b.z * 1.04) / vec2(wide, 1)) * 2 - 1), a: vec4(c * 1.04, i, 0), b: vec4(1.1 / (b.z * size.y), 0, 0, 0) }
  },
  s => {
    const q = s.a.xy
    // The flat sheet wrapped round: the rim shows more of it.
    const r = length(q)
    const at = vec2(q * (0.72 + 0.26 * r * r) * (s.a.z < 0.5 ? vec2(1, 1) : vec2(-0.8, 0.9)))
    const t = film.sample(vec2(at * 0.5 + 0.5)).x
    return skin(q, t, s.b.x)
  },
)

export default shader({ fps: 30, passes: [dice, colors, evening, fleet, wobble, film, back, others, yours, big] })
