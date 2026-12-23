// Liquid Chrome. Two bodies of mirror-bright ferrofluid and the drops around them, in the icy light of a 2000 album cover.
//
// "drops" is the physics: thirty bodies pulled home, pushed apart, stirred round, and drawn to the pointer, which is a magnet.
// "field" adds each one up as a smooth lobe that carries its own normal, so where lobes meet they run together like liquid;
// spikes stand on the two large ones in the directions the magnet pulls. The picture turns the sum into one surface and
// reflects a studio in it. Press and the field flips: the metal bursts, then gathers. Claude at work (`busy`) sets the spikes
// going and the drops circling, each finished turn (`turns`) lets a drop fall in, and while Claude waits on you (`asks`) it
// breathes, pink at its rim.
import {
  PI, abs, buffer, clamp, composer, cos, dot, dt, exp, first, floor, fract, fresh, fwidth, int, length, log, max, min, mix,
  normalize, picture, pointers, pow, range, shader, shapes, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const live = values({ busy: [0, 1], asks: [0, 1], turns: [0, 15] })

const sq = (x: number): number => x * x
const hash = (x: number, seed: number): number => {
  let h = int(int(floor(x)) * 1836311903 + int(seed) * 433494437)
  h = int(h ^ (h >>> 15))
  h = int(h * -2048144789)
  h = int(h ^ (h >>> 13))
  h = int(h * -1028477387)
  return unsigned(int(h ^ (h >>> 16))) / 4294967296
}
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)
const unit = (): number => min(size.x / 1512, size.y / 945) * 0.5 + 0.5 * max(size.x / 1512, size.y / 945)

// --- What drives it --------------------------------------------------------------------------------------------------------------
// Texel 0: busy and asks, eased, how burst it is, turns seen. Texel 1: the magnet's place in points, its strength, and how
// long ago a drop came down.
const drive: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  let at = vec2(0)
  let on = 0
  let hit = 0
  for (const k of pointers) {
    if (k.gone === 0) {
      at = vec2(k.at)
      on = 1
      hit = max(hit, k.down * step(k.age, 0.05))
    }
  }
  if (p.cell.x < 0.5) {
    if (first) {
      return vec4(live.busy, live.asks, 0, live.turns)
    }
    // It takes a moment to burst, and a second press soon after adds little: a flicker would stop the scene.
    const burst = a.z * exp(-dt / 1.6) + hit * (1 - a.z) * 0.9
    return vec4(mix(a.xy, vec2(live.busy, live.asks), 1 - exp(-dt * 1.6)), burst, live.turns)
  }
  if (first) {
    return vec4(size / 2, 0, 9)
  }
  const isNew = floor(live.turns + 0.02) > floor(a.w + 0.02)
  const to = on > 0.5 ? (b.z < 0.02 ? at : mix(b.xy, at, 1 - exp(-dt * 2.6))) : vec2(b.xy)
  return vec4(to, mix(b.z, on, 1 - exp(-dt * 1.8)), isNew ? 0 : min(b.w + dt, 9))
})
const mood = (): vec4 => drive.at(vec2(0, 0))
const magnet = (): vec4 => drive.at(vec2(1, 0))
const FALL = 0.9

