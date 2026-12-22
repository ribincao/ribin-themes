// Event Horizon. A Schwarzschild black hole, lit by the disk that falls into it.
//
// Nothing here is a painted ring. Light near the hole follows u'' = -u + 3/2 u^2 (u = 1/r, the hole's radius is 1), and
// the hole is round, so a ray's whole path hangs on one number: the angle it leaves the eye at. "paths" solves
// that equation once, 160 thousand times over: for each angle, how far out the light is after each turn about the hole.
// From then on a pixel looks its path up: where it cuts the disk's plane the first, second and third time (the far side
// of the disk lifted over the top, the underside below, the thin ring), and which way it leaves for the stars.
//
// "gas" is the disk's own weather, kept by angle and radius: every ring turns at its own Kepler speed, so whatever a
// press drops in is sheared into a spiral by the same law that shears the real thing.
// Claude at work (`busy`) feeds the disk; a finished turn (`turns`) lights the jets.
import {
  PI, abs, atan, buffer, clamp, cos, dot, dt, exp, first, floor, fract, fwidth, int, length, max, min, mix, mod, normalize,
  picture, pointers, pow, shader, sin, size, smoothstep, sqrt, step, time, unsigned, values, vec2, vec3, vec4,
} from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

const live = values({ busy: [0, 1], asks: [0, 1], turns: [0, 15] })

const EYE = 22 // How far the eye is, in the hole's radii
const EDGE = 0.11551 // The angle at the eye of the last ray that gets away: asin(sqrt(27/4) / EYE * sqrt(1 - 1 / EYE))
const INNER = 2.6
const OUTER = 11.5
const TURNS = 9.6 // How far round the hole a path is kept, in radians: a little over a turn and a half

const sq = (x: number): number => x * x
const hash = (x: number, y: number, seed: number): number => {
  let h = int(int(floor(x)) * 1836311903 + int(floor(y)) * 1971215073 + int(seed) * 433494437)
  h = int(h ^ (h >>> 15))
  h = int(h * -2048144789)
  h = int(h ^ (h >>> 13))
  h = int(h * -1028477387)
  return unsigned(int(h ^ (h >>> 16))) / 4294967296
}

// --- The paths of light, solved once -------------------------------------------------------------------------------
// Across: the angle at the eye, close together near the last ray that escapes. Left half falls in, right half gets away.
const angleAt = (x: number): number => {
  const s = x * 2 - 1
  return s < 0 ? EDGE * (1 + s * s * s) : EDGE + 1.6 * s * s * s
}
const placeOf = (a: number): number => {
  const inn = 0.5 - 0.5 * pow(clamp(1 - a / EDGE, 0, 1), 1 / 3)
  const outt = 0.5 + 0.5 * pow(clamp((a - EDGE) / 1.6, 0, 1), 1 / 3)
  return a < EDGE ? min(inn, 0.4985) : max(outt, 0.5015)
}
const bend = (u: number): number => 1.5 * u * u - u

