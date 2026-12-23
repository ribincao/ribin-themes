// Living Atlas. A surveyor's map on heavy paper, of a country that has not settled yet.
//
// There is a real height under it. "base" keeps it and its slope, "raise" what your pointer has lifted, and every line, tint
// and shadow on the sheet is drawn from the two together, so the contours draw themselves again as the ground comes up, and an
// island rises where you hold the pointer over the sea. Press and it rains: each drop runs down the slope it is on, and where
// they meet there is a stream. Claude at work (`busy`) carries the red route on toward the next place under passing clouds,
// each finished turn (`turns`) gets there and plants a flag, up to fifteen, and while Claude waits on you (`asks`) the ring
// round the next place breathes.
import {
  PI, abs, atan, buffer, clamp, composer, cos, dt, exp, first, floor, fract, fresh, fwidth, int, length, max, min, mix, mod, normalize,
  picture, pointers, pow, shader, shapes, sin, size, smoothstep, sqrt, step, table, time, unsigned, values, vec2, vec3, vec4,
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
// The same from four reads, blended here: the card blends in steps too coarse for a slope to be taken from it.
const fine = (q: vec2, seed: number): number => {
  const i = vec2(floor(q) + vec2(seed * 37, seed * 71))
  const f = fract(q)
  const t = vec2(f * f * f * (f * (f * 6 - 15) + 10))
  const at = (x: number, y: number): number => hash(mod(i.x + x, 256), mod(i.y + y, 256), 7)
  return mix(mix(at(0, 0), at(1, 0), t.x), mix(at(0, 1), at(1, 1), t.x), t.y)
}
const corner = (v: number): vec2 => vec2((v % 2) * 2 - 1, floor(v / 2) * 2 - 1)

// Laid out in window heights, y up. x runs from the left side, or below 0 from the right one; a narrow window folds both in.
const wide = (): number => size.x / size.y
const isNarrow = (): boolean => size.x < size.y
const fromSide = (x: number): number => {
  const k = isNarrow() ? 0.52 : 1
  return x < 0 ? wide() + x * k : x * k
}
const uvOf = (q: vec2): vec2 => vec2(q / vec2(wide(), 1))
const ROSE = [-0.135, 0.135, 0.07] as const

// --- The country, once -------------------------------------------------------------------------------------------------------------
/** Its height without the rivers: 0 is the sea, 1 the highest snow. */
const relief = buffer({ scale: 1, float: 16, once: true }, p => {
  const q = vec2(p.point / size.y)
  const w = wide()
  const side = min(q.x, w - q.x)
  const bend = vec2(fine(vec2(q * 5), 11) - 0.5, fine(vec2(q * 5), 12) - 0.5)
  const o = vec2(q + bend * 0.09)
  const swell = fine(vec2(o * 3.1), 13) * 0.62 + fine(vec2(o * 7.3), 14) * 0.38
  // Ranges stand at both sides, a plain lies between them.
  const range = smoothstep(isNarrow() ? 0.32 : 0.56, 0.13, side + 0.34 * (fine(vec2(q * 2.6), 25) - 0.5) + 0.16 * (swell - 0.5))
  const sharp = (k: number, seed: number): number => 1 - abs(2 * fine(vec2(o * k), seed) - 1)
  const crest = sharp(4.2, 15) * 0.56 + sharp(8.7, 16) * 0.27 + sharp(18, 17) * 0.12 + sharp(37, 18) * 0.05
  let h = 0.125 + 0.13 * (swell - 0.5) + range * (0.1 + 0.95 * pow(crest, 2.2)) * (0.62 + 0.38 * smoothstep(0.15, 0.6, q.y))
  // The sea comes in at the two lower corners.
  const ragged = 0.075 * (fine(vec2(q * 8), 19) - 0.5) + 0.035 * (fine(vec2(q * 21), 20) - 0.5)
  const west = length(vec2(q.x / (isNarrow() ? 0.7 : 1), q.y * 1.15)) + ragged
  const east = length(vec2((w - q.x) / (isNarrow() ? 0.7 : 1.05), q.y * 1.1)) + ragged
  const shore = min(west - 0.235, east - 0.285)
  h = mix(-0.42, h, smoothstep(-0.2, 0.12, shore))
  h = mix(h, min(h, shore * 1.6), smoothstep(0.06, 0, shore))
  // A river down each side, and a lake on the eastern one.
  const fall = max((q.y - 0.17) * 0.62, 0.012)
  const xl = 0.215 + 0.045 * sin(q.y * 15 + 0.6) + 0.013 * sin(q.y * 39)
  const xr = 0.235 + 0.035 * sin(q.y * 17 + 2) + 0.012 * sin(q.y * 43)
  const k = isNarrow() ? 0.52 : 1
  const dl = abs(q.x - xl * k) + smoothstep(0.63, 0.7, q.y)
  const dr = abs(w - q.x - xr * k) + smoothstep(0.7, 0.77, q.y)
  const river = min(dl, dr)
  h = h > 0 ? mix(h, min(h, fall), exp(-sq(river / 0.026))) : h
  const lake = length(vec2(w - q.x - 0.245 * k, (q.y - 0.4) * 1.5)) + ragged * 0.4 - 0.04
  h = mix(h, min(h, lake * 2.2), smoothstep(0.045, 0, lake))
  return vec4(h, river, 0, 1)
})
// Height, its slope both ways, how far the river is.
const base = buffer({ scale: 1, float: 16, once: true }, p => {
  const e = vec2(1 / size.x, 1 / size.y)
  const at = relief.sample(p.uv)
  const gx = relief.sample(vec2(p.uv + vec2(e.x, 0))).x - relief.sample(vec2(p.uv - vec2(e.x, 0))).x
  const gy = relief.sample(vec2(p.uv + vec2(0, e.y))).x - relief.sample(vec2(p.uv - vec2(0, e.y))).x
  return vec4(at.x, gx * size.y * 0.5, gy * size.y * 0.5, at.y)
})
// The sheet: fibres, stains, and the folds it was carried in.
const paper = buffer({ scale: 1, once: true }, p => {
  const q = vec2(p.point / size.y)
  const fibre = noise(vec2(q * vec2(330, 110)), 21) * 0.5 + noise(vec2(q * vec2(120, 310)), 22) * 0.5
  const stain = noise(vec2(q * 3.1), 23) * 0.6 + noise(vec2(q * 9), 24) * 0.4
  const fold = (x: number): number => 0.6 * exp(-sq(x / 0.0014)) + 0.34 * exp(-abs(x) / 0.02) * (x > 0 ? 1 : -0.8)
  const across = fold((fract(p.uv.x * 4 + 0.5) - 0.5) * wide() * 0.25)
  const down = fold((fract(p.uv.y * 2 + 0.5) - 0.5) * 0.5)
  return vec4(fibre, stain, 0.5 + 0.5 * clamp(across + down, -1, 1), 1)
})

// --- What drives it ----------------------------------------------------------------------------------------------------------------
// Texel 0: the pointer's place, eased, whether it is there, and asks. Texel 1: how far the route has got, busy, the clouds' drift.
const drive: Buffer = buffer({ size: [2, 1], float: 32, filter: 'nearest' }, p => {
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  let to = vec2(a.xy)
  let on = 0
  for (const k of pointers) {
    if (k.gone === 0) {
      to = vec2(k.at / size.y)
      on = 1
    }
  }
  if (p.cell.x < 0.5) {
    if (first || fresh) {
      return vec4(wide() * 0.8, 0.6, 0, live.asks)
    }
    return vec4(a.z < 0.02 ? to : mix(a.xy, to, 1 - exp(-dt * 6)), mix(a.z, on, 1 - exp(-dt * 2.5)), mix(a.w, live.asks, 1 - exp(-dt * 1.6)))
  }
  if (first) {
    return vec4(live.turns, live.busy, 20, 0)
  }
  // At work it creeps toward the next place and never quite arrives: the finished turn does that.
  let far = b.x
  if (far < live.turns) {
    far = min(far + dt * 0.9, live.turns)
  } else if (far > live.turns + 1) {
    far = max(far - dt * 7, live.turns)
  } else if (live.asks < 0.5) {
    far = live.busy > 0.5 ? min(far + dt * 0.06 * (live.turns + 0.93 - far + 0.12), live.turns + 0.93) : max(far - dt * 0.35, live.turns)
  }
  return vec4(far, mix(b.y, live.busy, 1 - exp(-dt * 1.1)), mod(b.z + dt * (0.012 + 0.05 * b.y), 256), 0)
})

// The ground your pointer lifts: how high, and its slope. It comes up slowly and goes down slower.
const raise: Buffer = buffer({ scale: 0.25, float: 16 }, p => {
  const q = vec2(p.point / size.y)
  const a = drive.at(vec2(0, 0))
  const was = raise.at(p.cell)
  const o = vec2(q - a.xy)
  const rough = 0.75 + 0.5 * noise(vec2(q * 17), 31)
  // Out at sea it has farther to come.
  const deep = max(-base.sample(uvOf(vec2(a.xy))).x, 0)
  const to = a.z * ((0.34 + 0.75 * deep) * exp(-sq(length(o) / 0.062) * rough) + 0.06 * exp(-sq(length(o) / 0.14)))
  const h = was.x + (to - was.x) * (1 - exp(-dt * (to > was.x ? 1.25 : 0.42)))
  const e = size.y * 0.25
  const gx = (raise.at(vec2(p.cell + vec2(1, 0))).x - raise.at(vec2(p.cell - vec2(1, 0))).x) * e * 0.5
  const gy = (raise.at(vec2(p.cell + vec2(0, 1))).x - raise.at(vec2(p.cell - vec2(0, 1))).x) * e * 0.5
  return first || fresh ? vec4(0) : vec4(h, gx, gy, 1)
})

// --- Rain --------------------------------------------------------------------------------------------------------------------------
const DROPS = 96
// Row 0: where each drop is and was. Row 1: how long it has run, which way it goes, and 1 while it runs.
const drops: Buffer = buffer({ size: [DROPS, 2], float: 32, filter: 'nearest' }, p => {
  const i = p.cell.x
  const a = drops.at(vec2(i, 0))
  const b = drops.at(vec2(i, 1))
  if (first || fresh) {
    return vec4(0)
  }
  const uv = uvOf(vec2(a.xy))
  const g = base.sample(uv)
  const r = raise.sample(uv)
  const slope = vec2(g.yz + r.yz)
  const steep = length(slope)
  let at = vec2(a.xy)
  let old = vec2(a.xy)
  let way = vec2(b.yz)
  let age = b.x + dt
  let on = b.w
  if (on > 0.5) {
    way = normalize(vec2(way + (vec2(slope / max(steep, 0.02)) * -1 - way) * (1 - exp(-dt * 9))))
    at = vec2(at + way * dt * (0.035 + 0.085 * min(steep * 0.3, 1)))
    if (g.x + r.x < -0.015 || age > 8 || at.y < 0 || (age > 0.6 && steep < 0.15)) {
      on = 0
    }
  } else {
    // While Claude works a little rain falls in the hills by itself.
    const side = hash(i, floor(time * 5), 41)
    const x = 0.06 + 0.33 * hash(i, floor(time * 5), 42)
    if (hash(i, floor(time * 30), 43) < dt * 0.16 * drive.at(vec2(1, 0)).y) {
      at = vec2(fromSide(side < 0.5 ? x : -x), 0.3 + 0.62 * hash(i, floor(time * 5), 44))
      old = vec2(at)
      way = vec2(0, -1)
      age = 0
      on = 1
    }
  }
  for (const k of pointers) {
    if (k.down > 0.5 && k.age === 0 && (i + floor(time * 1.3)) % 3 < 0.5) {
      const t = hash(i, 1, 45) * 2 * PI
      at = vec2(k.at / size.y + vec2(cos(t), sin(t)) * 0.085 * sqrt(hash(i, 2, 45)))
      old = vec2(at)
      way = vec2(cos(t), sin(t))
      age = hash(i, 3, 45) * -0.35
      on = 1
    }
  }
  return p.cell.y < 0.5 ? vec4(at, old) : vec4(age, way, on)
})
const wet: Buffer = buffer({ scale: 0.6, float: 16 }, p => (first || fresh ? vec4(0) : vec4(wet.at(p.cell).x * exp(-dt / 3.6), 0, 0, 1)))
const runs = shapes({ count: 4, instances: DROPS, draw: 'strip', cover: 0.02, into: wet, blend: 'add' }, (v, i) => {
  const a = drops.at(vec2(i, 0))
  const b = drops.at(vec2(i, 1))
  const c = corner(v)
  const go = vec2(a.xy - a.zw)
  const long = length(go)
  const w = 0.002
  const spot = vec2((a.xy + a.zw) / 2 + b.yz * c.x * (long / 2 + 0.0008) + vec2(-b.z, b.y) * c.y * w)
  return { at: vec2(uvOf(spot) * 2 - 1), a: vec4(c, 0, 0), hide: b.w < 0.5 || b.x < 0 || long < 0.00001 }
}, s => vec4(0.34 * sq(max(1 - sq(s.a.y), 0)), 0, 0, 0))

// --- The sheet ---------------------------------------------------------------------------------------------------------------------
/** The tint of the land at a height, in the old way: green, buff, ochre, umber, snow. */
const tint = (h: number): vec3 => {
  let c = mix(vec3(0.8, 0.86, 0.7), vec3(0.93, 0.91, 0.77), smoothstep(0.02, 0.17, h))
  c = mix(c, vec3(0.94, 0.835, 0.63), smoothstep(0.17, 0.36, h))
  c = mix(c, vec3(0.85, 0.665, 0.475), smoothstep(0.36, 0.6, h))
  c = mix(c, vec3(0.79, 0.64, 0.55), smoothstep(0.58, 0.76, h))
  return mix(c, vec3(0.98, 0.97, 0.95), smoothstep(0.76, 0.9, h))
}
/** A line where x is a whole number of steps, `w` pixels wide; it thins out where there is no room between lines. */
const rule = (x: number, w: number): number => {
  const d = max(fwidth(x), 0.00001)
  const off = abs(fract(x - 0.5) - 0.5) / d
  return smoothstep(w * 0.5 + 0.55, w * 0.5 - 0.45, off) * smoothstep(0.55, 0.2, d)
}
const STEP = 0.042
const show = picture(p => {
  const q = vec2(p.point / size.y)
  const a = drive.at(vec2(0, 0))
  const b = drive.at(vec2(1, 0))
  const g = base.sample(p.uv)
  const r = raise.sample(p.uv)
  const s = paper.sample(p.uv)
  const h = g.x + r.x
  const one = 1 / p.px
  const calm = smoothstep(composer.x - 0.1, composer.x + 0.05, p.uv.x) * smoothstep(composer.z + 0.1, composer.z - 0.05, p.uv.x)
  // Low sun from the upper left, as maps have it.
  const n = normalize(vec3(vec2(g.yz + r.yz) * -0.2, 1))
  const sun = n.x * -0.57 + n.y * 0.55 + n.z * 0.61
  const shade = clamp((sun - 0.61) * 0.95, -0.46, 0.36)
  const isLand = smoothstep(-0.004, 0.004, h)

  // The sea: washes of blue, and lines that follow the coast, fainter as they leave it.
  const deep = clamp(-h / 0.42, 0, 1)
  let c = mix(vec3(0.735, 0.865, 0.875), vec3(0.5, 0.7, 0.765), sqrt(deep))
  const ripple = rule(sqrt(deep) * 9 - time * 0.035, one * 0.7) * smoothstep(0.62, 0.08, sqrt(deep))
  c = mix(c, vec3(0.23, 0.46, 0.55), ripple * 0.5)
  const rose = vec2(q - vec2(fromSide(ROSE[0]), ROSE[1]))
  const rr = length(rose) / ROSE[2]
  const ra = atan(rose.x, rose.y)
  const ray = abs(fract((ra / (2 * PI)) * 16 + 0.5) - 0.5) * ((2 * PI) / 16) * length(rose) * size.y
  c = mix(c, vec3(0.3, 0.45, 0.5), smoothstep(0.9, 0.2, ray) * 0.22 * step(1, rr) * step(q.x, wide()))

  // The land.
  let land = vec3(tint(h))
  land = shade > 0 ? mix(land, vec3(1, 0.985, 0.93), shade * 1.05) : vec3(land * mix(vec3(1), vec3(0.52, 0.47, 0.57), -shade * 1.5))
  const level = h / STEP
  const thin = rule(level, one * 0.75)
  const thick = rule(level / 5, one * 1.5)
  const ink = mix(vec3(0.56, 0.35, 0.2), vec3(0.4, 0.55, 0.64), smoothstep(0.78, 0.86, h))
  land = mix(land, ink, max(thin * 0.46, thick * 0.78) * (1 - 0.6 * calm))
  // Rivers, wider as they go down, and what the rain leaves.
  const run = 0.0015 * smoothstep(0.7, 0.55, q.y) + 0.0026 * smoothstep(0.6, 0.15, q.y) - 0.0002
  const e = p.px / size.y
  const river = smoothstep(run + e, run - e * 0.3, g.w + 0.0016 * (noise(vec2(q * 60), 51) - 0.5))
  const stream = smoothstep(0.1, 0.75, wet.sample(p.uv).x)
  land = mix(land, vec3(0.2, 0.47, 0.63), max(river * 0.92, stream * 0.85))
  c = mix(c, land, isLand)
  const coast = smoothstep(one * 1.3 + 0.5, one * 1.3 - 0.6, abs(h) / max(fwidth(h), 0.00001))
  c = mix(c, vec3(0.16, 0.33, 0.4), coast * 0.85)

  // The net of the survey, and the frame.
  const net = min(abs(fract((q.x - wide() / 2) / 0.2 + 0.5) - 0.5), abs(fract(q.y / 0.2) - 0.5)) * 0.2
  c = mix(c, vec3(0.32, 0.42, 0.46), smoothstep(e * 0.9, 0, net) * 0.24)
  const inset = min(min(q.x, wide() - q.x), min(q.y, 1 - q.y))
  const along = min(q.x, wide() - q.x) < min(q.y, 1 - q.y) ? q.y : q.x - wide() / 2
  const cream = vec3(0.955, 0.93, 0.86)
  if (inset < 0.0185) {
    c = cream
    const isDark = step(0.5, fract(along / 0.1))
    c = mix(c, vec3(0.2, 0.19, 0.2), step(0.0105, inset) * step(inset, 0.0155) * isDark)
    c = mix(c, vec3(0.2, 0.19, 0.2), max(max(smoothstep(e, 0, abs(inset - 0.0105)), smoothstep(e, 0, abs(inset - 0.0155))), smoothstep(e * 1.6, e * 0.4, abs(inset - 0.0178))))
  }

  // The compass rose: long points for the four winds, short ones between.
  if (rr < 1.35) {
    const px = p.px / size.y / ROSE[2]
    const eighth = PI / 4
    const k = floor(ra / eighth + 0.5)
    const t = ra - k * eighth
    const isLong = mod(k, 2) < 0.5
    const reach = isLong ? 1 : 0.68
    const along2 = rr * cos(t)
    const off = abs(rr * sin(t)) - (isLong ? 0.17 : 0.13) * (1 - along2 / reach) * step(0, along2)
    const isIn = smoothstep(px, -px, off * 0.95) * step(along2, reach)
    c = mix(c, vec3(cream), smoothstep(0.78 + px, 0.78 - px, rr) * 0.45)
    c = mix(c, vec3(0.2, 0.24, 0.29), max(smoothstep(px * 1.4, px * 0.3, abs(rr - 0.78)), smoothstep(px * 1.2, px * 0.2, abs(rr - 0.72))) * 0.85)
    c = mix(c, t > 0 ? vec3(0.95, 0.915, 0.83) : isLong ? vec3(0.69, 0.23, 0.17) : vec3(0.2, 0.31, 0.4), isIn)
    c = mix(c, vec3(0.2, 0.2, 0.24), smoothstep(px * 1.3, px * 0.3, abs(off)) * step(along2, reach) * step(0.05, rr) * 0.8)
    // North is marked with an arrowhead.
    const o = vec2(rose / ROSE[2])
    const head = max(abs(o.x) - (1.29 - o.y) * 0.45, 1.09 - o.y + abs(o.x) * -0.4)
    c = mix(c, vec3(0.69, 0.23, 0.17), smoothstep(px, -px, head))
  }

  // Clouds go over, more of them while Claude works.
  const fog = noise(vec2(q.x * 2.3 - b.z * 2, q.y * 3.1 + b.z), 53) * 0.62 + noise(vec2(q.x * 5.1 - b.z * 4, q.y * 6.3 + b.z * 2), 54) * 0.38
  c = vec3(c * mix(vec3(1), vec3(0.72, 0.75, 0.84), smoothstep(0.54, 0.76, fog) * (0.14 + 0.34 * b.y)))

  // The words' column goes back to plain paper.
  c = mix(c, vec3(0.955, 0.935, 0.875), calm * 0.42)
  // Rain where it was pressed: one ring that opens.
  for (const k of pointers) {
    if (k.down > 0.5) {
      const d = length(vec2(q - k.at / size.y))
      const open = 0.09 * smoothstep(0, 0.6, k.age)
      c = mix(c, vec3(0.2, 0.45, 0.6), smoothstep(0.0022, 0.0008, abs(d - open)) * 0.55 * smoothstep(0.75, 0.25, k.age))
    }
  }
  const crease = s.z * 2 - 1
  c = vec3(c * (0.93 + 0.075 * s.x + 0.035 * s.y) * (1 + 0.04 * crease) * mix(vec3(1), vec3(1, 0.975, 0.92), 0.6 * s.y))
  c = vec3(c * (1 - vec3(0.1, 0.13, 0.17) * smoothstep(0.4, 0.8, length(vec2(p.uv - 0.5)))))
  return vec4(clamp(vec3(c + (hash(p.pixel.x, p.pixel.y, 3) - 0.5) / 255), vec3(0), vec3(1)), 1)
})

// --- The route ---------------------------------------------------------------------------------------------------------------------
// Where it starts, and the fifteen places it goes.
const PLACES = table([
  [0.335, 0.085], [0.27, 0.205], [0.36, 0.315], [0.245, 0.405], [0.11, 0.475], [0.255, 0.565], [0.37, 0.665], [0.2, 0.76], [0.36, 0.89],
  [-0.38, 0.9], [-0.17, 0.835], [-0.3, 0.715], [-0.12, 0.6], [-0.345, 0.5], [-0.14, 0.375], [-0.36, 0.25],
])
const STOPS = 16
const place = (i: number): vec2 => {
  const p = PLACES.at(clamp(i, 0, STOPS - 1))
  return vec2(fromSide(p.x), p.y)
}
/** The way between them, bent so that it passes through each without a corner. */
const wayAt = (u: number): vec2 => {
  const i = min(floor(u), STOPS - 2)
  const t = u - i
  const a = place(i - 1)
  const b = place(i)
  const c = place(i + 1)
  const d = place(i + 2)
  return vec2(b + (vec2(c - a) * 0.5 + (vec2(a * 2 - b * 5 + c * 4 - d) * 0.5 + vec2(b * 3 - a - c * 3 + d) * 0.5 * t) * t) * t)
}
const DASHES = 13
const route = shapes({ count: 4, instances: DASHES * (STOPS - 1), draw: 'strip', cover: 0.02 }, (v, k) => {
  const u = (k + 0.5) / DASHES
  const from = wayAt(u - 0.02)
  const to = wayAt(u + 0.02)
  const mid = vec2((from + to) / 2)
  const way = normalize(vec2(to - from))
  const c = corner(v)
  const long = min(length(vec2(to - from)) * 0.5, 0.013)
  const far = drive.at(vec2(1, 0)).x
  // No dash lies over a place.
  const near = min(length(vec2(mid - place(floor(u)))), length(vec2(mid - place(floor(u) + 1))))
  const spot = vec2(mid + way * c.x * (long + 0.003) + vec2(-way.y, way.x) * c.y * 0.0042)
  const calm = smoothstep(0.42, 0.5, spot.x) * smoothstep(wide() - 0.42, wide() - 0.5, spot.x)
  const on = smoothstep(u, u + 0.05, far) * (near < 0.0155 ? 0 : 1) * (1 - 0.6 * calm)
  return { at: vec2(uvOf(spot) * 2 - 1), a: vec4(c.x * (long + 0.003), c.y * 0.0042, long, on), hide: on < 0.01 }
}, s => {
  const e = (s.px / size.y) * 0.8
  const d = length(vec2(max(abs(s.a.x) - s.a.z + 0.0014, 0), s.a.y)) - 0.0019
  const a = smoothstep(e, -e, d) * s.a.w * 0.92
  return vec4(vec3(vec3(0.74, 0.17, 0.13) * a), a)
})
// At each place a ring; once it is reached, a flag. Shadows first, then what throws them.
const flags = shapes({ count: 4, instances: STOPS * 2, draw: 'strip', cover: 0.03 }, (v, k) => {
  const isShade = k < STOPS ? 1 : 0
  const i = k % STOPS
  const at = place(i)
  const far = drive.at(vec2(1, 0)).x
  const up = i === 0 ? 0 : smoothstep(i - 0.22, i, min(far, live.turns + 0.02))
  const isNext = i === floor(live.turns + 1.02) ? 1 : 0
  const c = corner(v)
  const half = vec2(0.034, 0.036)
  const spot = vec2(at + c * half + vec2(0.008, 0.019))
  return { at: vec2(uvOf(spot) * 2 - 1), a: vec4(c * half + vec2(0.008, 0.019), up, isShade), b: vec4(isNext, i, 0, 0) }
}, s => {
  const e = (s.px / size.y) * 0.8
  const q = vec2(s.a.xy)
  const up = s.a.z
  const drop = (1 - up) * 0.02
  const asks = drive.at(vec2(0, 0)).w
  // Seen from above and a little before it: the shadow lies away from the sun, the flag stands.
  const o = s.a.w > 0.5 ? vec2(q.x + q.y * -0.9, q.y * 1.5) : vec2(q.x, q.y - drop)
  const blur = s.a.w > 0.5 ? 0.0022 : e
  const pole = max(abs(o.x) - 0.00115, max(-o.y, o.y - 0.043))
  const f = o.x / 0.026
  const wave = 0.0022 * sin(f * 5 - time * 3.2 + s.b.y) * f
  const cloth = max(max(-o.x, o.x - 0.026), abs(o.y - 0.0345 - wave) - 0.0082 * (1 - f * 0.92))
  const flag = max(smoothstep(blur, -blur, pole), smoothstep(blur, -blur, cloth)) * smoothstep(0, 0.5, up)
  if (s.a.w > 0.5) {
    return vec4(vec3(vec3(0.2, 0.14, 0.18) * flag * 0.34), flag * 0.34)
  }
  // The ring, and round the next one a second that breathes while Claude waits.
  const r = length(q)
  const breath = asks * (0.5 + 0.5 * sin(time * 1.9))
  const ring = smoothstep(e, -e, abs(r - 0.0062) - 0.00115)
  const fill = smoothstep(e, -e, r - 0.0062)
  const halo = smoothstep(e, -e, abs(r - 0.0125 - 0.004 * breath) - 0.0011) * s.b.x * (0.28 + 0.72 * asks)
  const aura = exp(-sq(r / 0.013)) * s.b.x * breath * 0.45
  const mark = max(ring, fill)
  let c = mix(mix(vec3(0.97, 0.94, 0.87), vec3(0.74, 0.17, 0.13), step(0.5, up)), vec3(0.3, 0.13, 0.11), ring)
  let a = mark
  const red = max(halo, aura) * (1 - mark)
  c = mix(c, vec3(0.78, 0.18, 0.13), red / max(a + red, 0.001))
  a = max(a, red)
  const isCloth = smoothstep(e, -e, cloth)
  const lit = 0.86 + 0.2 * cos(f * 5 - time * 3.2 + s.b.y) * f
  c = mix(c, mix(vec3(0.25, 0.17, 0.13), vec3(vec3(0.83, 0.19, 0.14) * lit), isCloth), flag)
  a = max(a, flag)
  return vec4(vec3(c * a), a)
})

export default shader({ fps: 30, passes: [dice, relief, base, paper, drive, raise, drops, wet, runs, show, route, flags] })