// --- The drops -------------------------------------------------------------------------------------------------------------------
const DROPS = 30
// 0 and 1 are the bodies. Large lobes sit half sunk in them and give them their shape; the rest are loose drops.
const isLobe = (i: number): boolean => (i > 1 && i < 7) || (i > 21 && i < 25)
const isLeft = (i: number): boolean => i === 1 || i > 21
/** Where a body rests, in points. */
const home = (left: boolean): vec2 => vec2(size * (left ? vec2(0.085, 0.34) : vec2(0.885, 0.56)))
/** How large each is, in points: the two bodies, then drops of all sizes. A burst turns body into drops. */
const radius = (i: number): number => {
  const m = mood()
  if (i < 2) {
    return (i === 0 ? 142 + 1.8 * live.turns : 92 + 1 * live.turns) * (1 - 0.5 * m.z) * (1 + 0.03 * m.y * sin(time * 1.9)) * unit()
  }
  if (isLobe(i)) {
    return mix(0.42, 0.72, hash(i, 3)) * (isLeft(i) ? 88 : 132) * (1 - 0.3 * m.z) * unit()
  }
  return mix(7, 40, pow(hash(i, 3), 2.4)) * (1 + 0.5 * m.z) * unit()
}
/** How far from the middle of its body one keeps, in radii of the body. */
const height = (i: number): number => (isLobe(i) ? 0.72 + 0.42 * hash(i, 7) : 1.35 + 0.75 * hash(i, 7))
// Place and speed of each, in points.
const drops: Buffer = buffer({ size: [DROPS, 1], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const left = isLeft(i)
  const u = unit()
  const h = hash(i, 5) * 2 * PI
  const rest = home(left)
  if (first || fresh) {
    return vec4(rest + (i < 2 ? vec2(0) : vec2(cos(h), sin(h)) * radius(left ? 1 : 0) * height(i)), 0, 0)
  }
  const me = drops.at(p.cell)
  const m = mood()
  const g = magnet()
  let at = vec2(me.xy)
  let v = vec2(me.zw)
  let f = vec2(0)
  const toMagnet = vec2(g.xy - at)
  const far = length(toMagnet)
  if (i < 2) {
    // A body drifts about its place and leans to the magnet.
    const sway = vec2(sin(time * 0.31 + i * 2), sin(time * 0.43 + i)) * 14 * u
    f = vec2((rest + sway - at) * 5 + toMagnet * 1.7 * g.z * exp(-sq(far / (330 * u))) - v * 4.5)
  } else {
    const body = drops.at(vec2(left ? 1 : 0, 0))
    const out = vec2(at - body.xy)
    const d = max(length(out), 1)
    const way = vec2(out / d)
    const big = radius(left ? 1 : 0)
    // Each keeps a height of its own over the body, and goes round it.
    const high = big * height(i) + 14 * u * sin(time * 0.7 + h) + 150 * u * m.z * (0.5 + hash(i, 8))
    const pace = (isLobe(i) ? 6 + 12 * m.x : 9 + 48 * m.x * (0.5 + hash(i, 9))) * u * (left ? -1 : 1)
    f = vec2(way * (high - d) * 7 + (vec2(-way.y, way.x) * pace - v) * 4.5)
    f = vec2(f + toMagnet * 6 * g.z * (1 - m.z) * exp(-sq(far / (170 * u))))
    const mine = radius(i)
    for (const j of range(2, DROPS)) {
      const o = drops.at(vec2(j, 0))
      const gap = vec2(at - o.xy)
      const l = max(length(gap), 0.5)
      const near = (mine + radius(j)) * 0.95
      if (l < near) {
        f = vec2(f + (gap / l) * (near - l) * 12)
      }
    }
  }
  const h2 = min(dt, 0.034)
  v = vec2(v + f * h2)
  v = vec2(v * min(1, (1400 * u) / max(length(v), 1)))
  at = vec2(at + v * h2)
  return vec4(at, v)
})

// --- The metal as one field ------------------------------------------------------------------------------------------------------
// A lobe is 1 at its middle and 0 at its edge. What adds up is exp(GLUE * lobe): its log is a smooth union of them all. With
// it goes the lobe's normal, so the sum of those is the normal of the union.
const GLUE = 3.4
const lobe = (f: number, n: vec2): vec4 => {
  const w = max(exp(GLUE * f) - 0.035, 0)
  return vec4(w, n * w, 0)
}
const field = buffer({ scale: 0.75, float: 16 })
const balls = shapes({ count: 4, instances: DROPS + 1, draw: 'strip', cover: 0.85, into: field, blend: 'add', clear: true }, (v, i) => {
  const c = corner(v)
  const g = magnet()
  let at = vec2(0)
  let r = 0
  if (i < DROPS) {
    at = vec2(drops.at(vec2(i, 0)).xy)
    r = radius(i)
  } else {
    // The one a finished turn lets fall.
    const to = drops.at(vec2(0, 0)).xy
    const f = clamp(g.w / FALL, 0, 1)
    r = 30 * unit()
    at = vec2(to.x, mix(size.y + 60, to.y + radius(0) * 0.8, f * f))
  }
  const spot = vec2(at + c * r * 1.42)
  return { at: vec2((spot / size) * 2 - 1), a: vec4(c * 1.42, 0, 0), hide: i === DROPS && g.w > FALL }
}, s => lobe(1 - dot(s.a.xy, s.a.xy), vec2(s.a.xy)))