const paths = buffer({ size: [256, 128], float: 16, once: true }, p => {
  const a = max(angleAt(p.uv.x), 0.0004)
  const h = (p.uv.y * TURNS) / 48
  let u = 1 / EYE
  let v = (u * cos(a) * sqrt(1 - u)) / sin(a)
  let gone = 0
  for (let i = 0; i < 48; i++) {
    if (gone < 0.5) {
      const k1 = bend(u)
      const u2 = u + 0.5 * h * v
      const v2 = v + 0.5 * h * k1
      const k2 = bend(u2)
      const u3 = u + 0.5 * h * v2
      const v3 = v + 0.5 * h * k2
      const k3 = bend(u3)
      const u4 = u + h * v3
      const v4 = v + h * k3
      u = clamp(u + (h / 6) * (v + 2 * v2 + 2 * v3 + v4), -2, 2)
      v = clamp(v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + bend(u4)), -40, 40)
      if (u > 1) {
        gone = 1
        u = 1.2
      }
      if (u < 0) {
        gone = 1
        u = -0.2
      }
    }
  }
  // Kept with it: how fast u is changing there, for the way the light is heading.
  return vec4(u, gone > 0.5 ? 0 : v, 0, 1)
})
// Which way a ray that gets away ends up going: the angle about the hole at which u comes to 0.
const exits = buffer({ size: [1024, 1], float: 32, filter: 'nearest', once: true }, p => {
  const a = max(angleAt(p.uv.x), 0.0004)
  let u = 1 / EYE
  let v = (u * cos(a) * sqrt(1 - u)) / sin(a)
  let at = 0
  let end = -1
  for (let i = 0; i < 64; i++) {
    if (end < 0) {
      const h = 0.19
      const k1 = bend(u)
      const v2 = v + 0.5 * h * k1
      const k2 = bend(u + 0.5 * h * v)
      const v3 = v + 0.5 * h * k2
      const k3 = bend(u + 0.5 * h * v2)
      const v4 = v + h * k3
      const nu = clamp(u + (h / 6) * (v + 2 * v2 + 2 * v3 + v4), -2, 2)
      v = clamp(v + (h / 6) * (k1 + 2 * k2 + 2 * k3 + bend(u + h * v3)), -40, 40)
      if (nu < 0) {
        end = at + (h * u) / max(u - nu, 0.00001)
      }
      if (nu > 1) {
        end = 0
      }
      u = nu
      at += h
    }
  }
  return vec4(max(end, 0), 0, 0, 1)
})

// --- Noise, painted once --------------------------------------------------------------------------------------------
const grain = (q: vec2, cells: number, seed: number): number => {
  const c = vec2(q * cells)
  const i = floor(c)
  const f = fract(c)
  const w = vec2(f * f * (3 - 2 * f))
  const at = (x: number, y: number): number => hash(mod(i.x + x, cells), mod(i.y + y, cells), seed)
  return mix(mix(at(0, 0), at(1, 0), w.x), mix(at(0, 1), at(1, 1), w.x), w.y)
}
const clouds = buffer({ size: [256, 256], once: true, wrap: 'repeat' }, p => {
  const n = (s: number): number =>
    grain(p.uv, 8, s) * 0.42 + grain(p.uv, 16, s + 1) * 0.27 + grain(p.uv, 32, s + 2) * 0.17 + grain(p.uv, 64, s + 3) * 0.09 + grain(p.uv, 128, s + 4) * 0.05
  return vec4(n(3), n(13), n(23), 1)
})

// --- The eye: where it is, what it remembers -----------------------------------------------------------------------
// x: how far round, y: how high, z: the turns seen so far, w: the jets' strength.
const eye: Buffer = buffer({ size: [1, 1], float: 32, filter: 'nearest' }, p => {
  const was = eye.at(vec2(0, 0))
  let aim = vec2(0.5, 0.5)
  for (const q of pointers) {
    if (q.gone === 0 && q.down < 0.5) {
      aim = q.where.xy
    }
  }
  const ease = 1 - exp(-dt * 1.6)
  const to = vec2((aim.x - 0.5) * 0.9, 0.15 + (aim.y - 0.5) * 0.2)
  const isNew = live.turns > was.z + 0.6
  const jet = isNew ? 1 : was.w * exp(-dt * 0.42)
  // The count goes back to 0 after 15: a smaller one is taken as it comes, and lights nothing.
  const seen = isNew ? floor(live.turns + 0.5) : min(was.z, live.turns + 0.5)
  if (first) {
    return vec4(0, 0.15, live.turns, 0)
  }
  return vec4(mix(was.x, to.x, ease), mix(was.y, to.y, ease), seen, jet)
})

