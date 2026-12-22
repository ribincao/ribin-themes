// Y2K Riverside. The pixel painting, let run: every pixel stays on its grid of 256 x 171, and only the light is smooth.
//
// "art" reads the painting; "world" plays it, a pixel at a time: water that carries its lights, a pleasure boat, cars along
// the bank, windows going on and off. "glow" is the same picture's bright part, spread by its smaller copies. The pointer
// is a sparkler over the city and a hand in the water below it; press the sky for a firework. Claude at work (`busy`) fills
// the road with cars, each finished turn (`turns`) sends up three rockets, and while Claude waits on you (`asks`) the lamps
// on the bank breathe.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, frame, int, length, max, min, mix, picture, pointers, pow,
  scene, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec3, vec4,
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
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), 0, 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}

// The painting covers the window and is cropped, as the still is. Cells count from its top left, y down.
const W = 256
const H = 171
const zoom = (): number => max(size.x / W, size.y / H)
const toCell = (at: vec2): vec2 => vec2((at.x - size.x / 2) / zoom() + W / 2, H / 2 - (at.y - size.y / 2) / zoom())
const toUv = (c: vec2): vec2 => vec2((c.x - W / 2) * zoom() + size.x / 2, (H / 2 - c.y) * zoom() + size.y / 2) / size as vec2
const flip = (c: vec2): vec2 => vec2(c.x, H - 1 - c.y)
const BANK = 111 // the river's first row
const RAIL = 134 // where the railing starts to stand before it

const art = buffer({ size: [W, H], filter: 'nearest' }, p => vec4(scene.sample(vec2(toUv(vec2(p.cell.x + 0.5, H - 0.5 - p.cell.y)))).rgb, 1))
const paint = (c: vec2): vec3 => vec3(art.at(vec2(clamp(c.x, 0, W - 1), H - 1 - clamp(c.y, 0, H - 1))).rgb)