const SPIKES = 70
const spikes = shapes({ count: 4, instances: SPIKES * 2, draw: 'strip', cover: 0.7, into: field, blend: 'add' }, (v, i) => {
  const b = i < SPIKES ? 0 : 1
  const n = i % SPIKES
  const body = drops.at(vec2(b, 0))
  const r = radius(b)
  const m = mood()
  const g = magnet()
  // Evenly over the half of the ball that shows, and a little beyond its edge.
  const z = 1 - (n + 0.5) / (SPIKES * 0.92)
  const flat = sqrt(max(1 - z * z, 0))
  const turn = n * 2.399963 + time * 0.05
  const way = vec3(cos(turn) * flat, sin(turn) * flat, z)
  // The magnet hangs a little in front of the metal.
  const to = vec3((g.xy - body.xy) / r, 0.75)
  const off = length(to)
  const pull = pow(max(dot(way, vec3(to / off)), 0), 5) * g.z * smoothstep(3.4, 1.1, off)
  // At work a swell runs over them.
  const swell = m.x * 0.4 * (0.6 + 0.4 * sin(time * 1.1 + way.y * 2.6 + way.x * 1.4))
  const tall = max(pull * 0.8, swell) * (1 - m.z) * mix(0.35, 1, smoothstep(0.4, 0.8, flat))
  const long = r * tall
  const wide = r * 0.2
  const run = vec2(way.xy * long)
  const l = length(run)
  const u = l > 0.5 ? vec2(run / l) : vec2(1, 0)
  const c = corner(v)
  const root = vec2(body.xy + way.xy * r * 0.93)
  // Along the spike from behind its root to past its tip, and across it.
  const along = c.x < 0 ? -wide * 1.4 : l + wide * 1.4
  const across = c.y * wide * 1.4
  const spot = vec2(root + u * along + vec2(-u.y, u.x) * across)
  return { at: vec2((spot / size) * 2 - 1), a: vec4(along / wide, across / wide, l / wide, z), b: vec4(u, tall, 0), hide: tall < 0.02 }
}, s => {
  const long = s.a.z
  const x = s.a.x
  // Thinner toward the tip.
  const f = clamp(x / max(long, 0.01), 0, 1)
  const thin = mix(1, 0.16, pow(f, 0.8))
  const past = x < 0 ? x : max(x - long, 0) / 0.5
  const y = s.a.y / thin
  const d = y * y + past * past
  // One that points at you stands higher than the ball under it.
  const top = sq(s.a.w + 0.25) * (1 + s.b.z)
  const u = vec2(s.b.xy)
  const n = vec2(u * (x < 0 ? x * 0.9 : 0.25 * f + min(past, 0.7)) + vec2(-u.y, u.x) * clamp(y, -1, 1) * 0.95)
  return lobe(min(top + 0.12, 1.25) * smoothstep(0, 0.1, s.b.z) - d - (1 - smoothstep(0, 0.1, s.b.z)) * 0.5, n)
})

// --- The studio -------------------------------------------------------------------------------------------------------------------
/** What the metal sees that way: a white horizon, blue over it, violet to pink under it, and lamps. */
const studio = (r: vec3): vec3 => {
  const y = r.y + 0.06 * sin(r.x * 2.6 + time * 0.2) + 0.1 * r.x
  const sky = mix(mix(vec3(0.97, 0.99, 1), vec3(0.62, 0.72, 0.86), smoothstep(0.03, 0.5, y)), vec3(0.2, 0.25, 0.4), smoothstep(0.4, 0.98, y))
  const ground = mix(mix(vec3(0.1, 0.1, 0.17), vec3(0.52, 0.5, 0.66), smoothstep(0, -0.3, y)), vec3(0.98, 0.9, 0.96), smoothstep(-0.22, -0.85, y))
  let c = mix(ground, sky, smoothstep(-0.025, 0.025, y))
  // A large window with a bar across it, and a strip.
  const w = vec2(r.x * 0.9 + r.y * 0.25 + 0.36, r.y - r.x * 0.14 - 0.6)
  c = mix(c, vec3(1), smoothstep(0.07, 0, max(abs(w.x) - 0.3, abs(w.y) - 0.2)) * smoothstep(0.012, 0.03, abs(w.x + 0.02)))
  return mix(c, vec3(1, 0.98, 1), smoothstep(0.08, 0, max(abs(r.x - 0.76) - 0.05, abs(r.y - 0.05) - 0.5)) * 0.8)
}
const words = (uv: vec2): number => smoothstep(composer.x - 0.16, composer.x + 0.08, uv.x) * smoothstep(composer.z + 0.16, composer.z - 0.08, uv.x)
/** The room behind: ice blue to pearl pink, and a faint sheet of marks. */
const room = (uv: vec2, at: vec2): vec3 => {
  const u = unit()
  let c = mix(vec3(0.95, 0.84, 0.93), vec3(0.7, 0.82, 0.95), smoothstep(-0.05, 1.05, uv.y * 0.8 + uv.x * 0.25))
  c = mix(c, vec3(0.97, 0.985, 1), 0.75 * exp(-sq((uv.x - 0.5) / 0.3) - sq((uv.y - 0.45) / 0.42)))
  // Rings round the large body, like the grooves of a disc.
  const calm = 1 - words(uv)
  const d = length(vec2(at - home(false))) / u
  const ring = smoothstep(1.2, 0.2, abs(fract(d / 58) - 0.5) * 58) * smoothstep(900, 250, d) * 0.35
  const g = vec2(abs(fract(at / (54 * u)) - 0.5) * 54)
  const plus = smoothstep(1.1, 0.5, min(g.x, g.y)) * step(max(g.x, g.y), 4.5)
  return vec3(c - vec3(0.2, 0.15, 0.06) * (plus * 0.9 + ring) * (0.35 + 0.65 * calm))
}