type Ray = { a: number; e1: vec3; e2: vec3 }
const HOLE = vec2(0.79, 0.6)
const ROLL = -0.3
/** The ray through a point of the window: its angle from the hole, and the plane it stays in. The disk lies in y = 0. */
const rayOf = (uv: vec2): Ray => {
  const s = eye.at(vec2(0, 0))
  const scale = min(size.y, size.x * 0.72)
  const q0 = vec2(((uv - HOLE) * size) / (scale * 0.84))
  const q = vec2(q0.x * cos(ROLL) - q0.y * sin(ROLL), q0.x * sin(ROLL) + q0.y * cos(ROLL))
  const e1 = vec3(sin(s.x) * cos(s.y), sin(s.y), cos(s.x) * cos(s.y))
  const right = vec3(cos(s.x), 0, -sin(s.x))
  const up = vec3(-sin(s.x) * sin(s.y), cos(s.y), -cos(s.x) * sin(s.y))
  const e2 = normalize(vec3(right * q.x + up * q.y + vec3(0.00001, 0, 0)))
  return { a: atan(length(q), 1), e1, e2 }
}
const pathAt = (a: number, turn: number): vec4 => paths.sample(vec2(placeOf(a), turn / TURNS))
/** Where a ray first comes to the disk's plane, as an angle about the hole: then again every half turn. */
const meets = (r: Ray): number => mod(atan(-r.e1.y, r.e2.y), PI)
const spin = (r: number): number => 1.15 * sqrt(0.5 / (r * r * r)) * 2.2

// --- The gas ----------------------------------------------------------------------------------------------------------
// Across: the angle, a whole turn. Up: the radius, INNER to OUTER. Each ring is carried round at its own speed and drifts in.
const radiusAt = (y: number): number => INNER + (OUTER - INNER) * y
const gas: Buffer = buffer({ size: [512, 128], float: 16, wrap: 'repeat' }, p => {
  const r = radiusAt(p.uv.y)
  const y = p.uv.y + (dt * (0.1 + 0.5 / r)) / (OUTER - INNER)
  const x = p.uv.x - (spin(r) * dt) / (2 * PI)
  const inside = step(y, 0.992)
  let heat = gas.sample(vec2(x, min(y, 0.99))).x * inside * exp(-dt * 0.16)
  // Work feeds it: knots of gas come in at the rim, a few at a time.
  const beat = floor(time * 1.4)
  const since = fract(time * 1.4)
  const knot = hash(beat, 1, 5)
  const off = abs(fract(p.uv.x - knot + 0.5) - 0.5) * 2 * PI * r
  heat += live.busy * 5 * dt * exp(-off * off * 1.4) * exp(-sq((r - (7.4 + 2.6 * hash(beat, 2, 5))) * 1.5)) * (1 - since)
  for (const q of pointers) {
    if (q.gone === 0) {
      const ray = rayOf(q.where.xy)
      const turn = meets(ray)
      const u = pathAt(ray.a, turn).x
      const rr = 1 / max(u, 0.02)
      const at = vec3(ray.e1 * cos(turn) + ray.e2 * sin(turn))
      const ang = atan(at.z, at.x) / (2 * PI)
      const du = abs(fract(p.uv.x - ang + 0.5) - 0.5) * 2 * PI * r
      // Off the disk a press still lands: at the rim, on the side it was made.
      const dr = r - clamp(rr, INNER + 0.6, OUTER - 1.6)
      const near = exp(-(du * du + dr * dr) * (q.down > 0.5 ? 1.3 : 5))
      const moved = length(vec2(q.at - q.was))
      heat += near * (q.down > 0.5 ? 9 * exp(-q.age * 3) * dt * 3 : min(moved * 0.012, 0.25) * step(rr, OUTER) * step(0, u))
    }
  }
  return vec4(first ? 0 : min(heat, 4), 0, 0, 1)
})

// The color of a body that hot, from deep red through white to blue. 1 is the disk's middle.
const glow = (t: number): vec3 =>
  vec3(smoothstep(0, 0.75, t) * (1.05 - 0.16 * smoothstep(1.3, 2.4, t)), 0.86 * smoothstep(0.24, 1.55, t), 1.06 * smoothstep(0.72, 2.3, t))

