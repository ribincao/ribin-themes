// Y2K Autumn. The pixel painting with a wind in it: every pixel stays on its grid of 256 x 171, and only the light is smooth.
//
// "leaves" is a crowd of real ones, each with a place and a speed, blown by the pointer and by the weather; "world" plays
// the painting under them: branches and grass that stir, windows on the far bank, a falling star. The pointer carries a
// lantern through the dark; press and it throws leaves up. Claude at work (`busy`) raises the wind and builds up the fire
// indoors, each finished turn (`turns`) sends a gust and a star across, and while Claude waits on you (`asks`) the light
// in the house breathes.
import {
  PI, abs, buffer, clamp, cos, dot, dt, exp, first, floor, fract, int, length, max, min, mix, picture, pointers, pow, scene,
  shader, shapes, sin, size, smoothstep, step, time, unsigned, values, vec2, vec3, vec4,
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

const art = buffer({ size: [W, H], filter: 'nearest' }, p => vec4(scene.sample(vec2(toUv(vec2(p.cell.x + 0.5, H - 0.5 - p.cell.y)))).rgb, 1))
const paint = (c: vec2): vec3 => vec3(art.at(vec2(clamp(c.x, 0, W - 1), H - 1 - clamp(c.y, 0, H - 1))).rgb)
const luma = (c: vec3): number => dot(c, vec3(0.3, 0.59, 0.11))

// --- The weather: 0 the lantern (x, y in cells) and its speed; 1 turns seen, seconds since the last one, which leaf is next ----
const sky: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const was = sky.at(p.cell)
  let aim = vec2(84 + 14 * sin(time * 0.13), 108 + 6 * sin(time * 0.21))
  let pressed = 0
  for (const k of pointers) {
    if (k.gone === 0 && k.down < 0.5) {
      aim = toCell(k.at)
    }
    if (k.down > 0.5 && k.age === 0) {
      pressed = 1
    }
  }
  if (first) {
    return p.cell.x < 0.5 ? vec4(aim, 0, 0) : vec4(live.turns, 60, 0, 1)
  }
  if (p.cell.x < 0.5) {
    const to = mix(was.xy, aim, 1 - exp(-dt * 9))
    return vec4(to, vec2(clamp(vec2((to - was.xy) / max(dt, 0.008)), vec2(-300), vec2(300))))
  }
  const isTurn = live.turns > was.x + 0.6
  return vec4(isTurn ? floor(live.turns + 0.5) : min(was.x, live.turns + 0.5), isTurn ? 0 : min(was.y + dt, 60), (was.z + pressed * 14) % 42, 1)
})
const gustAt = (): number => {
  const t = sky.at(vec2(1, 0)).y
  return smoothstep(0, 0.5, t) * smoothstep(4.2, 1.6, t)
}
const wind = (x: number, y: number): number =>
  (4 + 13 * live.busy + 52 * gustAt()) * (0.35 + 1.3 * noise(vec2(x / 60 - time * (0.4 + 0.5 * live.busy), y / 40), 21))

