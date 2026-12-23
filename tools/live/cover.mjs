#!/usr/bin/env node
// Measures how much each `shapes` draw really covers, against the `cover` its scene declares.
// The desktop app leaves out a draw that covers more than it said, and nothing tells you: `validate` passes, and player.js
// draws it all the same. So run this after changing a scene, and keep every draw under its number.
//
//   node tools/live/cover.mjs [id ...]        (needs Google Chrome; see build.mjs)
//
// `all` counts every shape whole, `seen` only what falls inside the window, both in windows of 1512 x 945 points, which is
// the unit of `cover`. The larger sizes show what a larger window asks for.
import { SCENES, openPlayer } from './stage.mjs'

const want = process.argv.slice(2)
const SIZES = [[1512, 945], [1728, 1080], [2056, 1290]]

// Runs in the page: each draw's corners, as its own vertex program puts them, read back.
const measure = async ([w, h]) => {
  const old = window.P, gl = old.gl, most = {}
  await old.resize(w, h, 1)
  const progs = old.passes.filter(p => p.kind === 'shapes').map(p => {
    const prog = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, p.vs], [gl.FRAGMENT_SHADER, p.fs]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(prog, x) }
    gl.transformFeedbackVaryings(prog, ['gl_Position'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(prog)
    const u = {}
    for (let i = 0, n = gl.getProgramParameter(prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(prog, i); u[a.name.replace('[0]', '')] = gl.getUniformLocation(prog, a.name) }
    return { p, prog, u, buf: gl.createBuffer(), tf: gl.createTransformFeedback() }
  })
  const clip = poly => { // to the window, one side at a time
    for (const [axis, sign] of [[0, 1], [0, -1], [1, 1], [1, -1]]) {
      const out = []
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], da = 1 - sign * a[axis], db = 1 - sign * b[axis]
        if (da >= 0) out.push(a)
        if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]) }
      }
      poly = out
    }
    return poly
  }
  const area = q => Math.abs(q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1] }, 0)) / 2
  const size = (w * h) / (1512 * 945)
  const look = () => {
    for (const { p, prog, u, buf, tf } of progs) {
      const o = p.options, n = o.count, many = o.instances ?? 1, kind = o.draw ?? 'triangles'
      // Read back as bare points, whatever they make: a strip can't be, and is put together here.
      const verts = n
      gl.useProgram(prog)
      const f = (k, v) => u[k] && gl.uniform1f(u[k], v)
      const target = p.into != null ? old.b[p.into] : null
      f('uTime', old.time); f('uDt', 1 / 30); f('uFrame', old.frame); f('uFresh', 0); f('uTurn', 0); f('uStill', 0); f('uPx', w / (target?.w ?? w))
      if (u.uSize) gl.uniform2f(u.uSize, w, h); if (u.uRes) gl.uniform2f(u.uRes, target?.w ?? w, target?.h ?? h); if (u.uComposer) gl.uniform4f(u.uComposer, ...old.composer)
      for (const k in old.shown) f(`uV_${k}`, old.shown[k])
      p.reads.forEach((id, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, id === 'S' ? old.sceneTex : old.b[id].t[0].tex); gl.uniform1i(u[id === 'S' ? 'uScene' : `uB${id}`] ?? null, i) })
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, tf); gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, buf)
      gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, verts * many * 16, gl.STREAM_READ)
      gl.enable(gl.RASTERIZER_DISCARD); gl.beginTransformFeedback(gl.POINTS)
      gl.drawArraysInstanced(gl.POINTS, 0, n, many)
      gl.endTransformFeedback(); gl.disable(gl.RASTERIZER_DISCARD)
      const v = new Float32Array(verts * many * 4); gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, v); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
      let all = 0, seen = 0
      const at = i => [v[i * 4] / v[i * 4 + 3], v[i * 4 + 1] / v[i * 4 + 3]], gone = i => Math.abs(v[i * 4 + 2]) > v[i * 4 + 3]
      const step = kind === 'lines' ? 2 : kind === 'triangles' ? 3 : 1
      for (let i = 0; i < verts * many; i += step) {
        if (kind === 'strip' && i % n > n - 3) continue
        if (gone(i) || kind !== 'points' && gone(i + 1) || (kind === 'strip' || kind === 'triangles') && gone(i + 2)) continue
        if (kind === 'lines') { // one texel wide
          const tw = target?.w ?? w, th = target?.h ?? h, a = at(i), b = at(i + 1), l = Math.max(Math.abs(a[0] - b[0]) * tw, Math.abs(a[1] - b[1]) * th) / 2 / (tw * th)
          let from = 0, to = 1
          for (const x of [0, 1]) { const d = b[x] - a[x]; if (Math.abs(d) > 1e-9) { const p = (-1 - a[x]) / d, q = (1 - a[x]) / d; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)) } else if (Math.abs(a[x]) > 1) to = -1 }
          all += l; seen += l * Math.max(to - from, 0)
        } else if (kind !== 'points') { const q = [at(i), at(i + 1), at(i + 2)]; all += area(q) / 4; seen += area(clip(q)) / 4 }
      }
      const m = most[p.name] ??= { all: 0, seen: 0, says: o.cover }
      m.all = Math.max(m.all, all * size); m.seen = Math.max(m.seen, seen * size)
    }
  }
  // Rest, then work under a pointer that wanders and presses, then wait: the most each draw ever covers.
  for (let f = 0; f < 330; f++) {
    const t = f / 30
    Object.assign(old.values, { busy: t > 2 && t < 8 ? 1 : 0, asks: t > 8 ? 1 : 0, turns: Math.min(15, Math.floor(t * 2.2)) })
    if (t > 1) old.move(0.5 + 0.46 * Math.sin(t * 1.3), 0.5 + 0.42 * Math.sin(t * 0.9 + 1))
    if (f % 25 === 24) { old.lift(); old.press(0.5 + 0.46 * Math.sin(t * 1.3), 0.5 + 0.42 * Math.sin(t * 0.9 + 1)) }
    old.step(1 / 30); if (f % 6 === 0) look()
  }
  return most
}

const stage = await openPlayer(), rows = []
const list = SCENES.filter(s => !want.length || want.includes(s.id))
for (let i = 0; i < list.length; i += 4) await Promise.all(list.slice(i, i + 4).flatMap(s => SIZES.map(async ([w, h]) => {
  const page = await stage.scene(s, 1512, 945), most = await page.evaluate(measure, [w, h])
  for (const k in most) rows.push({ id: s.id, draw: k, w, ...most[k] })
  await page.close()
})))
await stage.close()
let over = 0
for (const s of list) for (const k of new Set(rows.filter(r => r.id === s.id).map(r => r.draw))) {
  const r = rows.filter(x => x.id === s.id && x.draw === k).sort((a, b) => a.w - b.w), says = r[0].says, isOver = r[1].all > says
  over += isOver
  console.log(`${isOver ? 'OVER' : '    '} ${s.id.padEnd(16)} ${k.padEnd(12)} says ${String(says).padEnd(5)} ${r.map(x => `${x.w}: all ${x.all.toFixed(3)} seen ${x.seen.toFixed(3)}`).join('   ')}`)
}
console.log(over ? `${over} draw(s) cover more than they say in a window 1728 points wide` : 'every draw is within its cover')
process.exitCode = over ? 1 : 0