const swirl = (r: number, ang: number, t: number, seed: number): number => {
  const turn = ang - (spin(r) * t) / (2 * PI)
  const wide = clouds.sample(vec2(turn * 2 + seed, r * 0.17 + seed * 0.7)).r
  const fine = clouds.sample(vec2(turn * 3 + seed * 3, r * 0.62 + seed)).g
  return wide * 0.55 + fine * 0.45
}
// The disk laid flat, once a frame: x how thick, y the heat of what fell in, z the grain of the color.
const flat = buffer({ size: [512, 128], wrap: 'repeat' }, p => {
  const r = radiusAt(p.uv.y)
  // The turbulence would wind up for ever: two copies take turns, each fading out before it has wound too far.
  const T = 26
  const f1 = fract(time / T)
  const f2 = fract(time / T + 0.5)
  const n = mix(swirl(r, p.uv.x, (f1 - 0.5) * T, 0.13), swirl(r, p.uv.x, (f2 - 0.5) * T, 0.57), abs(f1 * 2 - 1))
  const body = smoothstep(INNER, INNER + 0.55, r) * smoothstep(OUTER, OUTER * 0.42, r)
  const lanes = smoothstep(0.32, 0.68, n + 0.05 * sin(r * 7.5))
  const fresh = gas.sample(p.uv).x
  return vec4((body * (0.16 + 0.84 * lanes) + fresh * 0.5 * smoothstep(0, 0.6, body)) / 3, fresh / 4, n, 1)
})
/** What the disk sends the eye from one meeting: premultiplied light and how much it hides. */
const diskAt = (r: Ray, turn: number): vec4 => {
  const path = pathAt(r.a, turn)
  const u = path.x
  const rr = 1 / max(u, 0.02)
  const at = vec3(r.e1 * cos(turn) + r.e2 * sin(turn))
  const y = (rr - INNER) / (OUTER - INNER)
  const hit = step(0.004, y) * step(y, 0.996)
  const f = flat.sample(vec2(atan(at.z, at.x) / (2 * PI), y))
  const dens = f.x * 3
  const fresh = f.y * 4
  // The gas runs round at a good part of light's own speed. Coming at us it is bluer and brighter, going away dimmer.
  const speed = sqrt(0.5 / max(rr - 1, 0.6))
  const slope = -path.y * rr * rr
  const along = vec3(r.e2 * cos(turn) - r.e1 * sin(turn))
  const run = vec3(-at.z, 0, at.x)
  const toward = (-dot(along, run) * rr) / sqrt(rr * rr + slope * slope)
  const shift = (sqrt(max(1 - speed * speed, 0.02)) / (1 - speed * toward)) * sqrt(max(1 - 1 / rr, 0))
  const heat = pow(INNER / rr, 0.62) * (1.32 + 0.12 * live.busy) + fresh * 0.22
  const col = glow(heat * shift * (0.8 + 0.34 * f.z))
  const beam = pow(shift, 2.7)
  const lum = dens * beam * pow(INNER / rr, 0.9) * (2.5 + 1.2 * live.busy) * (1 + fresh * 0.9)
  return vec4(vec3(col * lum) * hit, clamp(dens * 1.25, 0, 0.94) * hit)
}

// --- The stars, by the direction light came from --------------------------------------------------------------------
const starsIn = (d: vec3, cells: number, seed: number, much: number): vec3 => {
  const c = vec3(d * cells)
  const i = floor(c)
  const f = vec3(fract(c) - 0.5)
  const id = i.x + i.y * 57 + 0.5
  const h1 = hash(id, i.z, seed)
  const h2 = hash(id, i.z, seed + 1)
  const h3 = hash(id, i.z, seed + 2)
  const off = vec3(f - vec3(h1 - 0.5, h2 - 0.5, h3 - 0.5) * 0.6)
  const far = length(off)
  const w = clamp(length(fwidth(d)) * cells * 0.8, 0.012, 0.16)
  const lit = step(1 - much, hash(id, i.z, seed + 3))
  const big = pow(hash(id, i.z, seed + 4), 5)
  const tint = mix(vec3(1, 0.78, 0.58), vec3(0.68, 0.82, 1), h2)
  const twinkle = 0.86 + 0.14 * sin(time * (0.6 + h1) + h3 * 40)
  return vec3(tint * lit * (0.3 + 2.6 * big) * twinkle * smoothstep(w * (1.1 + big), 0, far))
}
const skyAt = (d0: vec3): vec3 => {
  // The band of the galaxy crosses the window from the lower left to the upper right.
  const d = vec3(d0.x * 0.8 - d0.y * 0.6, d0.x * 0.6 + d0.y * 0.8, d0.z)
  const lon = atan(d.x, d.z) / (2 * PI)
  const c = clouds.sample(vec2(lon * 3, d.y * 0.62), 1)
  const e = clouds.sample(vec2(lon * 7 + 0.3, d.y * 1.6 + 0.2), 1)
  const band = exp(-sq((d.y + 0.04 + (c.g - 0.5) * 0.3) * 4.4))
  const dust = smoothstep(0.42, 0.7, c.r * 0.6 + e.b * 0.4)
  const milk = vec3(mix(vec3(0.028, 0.04, 0.085), vec3(0.15, 0.1, 0.1), smoothstep(0.38, 0.72, e.r)) * band * (1 - 0.85 * dust))
  const deep = vec3(0.004, 0.005, 0.0125) + vec3(0.008, 0.004, 0.02) * c.b * c.b
  return vec3(deep + milk + starsIn(d, 21, 7, 0.3) + vec3(starsIn(d, 47, 17, 0.42) * 0.6) * (0.55 + band) + vec3(starsIn(d, 96, 27, 0.5) * 0.4) * band)
}