// --- Leaves: a place and a speed each. The first 70 belong to the weather, the last 42 to your hand ------------------------------
const MANY = 112
const leaves: Buffer = buffer({ size: [MANY, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const was = leaves.at(p.cell)
  const h = hash(i, floor(time * 7), 5)
  const h2 = hash(i, floor(time * 7), 6)
  const book = sky.at(vec2(1, 0))
  const near = 0.6 + 0.8 * fract(i * 0.618)
  if (first) {
    return i < 34 ? vec4(h * W, h2 * 150, 4, 5) : vec4(0, 400, 0, 0)
  }
  let at = vec2(was.xy)
  let v = vec2(was.zw)
  if (i >= 70) {
    for (const k of pointers) {
      if (k.down > 0.5 && k.age === 0) {
        const n = i - 70 - book.z
        if (n >= 0 && n < 14) {
          const a = -PI * (0.08 + 0.84 * h)
          at = vec2(toCell(k.at) + vec2((h2 - 0.5) * 6, 0))
          v = vec2(vec2(cos(a), sin(a)) * (34 + 46 * h2))
        }
      }
    }
  } else if (at.y > H + 4 || at.x > W + 6 || at.x < -30) {
    // A new one from the branches at the left and top; in a gust, all of them at once from the side.
    const isWanted = i < 34 + 24 * live.busy ? step(h, 0.09) : 0
    const isGust = gustAt() > 0.5 ? step(h, 0.4) : 0
    if (isGust > 0.5) {
      return vec4(-4 - 20 * h, 20 + 120 * h2, 50, 4)
    }
    if (isWanted > 0.5) {
      return h2 < 0.6 ? vec4(4 + h2 * 200, 4 + h * 90, 2, 2) : vec4(-3, h2 * 100, 8, 3)
    }
    return vec4(was)
  }
  if (at.y > H + 4) {
    return vec4(0, 400, 0, 0)
  }
  const lamp = sky.at(vec2(0, 0))
  const d = vec2(at - lamp.xy)
  const push = exp(-dot(d, d) / 420)
  // It slips from side to side on its way down.
  const slip = sin(time * (1.7 + near) + i * 2.1)
  const to = vec2(wind(at.x, at.y) * near + slip * 7, 7 * near + 5 * abs(slip) - 9 * gustAt() * noise(vec2(at / 25), 23))
  v = vec2(mix(v, to, 1 - exp(-dt * 1.7)) + lamp.zw * push * dt * 7)
  return vec4(vec2(at + v * dt), v)
})
const fall = buffer({ size: [W, H], filter: 'nearest' })
const drawn = shapes(
  { count: 4, instances: MANY, draw: 'strip', cover: 0.14, into: fall, clear: true },
  (v, i) => {
    const s = leaves.at(vec2(i, 0))
    const c = vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
    const at = vec2(floor(s.x) + 0.5, floor(s.y) + 0.5)
    const l = vec2(c * 2.5)
    return { at: vec2(vec2((at.x + l.x) / W, 1 - (at.y + l.y) / H) * 2 - 1), a: vec4(l, fract(i * 0.618), i), hide: s.y > H + 4 }
  },
  s => {
    // Drawn by hand, five pixels by five: open, turning, on edge, turning back.
    const x = floor(s.a.x + 0.5)
    const y = floor(s.a.y + 0.5)
    const f = floor(time * (3 + 2 * s.a.z) + s.a.w * 1.7) % 4
    const isBig = s.a.z > 0.55
    const open = abs(x) + abs(y) <= 2 && !(x === 0 && y === -2 && s.a.z < 0.75)
    const turn = (x === y || x === y + 1) && abs(x) <= 1
    const edge = y === 0 && abs(x) <= 1
    const back = (x === -y || x === -y - 1) && abs(x) <= 1
    const small = f === 1 || f === 3 ? x === 0 && (y === 0 || y === 1) : y === 0 && (x === 0 || x === 1)
    const on = isBig ? (f === 0 ? open : f === 1 ? turn : f === 2 ? edge : back) : small
    const k = floor(fract(s.a.w * 0.377) * 4)
    const tone = k === 0 ? vec3(1, 0.48, 0.1) : k === 1 ? vec3(1, 0.69, 0.18) : k === 2 ? vec3(0.91, 0.27, 0.11) : vec3(1, 0.81, 0.29)
    const vein = isBig && f === 0 && x === 0 ? 0.76 : 1 - 0.14 * step(1, y)
    return on ? vec4(vec3(tone * vein), 1) : vec4(0)
  },
)

// --- The painting, played: color, and in alpha how much of it is light -----------------------------------------------------------
const isLeaf = (c: vec3): boolean => c.r > 0.62 && c.b < 0.24 && c.g < 0.74
const world = buffer({ size: [W, H], float: 16, filter: 'nearest' }, p => {
  const c = flip(p.cell)
  let own = paint(c)
  const h = hash(c.x, c.y, 27)
  // The painted falling star makes way for one that falls.
  if (c.x > 104 && c.x < 128 && c.y > 26 && c.y < 41 && luma(own) > 0.16) {
    own = paint(vec2(100 + (c.x % 3), c.y))
  }
  const blow = wind(c.x, c.y) / 17
  let col = vec3(own)
  let light = 0
  const gx = floor((noise(vec2(c.x / 11 - time * (0.7 + 0.5 * live.busy), c.y / 9), 25) - 0.4) * (1.1 + 1.5 * blow) + 0.5)
  const gy = floor((noise(vec2(c.x / 9 + 40, c.y / 11 - time * 0.8), 29) - 0.5) * (1 + blow) + 0.5)
  const src = paint(vec2(c - vec2(gx, gy)))
  const isTree = c.x < 142 && c.y < 62
  if (isTree) {
    // Branches against the sky: they cover it and uncover it.
    if (isLeaf(own) || isLeaf(src)) {
      col = isLeaf(own) && !isLeaf(src) && luma(src) > 0.55 ? own : src
    }
  } else if (isLeaf(own) && isLeaf(src) && (c.x < 172 || c.y > 98)) {
    col = src
  } else if (c.y > 100 && own.g > own.b * 1.5 && own.r < 0.86 && src.g > src.b * 1.5) {
    col = paint(vec2(c.x - gx, c.y))
  }
  const isSky = own.b > own.r * 1.12 && c.y < 84 && c.x < 176
  // Stars.
  if (c.x < (c.y < 14 ? 172 : 146) && c.y < 66 && luma(own) > 0.45 && !isLeaf(own) && length(vec2(c - vec2(52.5, 30))) > 25) {
    const k = 0.6 + 0.4 * sin(time * (0.8 + h) + h * 60)
    col = mix(vec3(0.04, 0.11, 0.38), own, k)
    light = k * 0.5
  }
  // The town over the water.
  if (c.x < 100 && c.y > 84 && c.y < 119 && luma(own) > 0.5 && own.b < 0.99 && c.y < 118 - c.x * 0.16) {
    const on = smoothstep(0.34, 0.44, noise(vec2(time * 0.05 + h * 90, h * 50), 31))
    col = mix(vec3(0.1, 0.2, 0.5), own, on)
    light = on * 0.75
  }
  // The moon, and the light in the house: a fire somewhere inside, never quite steady.
  if (length(vec2(c - vec2(52.5, 30))) < 14) {
    light = isLeaf(col) ? 0 : 0.6
  }
  const isGlass = c.x > 181 && c.x < 235 && c.y > 27 && c.y < 89
  const flame = noise(vec2(time * 1.9, 3), 33) * 0.6 + noise(vec2(time * 4.3, 7), 35) * 0.4
  const breath = live.asks * (0.5 - 0.5 * cos(time * 2.1))
  if (isGlass && own.r > 0.6) {
    const low = smoothstep(30, 88, c.y)
    const warm = (0.12 + 0.22 * live.busy) * (flame - 0.45) * (0.4 + low) + 0.1 * live.busy + 0.24 * breath
    col = vec3(own * (1 + warm) + vec3(0.08, 0.03, 0) * warm)
    light = smoothstep(0.45, 0.85, luma(own)) * (0.5 + warm * 1.6)
  }
  if (c.x > 250 && c.y > 18 && c.y < 62 && own.r > 0.8 && own.b < 0.5) {
    light = 0.4
  }
  // It falls down the terrace and the steps.
  const spill = exp(-sq((c.x - 200) / 46)) * smoothstep(89, 95, c.y) * smoothstep(140, 96, c.y)
  col = vec3(col * (1 + spill * ((0.2 + 0.4 * live.busy) * (flame - 0.45) + 0.3 * breath)))

  // A star falls now and then, and once for every turn.
  const since = sky.at(vec2(1, 0)).y
  const own2 = (time + 5) % 17
  const u = (since < 1.3 ? since : own2) / 1.1
  if (u < 1.4 && isSky) {
    const head = vec2(158 - 62 * u, 6 + 34 * u)
    const q = vec2(c + 0.5 - head)
    const along = dot(q, vec2(0.877, -0.481))
    const off = abs(q.x * 0.481 + q.y * 0.877)
    const tail = step(0, along) * smoothstep(26, 0, along) * step(off, 0.62) * smoothstep(1.35, 0.9, u)
    col = mix(col, vec3(1, 0.96, 0.84), tail)
    light = max(light, tail)
  }

  // Mist in the valley, thin and level, moving past.
  const m = noise(vec2(c.x / 34 - time * 0.11, c.y / 5), 37) * 0.6 + noise(vec2(c.x / 13 - time * 0.17, c.y / 3), 39) * 0.4
  const valley = smoothstep(80, 100, c.y) * smoothstep(127 - c.x * 0.17, 112 - c.x * 0.17, c.y) * step(c.x, 112)
  if (!isLeaf(own)) {
    const steps = floor(smoothstep(0.42, 0.85, m) * valley * 5 + h * 0.6) / 5
    col = mix(col, vec3(0.4, 0.5, 0.8), steps * 0.42)
  }

  // Glow-worms in the grass, few and slow.
  const g = vec2(floor(c / 26))
  const w = hash(g.x, g.y, 41)
  const spot = vec2((g + 0.5) * 26 + vec2(9 * sin(time * 0.31 + w * 40), 8 * sin(time * 0.43 + w * 70)))
  if (w > 0.42 && c.y > 118 && c.x < 190 && length(vec2(c - floor(spot))) < 0.5) {
    const k = smoothstep(0.1, 0.9, sin(time * (0.7 + w * 0.5) + w * 30))
    col = mix(col, vec3(0.86, 1, 0.4), k)
    light = max(light, k * 1.5)
  }

  const l = fall.at(p.cell)
  if (l.a > 0.5) {
    col = vec3(l.rgb * (0.78 + 0.32 * smoothstep(110, 200, c.x)))
    light = 0.06
  }
  return vec4(col, light)
})

// --- Light ----------------------------------------------------------------------------------------------------------------------
const glow = buffer({ size: [W, H], float: 16, filter: 'mipmap' }, p => {
  const w = world.at(p.cell)
  return vec4(vec3(w.rgb * w.a), 1)
})
const show = picture(p => {
  const c = toCell(p.point)
  const at = vec2(c.x / W, 1 - c.y / H)
  let col = vec3(world.sample(at).rgb)
  let halo = vec3(0)
  for (const l of [1, 2.3, 3.6, 4.8]) {
    const o = vec2(vec2(0.31, 0.24) * pow(2, l) / vec2(W, H))
    halo = vec3(halo + (glow.sample(vec2(at + o), l).rgb + glow.sample(vec2(at - o), l).rgb) * (0.12 + 0.045 * l))
  }
  col = vec3(col + halo * 0.62)
  // The lantern: warm, close, and it finds the color in things.
  const lamp = sky.at(vec2(0, 0))
  const d = vec2(floor(c) + 0.5 - lamp.xy)
  const near = exp(-dot(d, d) / 900) + 0.5 * exp(-dot(d, d) / 160)
  const steady = 0.92 + 0.08 * noise(vec2(time * 3.1, 11), 43)
  col = vec3(col * (1 + vec3(0.62, 0.36, 0.1) * near * steady) + vec3(0.11, 0.055, 0.01) * near * steady)
  const f = vec2(abs(fract(c) - 0.5) * 2)
  col = vec3(col * (1 - 0.07 * smoothstep(0.7, 1, max(f.x, f.y))))
  // Quieter where the words are, and lower down, where the painting is brightest.
  const mid = smoothstep(0.38, 0.2, abs(p.uv.x - 0.5))
  col = vec3(col * (1 - mid * (0.14 + 0.24 * smoothstep(0.62, 0.3, p.uv.y))))
  const v = vec2(p.uv - 0.5)
  col = vec3(col * (1 - 0.4 * dot(v, v)))
  col = vec3(col / (1 + 0.13 * luma(col)))
  return vec4(vec3(col + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), 1)
})

export default shader({ fps: 30, passes: [dice, art, sky, leaves, fall, drawn, world, glow, show] })
