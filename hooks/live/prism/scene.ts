// Prism. An optical bench in daylight: a white beam, five pieces of glass, and what they make of each other.
//
// No rainbow is painted here. "path" follows some hundreds of rays, each of one color. At every face of the glass a ray bends by
// Snell's law, by an index that depends on its color, or is thrown back: a little of it always (Fresnel), all of it past the
// critical angle. "light" draws where they went and adds them up. The spectrum, the bright curves behind the ball and the lens,
// and the light caught in the block all come out of that. The pointer holds the lamp, which turns to the nearest glass. Press
// and the glass near by is set spinning. Claude at work (`busy`) lights two more lamps and turns the glass, each finished turn
// (`turns`) lights one more line on the spectrum card, up to fifteen, and while Claude waits on you (`asks`) the beam draws in
// to a thread and breathes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, frame, fresh, int, length, max, min, mix, mod, normalize,
  picture, pointers, pow, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, turn, unsigned, values, vec2, vec3, vec4,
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
const dice = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => vec4(hash(p.cell.x, p.cell.y, 1), hash(p.cell.x, p.cell.y, 2), 0, 1))
const noise = (q: vec2, seed: number): number => {
  const i = floor(q)
  const f = fract(q)
  return dice.sample(vec2((i + f * f * (3 - 2 * f) + 0.5 + vec2(seed * 37, seed * 71)) / 256)).x
}

// Laid out in window heights, y up; x from the left side, or below 0 from the right one. A narrow window folds both in.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const fromSide = (x: number): number => (isNarrow() ? (x < 0 ? wide() + x * 0.52 : x * 0.52) : x < 0 ? wide() + x : x)

// --- The glass ---------------------------------------------------------------------------------------------------------------------
// A prism, a ball, a lens, a block, a small prism: where each stands, its size, and how it was put down.
const COUNT = 5
const GLASS = table([[0.265, 0.625, 0.062, 0.42], [-0.235, 0.7, 0.082, 0], [-0.2, 0.43, 0.105, 0.3], [0.2, 0.265, 0.062, 0.5], [-0.345, 0.285, 0.04, 1.2]])
const PRISM = 0
const BALL = 1
const LENS = 2
const BLOCK = 3
// How far each has turned, and how fast it turns.
const spins: Buffer = buffer({ size: [COUNT, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const g = GLASS.at(i)
  if (first) {
    return vec4(g.w, 0, 0, 0)
  }
  const was = spins.at(p.cell)
  const way = i % 2 < 0.5 ? 1 : -1
  let v = mix(was.y, live.busy * (1 - live.asks) * 0.11 * way, 1 - exp(-dt * 0.9))
  for (const k of pointers) {
    if (k.down > 0.5 && k.age === 0) {
      v = v + 1.5 * way * exp(-sq(length(vec2(k.at / size.y - vec2(fromSide(g.x), g.y))) / 0.17))
    }
  }
  v = clamp(v, -1.7, 1.7)
  return vec4(was.x + v * dt, v, 0, 0)
})
const at = (i: number): vec2 => vec2(fromSide(GLASS.at(i).x), GLASS.at(i).y)
const sizeOf = (i: number): number => GLASS.at(i).z * (isNarrow() ? 0.72 : 1)
const angle = (i: number): number => spins.at(vec2(i, 0)).x

// --- The lamps ---------------------------------------------------------------------------------------------------------------------
// Texel 0: where the first lamp is and which way it points. Texel 1: busy, asks, turns, and how surely it is held.
const drive: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  let to = vec2(0.035, 0.5 + 0.045 * sin(time * 0.21))
  let on = 0
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
      on = 1
    }
  }
  if (p.cell.x > 0.5) {
    return first ? vec4(live.busy, live.asks, live.turns, 0) : vec4(mix(b.xyz, vec3(live.busy, live.asks, live.turns), 1 - exp(-dt * 1.7)), on)
  }
  // It turns to the nearest glass, and looks at a point a little to the side of its middle.
  const here = first || fresh ? to : vec2(a.xy)
  let best = 9
  let aim = vec2(1, 0)
  for (let i = 0; i < COUNT; i++) {
    const o = vec2(at(i) - here)
    const l = length(o)
    if (l < best && l > 0.02) {
      best = l
      aim = vec2(o + vec2(-o.y, o.x) * ((0.24 * sizeOf(i)) / l))
    }
  }
  aim = normalize(aim)
  if (first || fresh) {
    return vec4(to, aim)
  }
  const go = vec2((to - a.xy) * (1 - exp(-dt * 7)))
  const far = length(go)
  // A lamp swung about would sweep its colors to and fro: the app takes that for a flicker and stops the scene.
  const most = 0.42 * dt
  const facing = normalize(vec2(a.zw + (aim - a.zw) * (1 - exp(-dt * 2.6)) + vec2(-a.w, a.z) * 0.002))
  return vec4(a.xy + go * (far > most ? most / far : 1), facing)
})