const show = picture(p => {
  const s = field.sample(p.uv)
  const m = mood()
  const g = magnet()
  let c = room(p.uv, p.point)
  // Its shade, soft and low.
  const from = vec2(p.uv + vec2(-26, 46) * unit() / size)
  const under = log(field.sample(from).x * step(0, from.x) * step(from.y, 1) + 0.01) / GLUE
  c = vec3(c * (1 - vec3(0.26, 0.2, 0.09) * smoothstep(-0.75, 0.6, under)))
  const f = log(s.x + 0.004) / GLUE
  const edge = max(fwidth(f), 0.0001)
  const cover = smoothstep(-0.7, 0.7, f / edge)
  if (cover > 0) {
    let n2 = vec2(s.yz / max(s.x, 0.001))
    // The drop that fell in sends a ring over the body.
    const body = drops.at(vec2(0, 0)).xy
    const age = g.w - FALL
    if (age > 0 && age < 3) {
      const away = vec2(p.point - body - vec2(0, radius(0) * 0.7))
      const l = max(length(away), 1) / unit()
      n2 = vec2(n2 + (away / l) * sin(l * 0.07 - age * 5.5) * 0.24 * exp(-age * 1.5) * smoothstep(age * 130, age * 80 - 20, l))
    }
    // Upright at the rim, whatever ran together there.
    const l2 = max(length(n2), 0.001)
    const lean = min(max(l2, sqrt(clamp(1 - f * 1.6, 0, 1)) * smoothstep(0, 0.35, l2)), 0.995)
    const n = vec3((n2 / l2) * lean, sqrt(1 - lean * lean))
    const r = vec3(2 * n.z * n.x, 2 * n.z * n.y, 2 * n.z * n.z - 1)
    let metal = studio(r)
    // A film of oil over the chrome, strongest at the rim.
    const rim = pow(1 - n.z, 2)
    const hue = vec3(0.5 + 0.5 * cos(6.28 * (n.z * 1.3 + n.x * 0.25 + vec3(0, 0.33, 0.67))))
    metal = vec3(metal * mix(vec3(1), vec3(0.7 + 0.6 * hue), 0.16 + 0.75 * rim))
    metal = mix(metal, vec3(1, 0.42, 0.75), rim * m.y * (0.5 + 0.35 * sin(time * 1.9)))
    c = mix(c, metal, cover)
  }
  c = mix(c, vec3(0.955, 0.965, 0.99), words(p.uv) * 0.25)
  return vec4(clamp(c, vec3(0), vec3(1)), 1)
})

// --- Glints -----------------------------------------------------------------------------------------------------------------------
// The four-pointed stars of the time, where the window shines in a body.
const glints = shapes({ count: 4, instances: 3, draw: 'strip', cover: 0.06, blend: 'add' }, (v, i) => {
  const b = i === 1 ? 1 : 0
  const body = drops.at(vec2(b, 0))
  const r = radius(b)
  const c = corner(v)
  const at = vec2(body.xy + (i < 2 ? vec2(-0.27, 0.42) : vec2(0.62, 0.05)) * r)
  const wax = (i < 2 ? 1 : 0.55) * (0.72 + 0.28 * sin(time * 0.8 + i * 2)) * (1 - mood().z)
  const spot = vec2(at + c * r * 0.62 * wax)
  return { at: vec2((spot / size) * 2 - 1), a: vec4(c, wax, 0) }
}, s => {
  const q = vec2(abs(s.a.xy))
  const star = max(0.012 / (q.y + 0.012) * sq(max(1 - q.x, 0)), 0.012 / (q.x + 0.012) * sq(max(1 - q.y, 0)))
  const glow = pow(max(1 - length(s.a.xy), 0), 3) * 0.35
  return vec4(vec3(1, 0.98, 1) * (star + glow) * s.a.z * 0.9, 0)
})

export default shader({ fps: 30, passes: [drive, drops, field, balls, spikes, show, glints] })