// --- Rockets -----------------------------------------------------------------------------------------------------------------
// Eight: where each bursts (x, y in cells), its age (below 0: none), its color. Texel 8: which is next, turns seen, seconds since
// your last one: they go up half a second apart at the soonest, so quick presses cannot make the sky flash.
const BURSTS = 8
const rockets: Buffer = buffer({ size: [9, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const was = rockets.at(p.cell)
  const book = rockets.at(vec2(8, 0))
  let pressed = 0
  let at = vec2(0)
  for (const k of pointers) {
    if (k.down > 0.5 && k.age === 0 && book.z > 0.5) {
      const c = toCell(k.at)
      if (c.y < 100) {
        pressed = 1
        at = vec2(floor(c.x), floor(c.y))
      }
    }
  }
  if (first) {
    return i === 8 ? vec4(0, live.turns, 9, 1) : vec4(0, 0, -1, 0)
  }
  const isTurn = live.turns > book.y + 0.6
  if (i === 8) {
    return vec4((book.x + pressed) % 5, isTurn ? floor(live.turns + 0.5) : min(book.y, live.turns + 0.5), pressed > 0.5 ? 0 : min(book.z + dt, 9), 1)
  }
  if (pressed > 0.5 && i === floor(book.x + 0.5)) {
    return vec4(at, 0, fract(at.x * 0.137 + time * 0.31))
  }
  // Three for a turn, one after another, clear of the words.
  if (isTurn && i >= 5) {
    const n = i - 5
    return vec4(n === 0 ? 206 : n === 1 ? 40 : 222, n === 0 ? 30 : n === 1 ? 26 : 50, -0.02 - 0.55 * n - 2, fract(live.turns * 0.23 + n * 0.37))
  }
  // Below -1.9 a rocket waits its turn; it counts up to its start.
  if (was.z < -1.5) {
    const next = was.z + dt
    return vec4(was.xy, next > -2 ? 0 : next, was.w)
  }
  return was.z < 0 || was.z > 4.2 ? vec4(was.xy, -1, was.w) : vec4(was.xy, was.z + dt, was.w)
})
const RISE = 0.85
const toneOf = (h: number): vec3 =>
  h < 0.2 ? vec3(1, 0.83, 0.36) : h < 0.4 ? vec3(1, 0.36, 0.72) : h < 0.6 ? vec3(0.36, 0.9, 1) : h < 0.8 ? vec3(0.62, 1, 0.5) : vec3(1, 0.5, 0.3)
const fire = buffer({ size: [W, H], float: 16, filter: 'nearest' })
const SPARKS = 56
const TAIL = 4
const sparks = shapes(
  { count: 1, instances: BURSTS * SPARKS * TAIL, draw: 'points', cover: 0.1, into: fire, clear: true, blend: 'add' },
  (v0, n) => {
    const b = floor(n / (SPARKS * TAIL))
    const k = floor(n / TAIL) % SPARKS
    const lag = n % TAIL
    const r = rockets.at(vec2(b, 0))
    const t = r.z - lag * 0.055
    const up = clamp(t / RISE, 0, 1)
    const after = max(t - RISE, 0)
    // On its way up: one bright pixel and its tail. Then a globe of them, slowed by the air and falling.
    const v = sqrt((k + 0.5) / SPARKS)
    const a = k * 2.39996
    const reach = 25 * (1 - exp(-after * 2.4)) * (k % 7 === 0 ? 1.18 : 1)
    const x = r.x + cos(a) * v * reach + (after === 0 ? sin(t * 22) * 0.5 : 0)
    const y = mix(112, r.y, 1 - sq(1 - up)) - sin(a) * v * reach * 0.94 + after * after * 3.1
    const fade = after === 0 ? 0.95 : smoothstep(3.1, 0.7, after + hash(k, b, 7) * 0.9)
    const light = fade * (1 - lag / TAIL) * (after > 1.4 ? 0.75 + 0.25 * sin(time * 5 + k * 2.4) : 1)
    const hide = r.z < 0 || t < 0 || light < 0.02 || (after === 0 && k > 0) || y > 104
    return { at: vec2((vec2(floor(x), H - 1 - floor(y)) + 0.5) / vec2(W, H) * 2 - 1), size: 1, a: vec4(mix(toneOf(r.w), vec3(1, 0.97, 0.88), after === 0 ? 0.6 : smoothstep(0.5, 0, after)) * light, 0), hide }
  },
  s => vec4(s.a.rgb, 0),
)

// --- The river's surface (x height, y its speed) and the sparkler's embers (z) ------------------------------------------------------
const ripple: Buffer = buffer({ size: [W, H], float: 16, filter: 'nearest' }, p => {
  const c = flip(p.cell)
  const was = ripple.at(p.cell)
  let h = was.x
  let v = was.y
  if (c.y >= BANK) {
    const l = ripple.at(vec2(p.cell - vec2(1, 0))).x
    const r = ripple.at(vec2(p.cell + vec2(1, 0))).x
    const u = c.y > BANK ? ripple.at(vec2(p.cell + vec2(0, 1))).x : h
    const d = ripple.at(vec2(p.cell - vec2(0, 1))).x
    v = (v + ((l + r) * 0.2 + (u + d) * 0.3 - h) * 0.5) * 0.985
    h = (h + v) * 0.99
  }
  // Embers sink a pixel at a time and go out.
  let ember = (frame % 3 === 0 ? ripple.at(vec2(p.cell + vec2(0, 1))).z : was.z) * exp(-dt * 2.3)
  for (const k of pointers) {
    if (k.gone === 0) {
      const at = toCell(k.at)
      const from = toCell(k.was)
      const run = length(vec2(at - from))
      const m = mix(from, at, hash(c.x + frame, c.y, 9))
      const e = length(vec2((c + 0.5 - m) * vec2(1, c.y >= BANK ? 1.7 : 1)))
      if (c.y >= BANK) {
        v = v - exp(-e * e / 5) * (k.down > 0.5 ? smoothstep(0.25, 0, k.age) * 0.9 : min(run * 0.14, 0.5))
      } else if (k.down < 0.5) {
        ember = max(ember, step(e, 2.6) * step(0.86, hash(c.x + frame * 3, c.y, 11)) * smoothstep(0.1, 1, run))
      }
    }
  }
  return first ? vec4(0) : vec4(clamp(h, -2, 2), clamp(v, -2, 2), ember, 1)
})

// --- The pleasure boat: a hull, two decks of windows, a string of lights ----------------------------------------------------------
const boatX = (): number => W + 60 - ((time * 3.4 + 118) % (W + 130))
const boat = (c: vec2): vec4 => {
  const x = floor(c.x - boatX())
  const y = floor(c.y) - 119
  if (x < 0 || x > 46 || y < -15 || y > 1) {
    return vec4(0)
  }
  const isHull = y >= -2 && x >= -2 - y + 1 && x <= 46 + (y < -1 ? 0 : -2)
  if (isHull) {
    return vec4(y === -2 ? vec3(0.98, 0.82, 0.42) : y === -1 ? vec3(0.66, 0.1, 0.28) : vec3(0.3, 0.05, 0.24), 1)
  }
  if (y >= -7 && y < -2 && x >= 5 && x <= 41) {
    const lit = y < -3 && y > -7 && x % 4 !== 1
    return vec4(y === -7 ? vec3(0.94, 0.36, 0.46) : lit ? vec3(1, 0.86, 0.5) : vec3(0.42, 0.12, 0.34), 1)
  }
  if (y >= -11 && y < -7 && x >= 11 && x <= 35) {
    const lit = y < -8 && y > -11 && x % 3 !== 0
    return vec4(y === -11 ? vec3(0.36, 0.88, 0.95) : lit ? vec3(1, 0.93, 0.68) : vec3(0.3, 0.14, 0.42), 1)
  }
  // Bulbs from the mast down to bow and stern.
  const line = -15 + floor(abs(x - 23) * 0.52)
  if (y === line && x % 3 === 0) {
    return vec4(x % 2 === 0 ? vec3(1, 0.88, 0.5) : vec3(1, 0.5, 0.75), 1)
  }
  return x === 23 && y < -11 ? vec4(0.8, 0.7, 0.8, 1) : vec4(0)
}

const LAMPS = table([5, 22, 42, 76, 98, 119, 141, 160, 175, 191, 208, 229, 249])
const lampTone = (i: number): vec3 => {
  const k = i % 4
  return k === 0 ? vec3(1, 0.85, 0.42) : k === 1 ? vec3(1, 0.42, 0.8) : k === 2 ? vec3(0.42, 0.9, 1) : vec3(0.5, 1, 0.58)
}
const luma = (c: vec3): number => dot(c, vec3(0.3, 0.59, 0.11))

// --- The painting, played: color, and in alpha how much of it is light -----------------------------------------------------------
const world = buffer({ size: [W, H], float: 16, filter: 'nearest' }, p => {
  const c = flip(p.cell)
  const own = paint(c)
  const most = max(own.r, max(own.g, own.b))
  const least = min(own.r, min(own.g, own.b))
  // Stone and iron are grey beside the neon.
  const isNear = c.y >= 159 || (c.y >= RAIL && most > 0.4 && most - least < 0.36)
  let col = vec3(own)
  let light = smoothstep(0.42, 0.95, luma(own)) * 0.85
  if (isNear) {
    // The railing takes a little color from the city behind it.
    return vec4(vec3(col * 0.94), light * 0.05)
  }
  if (c.y >= BANK) {
    const s = ripple.at(p.cell)
    const depth = c.y - BANK
    // The painted lights, shaken sideways, more of it nearer you.
    const swell = noise(vec2(c.x / 13 + time * 0.35, c.y / 2.6 - time * 1.15), 21) - 0.5 + (noise(vec2(c.x / 5 - time * 0.6, c.y / 1.4), 23) - 0.5) * 0.6
    const push = floor(swell * (1.6 + depth * 0.11) + s.x * 5 + 0.5)
    const row = floor(c.y + s.x * 1.6 + 0.5)
    let src = vec2(c.x + push, clamp(row, BANK, 158))
    let below = paint(src)
    // Behind the railing's own pixels the water goes on: look above them.
    const a = max(below.r, max(below.g, below.b))
    const b = min(below.r, min(below.g, below.b))
    if (src.y >= RAIL && a > 0.4 && a - b < 0.36) {
      src = vec2(src.x, 2 * RAIL - 3 - src.y)
      below = paint(vec2(src.x, clamp(src.y, BANK, RAIL - 1)))
    }
    col = vec3(below * (0.92 + 0.3 * swell))
    // Whatever is lit in the sky and on the boat is in the water too.
    const up = vec2(clamp(c.x + push, 0, W - 1), clamp(BANK - 2 - depth * 2.2 + swell * 3, 0, H - 1))
    col = vec3(col + fire.at(vec2(up.x, H - 1 - floor(up.y))).rgb * 0.6)
    const hull = boat(vec2(c.x + push, 240 - c.y + (c.y > 121 ? 0 : 200)))
    col = mix(col, vec3(hull.rgb * 0.7), hull.a * smoothstep(20, 4, c.y - 121) * step(121, c.y))
    const crest = step(0.36, swell + s.x * 0.9) * (0.5 + 0.5 * hash(c.x, c.y, 25))
    col = vec3(col + vec3(0.42, 0.55, 0.95) * crest * 0.32 + vec3(0.5, 0.75, 1) * clamp(abs(s.y) * 1.3, 0, 0.7))
    light = smoothstep(0.34, 0.9, luma(col)) * 0.7
  } else {
    // Windows: some go dark for a while and come on again.
    const w = hash(c.x, c.y, 27)
    const isCity = c.y > 54 && c.y < 99
    if (isCity && luma(own) > 0.56 && w < 0.34) {
      const on = smoothstep(0.38, 0.46, noise(vec2(time * 0.045 + w * 90, w * 50), 29) + 0.12 * live.busy)
      col = mix(vec3(own * vec3(0.2, 0.18, 0.36)), own, on)
      light *= on
    }
    // Stars keep their own time.
    if (c.y < 52 && luma(own) > 0.6 && (c.x < 14 || (c.x > 28 && c.x < 227) || c.y < 26)) {
      const k = 0.74 + 0.26 * sin(time * (0.7 + w) + w * 60)
      col = mix(mix(vec3(0.075, 0.015, 0.4), vec3(0.17, 0.02, 0.6), c.y / 52), own, k)
      light = k * 0.35
    }
    // Red lamps on the two tall ones.
    if ((c.x >= 20 && c.x < 22 && c.y >= 4 && c.y < 6) || (c.x >= 236 && c.x < 238 && c.y >= 27 && c.y < 29)) {
      const k = 0.35 + 0.65 * smoothstep(-0.2, 0.5, sin(time * 2))
      col = vec3(vec3(1, 0.2, 0.2) * k)
      light = k
    }
    // Cars along the bank: white one way, red the other, more of them while Claude works.
    if (c.y === 106 || c.y === 108) {
      const way = c.y === 106 ? 1 : -1
      const x = c.x * way - floor(time * (way > 0 ? 11 : 8.5))
      const id = floor(x / 9)
      const f = x - id * 9
      const go = step(hash(id, c.y, 31), 0.16 + 0.5 * live.busy)
      if (go > 0.5 && f < 2) {
        col = way > 0 ? vec3(1, 0.96, 0.8) : vec3(1, 0.24, 0.2)
        light = 0.75
      } else if (go > 0.5 && f < 5) {
        col = vec3(col * 0.7 + (way > 0 ? vec3(0.3, 0.27, 0.2) : vec3(0.3, 0.04, 0.05)) * (5 - f) / 3)
      }
    }
    const f = fire.at(p.cell).rgb
    col = vec3(col + f)
    light = max(light, min(luma(f) * 1.3, 1))
    const ember = ripple.at(p.cell).z
    col = mix(col, mix(vec3(1, 0.5, 0.25), vec3(1, 0.97, 0.8), smoothstep(0.3, 0.8, ember)), smoothstep(0.08, 0.3, ember))
    light = max(light, ember * 1.2)
  }
  const b = boat(c)
  if (b.a > 0.5) {
    col = b.rgb
    light = smoothstep(0.55, 0.9, luma(col))
  }
  return vec4(col, light)
})

// --- Light ----------------------------------------------------------------------------------------------------------------------
const glow = buffer({ size: [W, H], float: 16, filter: 'mipmap' }, p => {
  const c = flip(p.cell)
  const w = world.at(p.cell)
  let g = vec3(w.rgb * w.a)
  // The lamps on the bank.
  const breath = 1 + live.asks * (0.9 + 0.9 * sin(time * 2.1))
  for (let i = 0; i < 13; i++) {
    const d = vec2(c.x - LAMPS.at(i), c.y - 102)
    g = vec3(g + lampTone(i) * exp(-dot(d, d) / 3.4) * 1.3 * breath)
  }
  return vec4(g, 1)
})
const show = picture(p => {
  const c = toCell(p.point)
  const at = vec2(c.x / W, 1 - c.y / H)
  let col = vec3(world.sample(at).rgb)
  let halo = vec3(0)
  for (const l of [1, 2.2, 3.4, 4.6]) {
    const o = vec2(vec2(0.31, 0.24) * pow(2, l) / vec2(W, H))
    halo = vec3(halo + (glow.sample(vec2(at + o), l).rgb + glow.sample(vec2(at - o), l).rgb) * (0.13 + 0.05 * l))
  }
  // Damp air over the river takes the light up.
  const mist = noise(vec2(c.x / 46 - time * 0.05, c.y / 13), 33) * 0.6 + noise(vec2(c.x / 19 + time * 0.04, c.y / 7), 35) * 0.4
  const low = exp(-sq((c.y - 100) / 20))
  col = vec3(col + halo * (0.62 + 0.75 * mist * low))
  col = vec3(col + vec3(0.32, 0.09, 0.42) * low * mist * 0.2)
  // Each pixel a small tile, as on the screens of that time.
  const f = vec2(abs(fract(c) - 0.5) * 2)
  col = vec3(col * (1 - 0.07 * smoothstep(0.7, 1, max(f.x, f.y))))
  // Quieter where the words are.
  const mid = smoothstep(0.36, 0.2, abs(p.uv.x - 0.52))
  col = vec3(col * (1 - 0.2 * mid))
  const v = vec2(p.uv - 0.5)
  col = vec3(col * (1 - 0.42 * dot(v, v)))
  col = vec3(col / (1 + 0.14 * luma(col)))
  return vec4(vec3(col + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

export default shader({ fps: 30, passes: [dice, art, rockets, fire, sparks, ripple, world, glow, show] })