const light = buffer({ float: 16, filter: 'mipmap' }, p => {
  const r = rayOf(p.uv)
  const m = meets(r)
  // In front of the hole first, then the light that went round behind.
  let rgb = vec3(0)
  let seen = 1
  for (const k of [0, 1, 2]) {
    const d = diskAt(r, m + k * PI)
    rgb = vec3(rgb + d.rgb * seen * (k > 1 ? 0.7 : 1))
    seen = seen * (1 - d.a)
  }
  const x = placeOf(r.a) * 1024 - 0.5
  const out = mix(exits.at(vec2(floor(x), 0)).x, exits.at(vec2(floor(x) + 1, 0)).x, fract(x))
  const away = vec3(r.e1 * cos(out) + r.e2 * sin(out))
  const free = smoothstep(EDGE * 1.0015, EDGE * 1.02, r.a)
  rgb = vec3(rgb + skyAt(away) * free * seen)
  return vec4(min(rgb, vec3(9)), 1)
})

const sky = picture(p => {
  const s = eye.at(vec2(0, 0))
  const base = light.sample(p.uv).rgb
  // Light spills in a lens: a little close by, less far off.
  let spill = vec3(0)
  for (const l of [2.5, 4, 5.5]) {
    spill = vec3(spill + light.sample(p.uv, l).rgb * (0.24 - 0.028 * l))
  }
  let c = vec3(base * 0.9 + spill * 0.62)
  // The jets, up and down the hole's axis.
  const scale = min(size.y, size.x * 0.72)
  const q0 = vec2(((p.uv - HOLE) * size) / scale)
  const q = vec2(q0.x * cos(ROLL) - q0.y * sin(ROLL), q0.x * sin(ROLL) + q0.y * cos(ROLL))
  const far = abs(q.y)
  const reach = 1.1 - s.w * 0.25
  const wide = 0.007 + far * 0.055
  const knots = clouds.sample(vec2(q.x * 1.2 + 0.4, far * 1.1 - time * 0.42)).r
  const core = exp(-sq(q.x / wide))
  const jet = core * smoothstep(0.075, 0.17, far) * exp(-far * 2.4) * smoothstep(reach, reach * 0.3, far) * (0.45 + 1.1 * knots)
  c = vec3(c + vec3(0.42, 0.62, 1.25) * jet * (s.w * 1.7 + 0.1))
  // While Claude waits on you the hole's edge breathes.
  const rim = length(q0) / 0.84
  c = vec3(c + vec3(1, 0.72, 0.4) * live.asks * 0.4 * (0.5 + 0.5 * sin(time * 2.4)) * exp(-sq((rim - EDGE * 1.03) * 46)))
  // Quieter behind the words.
  const words = smoothstep(0.72, 0.52, p.uv.x) * smoothstep(0.12, 0.3, p.uv.x)
  c = vec3(c * (1 - 0.3 * words))
  c = vec3(1 - exp(-c * 1.35))
  const fleck = (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255
  return vec4(vec3(pow(c, vec3(0.88)) + fleck), 1)
})

export default shader({ fps: 30, passes: [paths, exits, clouds, eye, gas, flat, light, sky] })
