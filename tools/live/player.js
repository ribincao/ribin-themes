// Plays what compile.mjs writes, on a canvas, over the scene's still. Plain WebGL2, no dependencies.
// `step(dt)` draws one frame, so a recorder can drive it as well as a clock. Pointers follow the app's rules: the mouse
// is one pointer, each press is another, and a press that lifted stays for a second.
export class Player {
  constructor(canvas, program, still) {
    this.c = canvas; this.p = program; this.still = still
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    if (!gl) throw new Error('WebGL2 is not available')
    gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend'); this.lin = gl.getExtension('OES_texture_float_linear')
    this.values = Object.fromEntries(Object.entries(program.values).map(([k, [low]]) => [k, low])); this.shown = { ...this.values }
    this.composer = [0.27, 0.03, 0.77, 0.12]; this.pointers = []; this.time = 0; this.frame = 0; this.fresh = true; this.stillMotion = 0
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao)
    this.passes = program.passes.map(p => p.empty ? { ...p } : { ...p, prog: this.link(p), u: {} })
    for (const p of this.passes) if (p.prog) for (let i = 0, n = gl.getProgramParameter(p.prog, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p.prog, i); p.u[a.name.replace('[0]', '')] = gl.getUniformLocation(p.prog, a.name) }
    this.b = {}; this.sceneTex = gl.createTexture()
  }
  link(p) {
    const gl = this.gl, prog = gl.createProgram()
    for (const [t, s] of [[gl.VERTEX_SHADER, p.vs], [gl.FRAGMENT_SHADER, p.fs]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h)
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { const log = gl.getShaderInfoLog(h), ln = +(/0:(\d+)/.exec(log)?.[1] ?? 1); throw new Error(`${p.name ?? p.kind}: ${log}\n${s.split('\n').slice(ln - 3, ln + 2).join('\n')}`) }
      gl.attachShader(prog, h)
    }
    gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(`${p.name}: ${gl.getProgramInfoLog(prog)}`)
    return prog
  }
  /** Lays the target out for a window of w by h points, at `sharp` pixels a point. */
  async resize(w, h, sharp = 1) {
    const gl = this.gl; this.size = [w, h]; this.c.width = Math.round(w * sharp); this.c.height = Math.round(h * sharp); this.fresh = true
    for (const p of this.passes) if (p.kind === 'buffer') {
      const o = p.options, [bw, bh] = o.size ?? [Math.max(1, Math.round(w * (o.scale ?? sharp))), Math.max(1, Math.round(h * (o.scale ?? sharp)))]
      const old = this.b[p.id]; if (old && old.w === bw && old.h === bh) continue
      if (old) for (const t of old.t) { gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb) }
      const mk = () => {
        const tex = gl.createTexture(), fb = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, tex)
        const [i, t] = o.float === 32 ? [gl.RGBA32F, gl.FLOAT] : o.float === 16 ? [gl.RGBA16F, gl.HALF_FLOAT] : [gl.RGBA8, gl.UNSIGNED_BYTE]
        gl.texImage2D(gl.TEXTURE_2D, 0, i, bw, bh, 0, gl.RGBA, t, null)
        const near = o.filter === 'nearest' || (o.float === 32 && !this.lin), f = near ? gl.NEAREST : gl.LINEAR, wr = o.wrap === 'repeat' ? gl.REPEAT : gl.CLAMP_TO_EDGE
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.filter === 'mipmap' ? gl.LINEAR_MIPMAP_LINEAR : f)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr)
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0)
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (o.filter === 'mipmap') gl.generateMipmap(gl.TEXTURE_2D)
        return { tex, fb }
      }
      this.b[p.id] = { w: bw, h: bh, t: [mk(), mk()], mip: o.filter === 'mipmap' }
    }
    if (this.still) {
      const cv = new OffscreenCanvas(this.c.width, this.c.height), x = cv.getContext('2d'), k = Math.max(cv.width / this.still.width, cv.height / this.still.height)
      x.drawImage(this.still, (cv.width - this.still.width * k) / 2, (cv.height - this.still.height * k) / 2, this.still.width * k, this.still.height * k)
      gl.bindTexture(gl.TEXTURE_2D, this.sceneTex); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
      for (const q of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, q, gl.LINEAR)
      for (const q of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, q, gl.CLAMP_TO_EDGE)
    }
  }
  /** x and y from 0 to 1, y up. */
  move(x, y, over = 0) { let m = this.pointers.find(p => !p.down); if (!m || m.gone > 0) { m = { x, y, px: x, py: y, age: 0, down: 0, over, gone: 0, isNew: true }; this.pointers = [m, ...this.pointers.filter(p => p.down)] } m.x = x; m.y = y; m.over = over; const d = this.pointers.find(p => p.down && p.gone === 0); if (d) { d.x = x; d.y = y } }
  press(x, y, over = 0) { this.pointers = this.pointers.slice(-3); this.pointers.push({ x, y, px: x, py: y, age: 0, down: 1, over, gone: 0, isNew: true }) }
  lift() { for (const p of this.pointers) if (p.down && p.gone === 0) p.lifting = true }
  leave() { for (const p of this.pointers) if (!p.down) p.gone ||= 1e-3 }
  step(dt) {
    const gl = this.gl, ps = this.pointers.slice(0, 4)
    this.time += dt
    for (const k in this.values) { const d = this.values[k] - this.shown[k]; this.shown[k] += d * Math.min(1, dt * 5); if (Math.abs(d) < 1e-3) this.shown[k] = this.values[k] }
    const where = new Float32Array(20), info = new Float32Array(20)
    ps.forEach((p, i) => { where.set([p.x, p.y, p.px, p.py], i * 4); info.set([p.age, p.down, p.over, p.gone], i * 4) })
    const seen = new Set(this.passes.filter(p => p.kind === 'buffer').map(p => p.id))
    for (const p of this.passes) {
      if (p.empty || (p.options.once && !this.fresh)) continue
      const buf = p.kind === 'buffer' ? this.b[p.id] : p.into != null && seen.has(p.into) ? this.b[p.into] : null
      for (let turn = 0, n = p.options.repeat ?? 1; turn < n; turn++) {
        const target = !buf ? null : p.kind === 'buffer' ? buf.t[1] : buf.t[0], w = buf ? buf.w : this.c.width, h = buf ? buf.h : this.c.height
        gl.bindFramebuffer(gl.FRAMEBUFFER, target?.fb ?? null); gl.viewport(0, 0, w, h); gl.useProgram(p.prog)
        if ((p.kind === 'shapes' && p.options.clear) || p.kind === 'picture') { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT) }
        const u = p.u, f = (k, v) => u[k] && gl.uniform1f(u[k], v)
        f('uTime', this.time); f('uDt', dt); f('uFrame', this.frame); f('uFresh', +this.fresh); f('uTurn', turn); f('uStill', this.stillMotion); f('uPx', this.size[0] / w)
        if (u.uSize) gl.uniform2f(u.uSize, ...this.size); if (u.uRes) gl.uniform2f(u.uRes, w, h); if (u.uComposer) gl.uniform4f(u.uComposer, ...this.composer)
        if (u.uPtr) gl.uniform4fv(u.uPtr, where); if (u.uInfo) gl.uniform4fv(u.uInfo, info); if (u.uPtrN) gl.uniform1i(u.uPtrN, ps.length)
        for (const k in this.shown) f(`uV_${k}`, this.shown[k])
        p.reads.forEach((id, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, id === 'S' ? this.sceneTex : this.b[id].t[0].tex); gl.uniform1i(u[id === 'S' ? 'uScene' : `uB${id}`] ?? null, i) })
        if (p.kind === 'shapes') {
          gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, p.options.blend === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA)
          gl.drawArraysInstanced({ triangles: gl.TRIANGLES, strip: gl.TRIANGLE_STRIP, points: gl.POINTS, lines: gl.LINES }[p.options.draw ?? 'triangles'], 0, p.options.count, p.options.instances ?? 1); gl.disable(gl.BLEND)
        } else { gl.drawArrays(gl.TRIANGLES, 0, 3); if (buf) { buf.t.reverse(); if (buf.mip) { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, buf.t[0].tex); gl.generateMipmap(gl.TEXTURE_2D) } } }
      }
    }
    this.frame++; this.fresh = false
    for (const p of this.pointers) { p.px = p.x; p.py = p.y; p.age += dt; if (p.lifting) { p.gone = 1e-3; p.lifting = false } else if (p.gone > 0) p.gone += dt }
    this.pointers = this.pointers.filter(p => p.gone < 1)
  }
}