// --- The rays ----------------------------------------------------------------------------------------------------------------------
const RAYS = 720
const MAIN = 420
const LEGS = 8
const END = 2.6
/** Where a ray from o along d next meets glass: how far, the face it meets (pointing out of the glass), and 1 if it is inside. */
const meet = (o: vec2, d: vec2) => {
  let t = END
  let n = vec2(0)
  let inside = 0
  const NEAR = 0.00004
  // A piece is all that lies within each of its faces: the ray is in it from the last face entered to the first one left.
  let a = -9
  let b = 9
  let na = vec2(0)
  let nb = vec2(0)
  const flat = (c: vec2, m: vec2, r: number): void => {
    const run = dot(d, m)
    const gap = r - dot(vec2(o - c), m)
    const x = abs(run) < 0.0000001 ? (gap < 0 ? 9 : -9) : gap / run
    if (run < 0 || (abs(run) < 0.0000001 && gap < 0)) {
      if (x > a) {
        a = x
        na = vec2(m)
      }
    } else if (x < b && x > -8.9) {
      b = x
      nb = vec2(m)
    }
  }
  const round = (c: vec2, r: number): void => {
    const oc = vec2(o - c)
    const q = dot(oc, d)
    const h = q * q - dot(oc, oc) + r * r
    if (h <= 0) {
      b = -9
    } else {
      const s = sqrt(h)
      if (-q - s > a) {
        a = -q - s
        na = vec2((oc + d * a) / r)
      }
      if (s - q < b) {
        b = s - q
        nb = vec2((oc + d * b) / r)
      }
    }
  }
  const done = (): void => {
    if (a < b) {
      if (a > NEAR && a < t) {
        t = a
        n = vec2(na)
        inside = 0
      } else if (a <= NEAR && b > NEAR && b < t) {
        t = b
        n = vec2(nb)
        inside = 1
      }
    }
    a = -9
    b = 9
  }
  for (const i of [0, 4]) {
    const w = angle(i)
    for (const k of [0, 1, 2]) {
      flat(at(i), vec2(cos(w + (k * 2 * PI) / 3), sin(w + (k * 2 * PI) / 3)), sizeOf(i))
    }
    done()
  }
  round(at(BALL), sizeOf(BALL))
  done()
  const l = angle(LENS)
  const side = vec2(vec2(cos(l), sin(l)) * sizeOf(LENS) * 0.79)
  round(vec2(at(LENS) + side), sizeOf(LENS))
  round(vec2(at(LENS) - side), sizeOf(LENS))
  done()
  const w = angle(BLOCK)
  for (const k of [0, 1, 2, 3]) {
    flat(at(BLOCK), vec2(cos(w + (k * PI) / 2), sin(w + (k * PI) / 2)), k === 0 || k === 2 ? sizeOf(BLOCK) : sizeOf(BLOCK) * 0.72)
  }
  done()
  return { t, n, inside }
}
/** The color of ray i: 0 the far red, 1 the far violet. */
const hueOf = (i: number): number => fract(i * 0.6180339887 + 0.5)
/** Dense flint, and then some: glass that bends blue much more than red. */
const indexOf = (hue: number): number => 1.475 + 0.12 * hue + 0.05 * hue * hue
// Rows 0 to 7: where leg r of each ray starts, and its way. Rows 8 to 15: how much light it has.
const path: Buffer = buffer({ size: [RAYS, LEGS * 2], float: 32, filter: 'nearest', repeat: LEGS }, p => {
  const i = p.cell.x
  const isLight = p.cell.y > LEGS - 0.5
  const leg = isLight ? p.cell.y - LEGS : p.cell.y
  if (leg < 0.5) {
    const a = drive.at(vec2(0, 0))
    const b = drive.at(vec2(1, 0))
    // Three lamps: the one you hold, and two that come on while Claude works.
    const isMain = i < MAIN
    const isThird = i >= MAIN + (RAYS - MAIN) / 2
    const from = isMain ? vec2(a.xy) : isThird ? vec2(0.028, 0.045) : vec2(wide() - 0.03, 0.955)
    const goal = isMain ? vec2(a.xy + a.zw) : vec2(isThird ? at(BLOCK) + vec2(0.012, -0.01) : at(BALL) + vec2(0.03, 0.012))
    const d = normalize(vec2(goal - from))
    const n = isMain ? MAIN : (RAYS - MAIN) / 2
    const k = isMain ? i : isThird ? i - MAIN - (RAYS - MAIN) / 2 : i - MAIN
    // Each frame looks at places between the last one's, so that few rays pass for many.
    const x = fract((k + 0.5) / n + hash(k, frame % 1024, 5) * 0.02 + fract(frame * 0.7548777)) - 0.5
    const half = isMain ? mix(0.0125, 0.0032 + 0.0012 * sin(time * 1.9), b.y) : 0.008
    const o = vec2(from + vec2(-d.y, d.x) * x * 2 * half)
    const power = isMain ? 1 + 0.25 * b.y * sin(time * 1.9) - 0.35 * b.y : b.x * 0.85
    return isLight ? vec4(power, 0, 0, 0) : vec4(o, d)
  }
  const was = path.at(vec2(i, leg - 1))
  const lit = path.at(vec2(i, leg - 1 + LEGS)).x
  if (lit < 0.0005) {
    return isLight ? vec4(0) : was
  }
  const o = vec2(was.xy)
  const d = vec2(was.zw)
  const hit = meet(o, d)
  const spot = vec2(o + d * hit.t)
  if (hit.t > END - 0.01) {
    // Nothing more in its way: it is drawn as far as the edge of the window, and no farther.
    const outX = abs(d.x) < 0.0001 ? 9 : ((d.x > 0 ? wide() : 0) - o.x) / d.x
    const outY = abs(d.y) < 0.0001 ? 9 : ((d.y > 0 ? 1 : 0) - o.y) / d.y
    return isLight ? vec4(0) : vec4(o + d * clamp(min(outX, outY) + 0.01, 0, END), d)
  }
  const index = indexOf(hueOf(i))
  const eta = hit.inside > 0.5 ? index : 1 / index
  const n = vec2(hit.inside > 0.5 ? hit.n * -1 : hit.n)
  const c = clamp(-dot(d, n), 0, 1)
  const k = 1 - eta * eta * (1 - c * c)
  const back = vec2(d + n * 2 * c)
  let share = 1
  let way = vec2(back)
  if (k > 0) {
    // Part goes on and part comes back: this ray does one of the two, and stands for its share.
    const c2 = sqrt(k)
    const rs = (eta * c - c2) / (eta * c + c2)
    const rp = (c - eta * c2) / (c + eta * c2)
    const f = clamp(0.5 * (rs * rs + rp * rp), 0, 1)
    const odds = max(f, 0.14)
    const isBack = hash(i, leg, 9) < odds
    way = isBack ? back : vec2(d * eta + n * (eta * c - c2))
    share = isBack ? f / odds : (1 - f) / (1 - odds)
  }
  way = normalize(way)
  return isLight ? vec4(lit * share * 0.97, 0, 0, 0) : vec4(spot + way * 0.00002, way)
})

/** The light of one color, so made that all of them together are white. */
const spectrum = (h: number): vec3 =>
  vec3(
    0.8993 * (exp(-sq((h - 0.13) / 0.2)) + 0.4 * exp(-sq((h - 1) / 0.12))),
    1.0258 * exp(-sq((h - 0.46) / 0.165)),
    1.0303 * exp(-sq((h - 0.78) / 0.17)),
  )
const field = buffer({ scale: 0.6, float: 16 })
const light = shapes({ count: 2, instances: RAYS * (LEGS - 1), draw: 'lines', cover: 1.7, into: field, blend: 'add', clear: true }, (v, k) => {
  const i = k % RAYS
  const leg = floor(k / RAYS)
  const a = path.at(vec2(i, leg))
  const b = path.at(vec2(i, leg + 1))
  const lit = path.at(vec2(i, leg + LEGS)).x
  const spot = v < 0.5 ? vec2(a.xy) : vec2(b.xy)
  // A slanting line has fewer pixels to its length than a level one: it makes up for it.
  const run = vec2(abs(b.xy - a.xy))
  const even = length(run) / max(max(run.x, run.y), 0.00001)
  return { at: vec2((spot / vec2(wide(), 1)) * 2 - 1), a: vec4(spectrum(hueOf(i)) * lit * even * 0.05, 0), hide: lit < 0.001 }
}, s => vec4(vec3(s.a.rgb), 0))
// What the eye keeps of the last few frames.
const glow: Buffer = buffer({ scale: 0.6, float: 16 }, p => {
  const now = field.at(p.cell)
  return first || fresh ? now : mix(glow.at(p.cell), now, 1 - exp(-dt * 3.4))
})

// --- The bench ---------------------------------------------------------------------------------------------------------------------
const PITCH = 0.05
/** The bench at q: a pale plate with a hole in it every two fingers. */
const plate = (q: vec2, calm: number): vec3 => {
  const sheen = noise(vec2(q.x * 3, q.y * 420), 11) * 0.6 + noise(vec2(q.x * 9, q.y * 900), 12) * 0.4
  let c = vec3(vec3(0.87, 0.888, 0.915) * (0.985 + 0.03 * sheen))
  const o = vec2((fract(vec2(q.x - wide() / 2, q.y) / PITCH) - 0.5) * PITCH)
  const r = length(o)
  c = mix(c, vec3(0.93, 0.945, 0.965), smoothstep(0.0072, 0.0058, r) * smoothstep(0, 0.004, -o.y + o.x + 0.002) * 0.8 * (1 - calm))
  return mix(c, mix(vec3(0.5, 0.53, 0.58), vec3(0.63, 0.665, 0.71), smoothstep(0.004, -0.004, o.y - o.x)), smoothstep(0.0054, 0.0044, r) * (1 - 0.6 * calm))
}
/** How far q is outside piece i, and which way is out. */
const shape = (q: vec2, i: number): vec3 => {
  const o = vec2(q - at(i))
  const r = sizeOf(i)
  const w = angle(i)
  if (i === BALL) {
    return vec3(length(o) - r, o / max(length(o), 0.0001))
  }
  if (i === LENS) {
    const side = vec2(vec2(cos(w), sin(w)) * r * 0.79)
    const a = vec2(o + side)
    const b = vec2(o - side)
    return length(a) > length(b) ? vec3(length(a) - r, a / length(a)) : vec3(length(b) - r, b / length(b))
  }
  let d = -9
  let n = vec2(0)
  const count = i === BLOCK ? 4 : 3
  for (const k of [0, 1, 2, 3]) {
    if (k < count) {
      const m = vec2(cos(w + (k * 2 * PI) / count), sin(w + (k * 2 * PI) / count))
      const x = dot(o, m) - (i === BLOCK && k % 2 === 1 ? r * 0.72 : r)
      if (x > d) {
        d = x
        n = vec2(m)
      }
    }
  }
  return vec3(d, n)
}
const CARD = [-0.235, 0.15, 0.168, 0.034] as const
const show = picture(p => {
  const q = vec2(p.point / size.y)
  const e = (p.px / size.y) * 0.8
  const b = drive.at(vec2(1, 0))
  // Which piece is here, and what the others keep off the bench: daylight falls from the upper left.
  let near = vec3(9, 0, 0)
  let which = -1
  let shade = 0
  for (const i of [0, 1, 2, 3, 4]) {
    const s = shape(q, i)
    if (s.x < near.x) {
      near = vec3(s)
      which = i
    }
    const t = shape(vec2(q - vec2(0.011, -0.015)), i).x
    shade = max(shade, smoothstep(0.02, -0.012, t) * (0.55 + 0.45 * smoothstep(-0.05, 0, t)))
  }
  const d = near.x
  const n = vec2(near.yz)
  const isGlass = smoothstep(e, -e, d)
  // Through the glass the bench is moved aside, most of all near its edges.
  const bent = which === BALL ? vec2(at(BALL) + (q - at(BALL)) * (0.52 + 0.4 * sq(1 + d / sizeOf(BALL)))) : vec2(q + n * 0.016 * smoothstep(-0.05, 0, d) - vec2(0.006, -0.008))
  const words = smoothstep(composer.x - 0.1, composer.x + 0.05, p.uv.x) * smoothstep(composer.z + 0.1, composer.z - 0.05, p.uv.x)
  let c = plate(isGlass > 0.5 ? bent : q, words)
  c = vec3(c * (1 - vec3(0.27, 0.23, 0.18) * shade * (1 - isGlass)))

  // The card: fifteen lines of one lamp's light, kept in order of color.
  const o = vec2(q - vec2(fromSide(CARD[0]), CARD[1]))
  const half = vec2(CARD[2] * (isNarrow() ? 0.6 : 1), CARD[3])
  const card = max(abs(o.x) - half.x, abs(o.y) - half.y)
  c = vec3(c * (1 - 0.24 * smoothstep(0.012, -0.004, max(abs(o.x - 0.004) - half.x, abs(o.y + 0.006) - half.y)) * step(0, card)))
  if (card < e) {
    let k = vec3(0.965, 0.96, 0.945)
    const u = (o.x / half.x) * 0.5 + 0.5
    const x = (u - 0.035) / 0.93
    const slot = clamp(floor(x * 15), 0, 14)
    const f = x * 15 - slot - 0.5
    const isIn = step(abs(o.y - 0.006), half.y * 0.56) * step(0, x) * step(x, 1)
    const on = smoothstep(slot + 0.15, slot + 0.95, b.z)
    const hue = spectrum(0.1 + (slot / 14) * 0.82)
    const pure = vec3(hue / max(hue.r, max(hue.g, hue.b)))
    k = mix(k, vec3(0.885, 0.885, 0.88), isIn)
    k = mix(k, vec3(mix(vec3(0.16, 0.16, 0.2), pure, 0.9)), isIn * on * smoothstep(0.31, 0.25, abs(f)))
    k = mix(k, vec3(0.6, 0.61, 0.64), isIn * (1 - on) * smoothstep(0.07, 0.03, abs(f)) * 0.75)
    k = mix(k, vec3(k * mix(vec3(1), pure, 0.32)), isIn * on * smoothstep(0.52, 0.2, abs(f)))
    // A scale under it.
    const tick = abs(fract(x * 30 + 0.5) - 0.5) / 30
    k = mix(k, vec3(0.32, 0.34, 0.38), step(tick, 0.0024) * step(o.y, -half.y * 0.55) * step(-half.y * (floor(x * 30 + 0.5) % 2 < 0.5 ? 0.82 : 0.7), o.y) * step(0, x) * step(x, 1))
    c = mix(c, k, smoothstep(e, -e, card))
  }

  // Glass: clear, a little green, dark where it turns away, with the window of the room along its edges.
  const sun = dot(n, vec2(-0.6, 0.8))
  if (isGlass > 0) {
    const deep = -d
    const depth = clamp(deep / 0.05, 0, 1)
    let g = vec3(c * mix(vec3(0.8, 0.88, 0.9), vec3(0.94, 0.972, 0.975), depth))
    const bevel = smoothstep(0.0115, 0.0095, deep)
    g = vec3(g + vec3(1, 1, 0.98) * bevel * max(sun, 0) * 0.3 - vec3(0.32, 0.26, 0.22) * bevel * max(-sun, 0))
    g = mix(g, vec3(0.42, 0.52, 0.57), smoothstep(0.0013, 0.0004, abs(deep - 0.0105)) * 0.42)
    if (which === BALL) {
      const m = vec2((q - at(BALL)) / sizeOf(BALL))
      const r = length(m)
      g = mix(g, vec3(0.45, 0.56, 0.62), 0.55 * smoothstep(0.72, 1, r) * (0.55 - 0.45 * dot(m, vec2(-0.6, 0.8))))
      const w = vec2(m - vec2(-0.34, 0.44))
      const pane = smoothstep(0.03, 0, max(abs(w.x * 0.9 + w.y * 0.35) - 0.17, abs(w.y - w.x * 0.45) - 0.12)) * step(0.014, abs(w.x * 0.9 + w.y * 0.35))
      g = mix(g, vec3(1), pane * 0.85)
      g = vec3(g + 0.22 * smoothstep(0.2, 0, abs(r - 0.86)) * smoothstep(0.3, 1, dot(m, vec2(0.6, -0.8))))
    } else {
      // A long soft reflection across the top face.
      const slide = dot(vec2(q - at(max(which, 0))), vec2(0.6, 0.8)) + 0.012
      g = vec3(g + vec3(0.13) * smoothstep(0.013, 0.004, abs(slide)) * smoothstep(0.01, 0.016, deep))
    }
    g = mix(g, vec3(0.3, 0.4, 0.45), smoothstep(0.0022, 0.0006, deep) * (0.62 - 0.3 * sun))
    c = mix(c, g, isGlass)
  }

  // The rays. On a pale bench a colored light shows by what it lacks: so it stains, and only the strongest dazzles.
  const l = vec3(glow.sample(p.uv).rgb)
  const top = max(l.r, max(l.g, l.b))
  const amount = 1 - exp(-3.7 * pow(top, 0.6))
  const hue = vec3(l / max(top, 0.0001))
  const strong = amount * (1 - 0.42 * words)
  c = vec3(mix(c, vec3(c * mix(vec3(0.05), vec3(1), hue)), strong * 0.94) + hue * strong * 0.24 + vec3(1) * smoothstep(0.5, 2.4, min(l.r, min(l.g, l.b))) * 0.4)

  // The lamps, in black and brass.
  const a = drive.at(vec2(0, 0))
  const lamp = (from: vec2, way: vec2, on: number): void => {
    const m = vec2(q - from)
    const x = dot(m, way)
    const y = m.x * -way.y + m.y * way.x
    const body = max(abs(x + 0.036) - 0.033, abs(y) - 0.0165)
    const nose = max(abs(x + 0.0025) - 0.0035, abs(y) - 0.0135)
    const dark = smoothstep(0.012, -0.004, max(abs(x + 0.036 - 0.006) - 0.036, abs(y + (way.x > 0 ? 0.011 : -0.011)) - 0.0165))
    c = vec3(c * (1 - 0.3 * dark * step(0, min(body, nose))))
    const roll = 0.35 + 0.65 * exp(-sq((y / 0.0165 - (way.x > 0 ? 0.4 : -0.4)) / 0.36))
    c = mix(c, vec3(vec3(0.24, 0.255, 0.29) * roll * (1 - 0.35 * step(0.4, fract(x * 170)) * step(x, -0.045))), smoothstep(e, -e, body))
    c = mix(c, vec3(vec3(0.93, 0.7, 0.34) * (0.4 + 0.75 * roll)), smoothstep(e, -e, nose))
    c = vec3(c + vec3(1, 0.97, 0.88) * exp(-length(vec2(x - 0.001, y * 0.7)) / 0.0085) * 0.6 * on)
  }
  lamp(vec2(0.028, 0.045), normalize(vec2(at(BLOCK) + vec2(0.012, -0.01) - vec2(0.028, 0.045))), b.x)
  lamp(vec2(wide() - 0.03, 0.955), normalize(vec2(at(BALL) + vec2(0.03, 0.012) - vec2(wide() - 0.03, 0.955))), b.x)
  lamp(vec2(a.xy), vec2(a.zw), 1)

  c = mix(c, vec3(0.93, 0.94, 0.955), words * 0.3)
  c = vec3(c * (1.03 - 0.12 * smoothstep(0, 1.5, length(vec2(q - vec2(0, 1))))) * (1 - 0.1 * smoothstep(0.45, 0.8, length(vec2(p.uv - 0.5)))))
  return vec4(clamp(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

export default shader({ fps: 30, passes: [dice, spins, drive, path, field, light, glow, show] })
