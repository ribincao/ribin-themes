// Compiles a theme shader (a file written against 'claude-code/shader') to WebGL2, so a scene can be looked at in
// an ordinary browser. The desktop app has its own compiler: this one is for previews and the docs/live page, and
// covers the part of the language my scenes use. `claude plugin validate` stays the judge of what the app accepts.
//
// It runs the module as a partial evaluator: numbers, lists, records and functions are folded or inlined away, and
// whatever depends on the frame or the pixel comes out as GLSL. Needs `acorn` (see build.mjs for the install line).
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'

const W = { float: 1, vec2: 2, vec3: 3, vec4: 4 }
const vecOf = n => (n === 1 ? 'float' : `vec${n}`)
class G { constructor(t, s, lv = false) { this.t = t; this.s = s; this.lv = lv } }
class Fn { constructor(node, env) { this.node = node; this.env = env } }
class Buf { constructor(o) { Object.assign(this, o) } }
class Table { constructor(rows, kind, id) { this.rows = rows; this.kind = kind; this.id = id } }
const POINTERS = Symbol('pointers'), SCENE = Symbol('scene')
const lit = n => { const s = String(Math.fround(n) === n ? n : +n.toPrecision(9)); return n < 0 ? `(${/[.e]/.test(s) ? s : s + '.'})` : /[.e]/.test(s) ? s : s + '.' }

export function compile(file, acorn) {
  const js = stripTypeScriptTypes(readFileSync(file, 'utf8'))
  const ast = acorn.parse(js, { ecmaVersion: 'latest', sourceType: 'module', locations: true })
  let out = [], uid = 0, used, tables
  const bufs = [], ranges = {}
  const fail = (node, m) => { throw new Error(`${file}:${node?.loc?.start.line ?? '?'} ${m}`) }
  const emit = s => out.push(s)
  const g = v => v instanceof G ? v : typeof v === 'number' ? new G('float', lit(v)) : typeof v === 'boolean' ? new G('bool', String(v)) : fail(null, `not a GPU value: ${typeof v}`)
  const wide = (v, n) => { v = g(v); if (W[v.t] === n) return v.s; if (v.t === 'float') return `${vecOf(n)}(${v.s})`; if (v.t === 'int') return n === 1 ? `float(${v.s})` : `${vecOf(n)}(float(${v.s}))`; fail(null, `cannot widen ${v.t} to ${n}: ${v.s}`) }
  const asInt = v => typeof v === 'number' ? `(${v | 0})` : v.t === 'int' ? v.s : `int(${v.s})`
  const store = (v, name = 'v') => { if (!(v instanceof G)) return v; const id = `${name}_${uid++}`; emit(`${v.t} ${id}=${v.s};`); return new G(v.t, id, true) }
  const isRec = v => v && typeof v === 'object' && !(v instanceof G) && !(v instanceof Fn) && !(v instanceof Buf) && !(v instanceof Table)

  const bin = (op, a, b, node) => {
    const nums = typeof a !== 'object' && typeof b !== 'object'
    if (nums) switch (op) {
      case '+': return a + b; case '-': return a - b; case '*': return a * b; case '/': return a / b; case '%': return a % b
      case '<': return a < b; case '>': return a > b; case '<=': return a <= b; case '>=': return a >= b
      case '===': return a === b; case '!==': return a !== b; case '**': return a ** b
      case '&': return a & b; case '|': return a | b; case '^': return a ^ b; case '<<': return a << b; case '>>': return a >> b; case '>>>': return a >>> b
    }
    const A = g(a), B = g(b), ints = A.t === 'int' || B.t === 'int'
    if (['<', '>', '<=', '>=', '===', '!=='].includes(op)) {
      const o = op === '===' ? '==' : op === '!==' ? '!=' : op
      if (A.t === 'bool') return new G('bool', `(${A.s}${o}${B.s})`)
      return new G('bool', ints ? `(${asInt(a)}${o}${asInt(b)})` : `(${A.s}${o}${B.s})`)
    }
    if (ints) { if (op === '>>>') return new G('int', `int(uint(${asInt(a)})>>${asInt(b)})`); return new G('int', `(${asInt(a)}${op}${asInt(b)})`) }
    if (A.t === 'bool' || B.t === 'bool') fail(node, `arithmetic on a boolean`)
    const n = Math.max(W[A.t], W[B.t])
    if (W[A.t] !== n && W[A.t] !== 1 || W[B.t] !== n && W[B.t] !== 1) fail(node, `${A.t} ${op} ${B.t}`)
    const t = vecOf(n)
    if (op === '/' && typeof b !== 'number') return new G(t, `sdiv(${wide(a, n)},${wide(b, n)})`)
    if (op === '%') return new G(t, `srem(${wide(a, n)},${wide(b, n)})`)
    return new G(t, `(${A.s}${op}${B.s})`)
  }
  const map = (name, f) => (...a) => {
    if (f && a.every(x => typeof x === 'number')) return f(...a)
    const n = Math.max(...a.map(x => W[g(x).t] ?? 1))
    return new G(vecOf(n), `${name}(${a.map(x => wide(x, n)).join(',')})`)
  }
  const vec = n => (...a) => {
    if (a.length === 1) { const x = g(a[0]); return W[x.t] === n ? x : new G(vecOf(n), wide(x, n)) }
    const w = a.reduce((s, x) => s + (W[g(x).t] ?? 1), 0)
    if (w !== n) fail(null, `vec${n} from ${w} lanes`)
    return new G(vecOf(n), `vec${n}(${a.map(x => g(x).t === 'int' ? `float(${g(x).s})` : g(x).s).join(',')})`)
  }
  const u = (t, s) => new G(t, s)
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
  const ptr = i => ({ where: u('vec4', `uPtr[${i}]`), info: u('vec4', `uInfo[${i}]`), at: u('vec2', `(uPtr[${i}].xy*uSize)`), was: u('vec2', `(uPtr[${i}].zw*uSize)`), age: u('float', `uInfo[${i}].x`), down: u('float', `uInfo[${i}].y`), over: u('float', `uInfo[${i}].z`), gone: u('float', `uInfo[${i}].w`) })
  const mk = kind => (options, a, b) => {
    const o = { kind, id: bufs.length, line: 0, options }
    if (kind === 'buffer') { o.fn = a } else if (kind === 'picture') { o.fn = options; o.options = {} } else { o.place = a; o.paint = b }
    const r = new Buf(o); bufs.push(r); return r
  }
  const lib = {
    PI: Math.PI, abs: map('abs', Math.abs), sign: map('sign', Math.sign), floor: map('floor', Math.floor), trunc: map('trunc', Math.trunc),
    fract: map('fract', x => x - Math.floor(x)), sqrt: map('ssqrt', x => Math.sqrt(Math.max(0, x))), sin: map('sin', Math.sin), cos: map('cos', Math.cos), exp: map('exp', Math.exp),
    log: map('slog', Math.log), tanh: map('tanh', Math.tanh), normalize: map('snorm'), min: map('min', Math.min), max: map('max', Math.max),
    mod: map('smod', (a, b) => a - b * Math.floor(a / b)), quot: map('squot', (a, b) => Math.trunc(a / b)), pow: map('spow', Math.pow), step: map('step', (e, x) => +(x >= e)), atan: map('satan', Math.atan2),
    mix: map('mix', (a, b, t) => a + (b - a) * t), clamp: map('clamp', (x, a, b) => Math.min(b, Math.max(a, x))), smoothstep: map('sstep', smooth),
    dx: map('dFdx'), dy: map('dFdy'), fwidth: map('fwidth'),
    length: v => new G('float', `length(${g(v).s})`), dot: (a, b) => { const n = Math.max(W[g(a).t], W[g(b).t]); return new G('float', `dot(${wide(a, n)},${wide(b, n)})`) },
    vec2: vec(2), vec3: vec(3), vec4: vec(4),
    int: x => typeof x === 'number' ? new G('int', `(${x | 0})`) : x.t === 'int' ? x : new G('int', `int(${x.s})`),
    signed: x => new G('float', `float(${x.s})`), unsigned: x => new G('float', `float(uint(${x.s}))`),
    time: u('float', 'uTime'), dt: u('float', 'uDt'), frame: u('float', 'uFrame'), first: u('bool', '(uFrame<.5)'), fresh: u('bool', '(uFresh>.5)'), turn: u('float', 'uTurn'), still: u('float', 'uStill'),
    size: u('vec2', 'uSize'), res: u('vec2', 'uRes'), px: u('float', 'uPx'), composer: u('vec4', 'uComposer'), pixel: u('vec2', 'gl_FragCoord.xy'), coord: u('vec2', 'vec2(gl_PointCoord.x,1.-gl_PointCoord.y)'),
    pointerCount: u('float', 'float(uPtrN)'), pointer: i => ptr(asInt(i)), pointers: POINTERS, scene: SCENE,
    values: r => { Object.assign(ranges, r); return Object.fromEntries(Object.keys(r).map(k => [k, u('float', `uV_${k}`)])) },
    range: (a, b) => { const [f, t] = b === undefined ? [0, a] : [a, b]; return Array.from({ length: t - f }, (_, i) => f + i) },
    box: v => ({ v: v instanceof G || typeof v === 'number' ? store(new G(g(v).t, g(v).s), 'box') : v }),
    table: (rows, kind) => new Table(rows, kind, `T${tables0++}`),
    buffer: mk('buffer'), picture: mk('picture'), shapes: mk('shapes'), shader: o => o,
  }
  let tables0 = 0

  const member = (o, k, node) => {
    if (o === SCENE) return k === 'sample' ? uv => { used.add('S'); return new G('vec4', `texture(uScene,${wide(uv, 2)})`) } : fail(node, k)
    if (o instanceof G) {
      if (typeof k === 'string') { const l = k.replace(/[rgba]/g, c => 'xyzw'['rgba'.indexOf(c)]); return new G(vecOf(l.length), `${o.s}.${l}`, o.lv) }
      return new G('float', `${o.s}[${asInt(k)}]`, o.lv)
    }
    if (o instanceof Buf) {
      if (k === 'at') return c => { used.add(o.id); return new G('vec4', `texelFetch(uB${o.id},clamp(ivec2(${wide(c, 2)}),ivec2(0),textureSize(uB${o.id},0)-1),0)`) }
      if (k === 'sample') return (uv, lod) => { used.add(o.id); return new G('vec4', lod === undefined ? `texture(uB${o.id},${wide(uv, 2)})` : `textureLod(uB${o.id},${wide(uv, 2)},${g(lod).s})`) }
      if (k === 'size') { used.add(o.id); return new G('vec2', `vec2(textureSize(uB${o.id},0))`) }
    }
    if (o instanceof Table) {
      if (k === 'length') return o.rows.length
      return i => {
        const rows = o.rows.map(r => Array.isArray(r) ? r : [r]), n = rows[0].length
        if (typeof i === 'number') { const r = rows[Math.min(rows.length - 1, Math.max(0, Math.trunc(i)))]; return n === 1 ? r[0] : lib[`vec${n}`](...r) }
        tables.set(o.id, `const ${vecOf(n)} ${o.id}[${rows.length}]=${vecOf(n)}[${rows.length}](${rows.map(r => n === 1 ? lit(r[0]) : `vec${n}(${r.map(lit).join(',')})`).join(',')});`)
        return new G(vecOf(n), `${o.id}[clamp(${asInt(i)},0,${rows.length - 1})]`)
      }
    }
    if (Array.isArray(o)) {
      if (k === 'length') return o.length
      if (typeof k === 'number') return o[k]
      const items = o.map(g), n = Math.max(...items.map(x => W[x.t])), t = vecOf(n)
      return new G(t, `${t}[${o.length}](${items.map(x => wide(x, n)).join(',')})[clamp(${asInt(k)},0,${o.length - 1})]`)
    }
    if (o && k in o) return o[k]
    fail(node, `no member ${String(k)}`)
  }

  const look = (env, name, node) => { for (let e = env; e; e = e.up) if (name in e.v) return e; fail(node, `unknown name ${name}`) }
  const child = up => ({ v: Object.create(null), up })
  const bind = (env, pat, v) => {
    if (pat.type === 'Identifier') env.v[pat.name] = v
    else if (pat.type === 'ObjectPattern') for (const p of pat.properties) bind(env, p.value, member(v, p.key.name, pat))
    else if (pat.type === 'ArrayPattern') pat.elements.forEach((p, i) => p && bind(env, p, member(v, i, pat)))
    else if (pat.type === 'AssignmentPattern') bind(env, pat.left, v === undefined ? ev(pat.right, env) : v)
    else fail(pat, pat.type)
  }
  const call = (f, args, node) => {
    if (typeof f === 'function') return f(...args)
    if (!(f instanceof Fn)) fail(node, 'not a function')
    const env = child(f.env)
    f.node.params.forEach((p, i) => bind(env, p, args[i] instanceof G ? store(new G(args[i].t, args[i].s), p.name ?? 'p') : args[i]))
    if (f.node.expression) return ev(f.node.body, env)
    return body(f.node.body.body, env)
  }
  const returns = s => !s ? false : s.type === 'ReturnStatement' ? true : s.type === 'BlockStatement' ? s.body.some(returns) : s.type === 'IfStatement' ? returns(s.consequent) || returns(s.alternate) : s.type === 'ForStatement' || s.type === 'ForOfStatement' ? returns(s.body) && fail(s, 'return in a loop') : false
  const always = s => !s ? false : s.type === 'ReturnStatement' ? true : s.type === 'BlockStatement' ? s.body.some(always) : s.type === 'IfStatement' ? always(s.consequent) && always(s.alternate) : false
  // A function's body: returned under a run-time `if`, a value goes through variables declared ahead of it.
  const body = (stmts, env) => {
    const last = stmts.at(-1)
    if (!stmts.slice(0, -1).some(returns) && last?.type === 'ReturnStatement') { for (const s of stmts.slice(0, -1)) st(s, env); return ev(last.argument, env) }
    if (!stmts.some(returns)) { for (const s of stmts) st(s, env); return undefined }
    const slot = out.push('') - 1, made = {}, decl = []
    const put = (key, v) => {
      if (typeof v !== 'object' && !(v instanceof G) && typeof v !== 'number' && typeof v !== 'boolean') fail(last, 'returned value')
      const x = g(v); const id = made[key] ??= (() => { const id = `r_${uid++}`; decl.push(`${x.t} ${id}${x.t === 'bool' ? '=false' : `=${x.t}(0)`};`); return new G(x.t, id, true) })()
      emit(`${id.s}=${id.t === 'bool' ? x.s : id.t === 'int' ? asInt(x) : wide(x, W[id.t])};`)
    }
    let rec = false
    const run = (list, e) => {
      for (let i = 0; i < list.length; i++) {
        const s = list[i]
        if (s.type === 'ReturnStatement') { const v = ev(s.argument, e); if (isRec(v)) { rec = true; for (const k in v) put(k, v[k]) } else put('', v); return true }
        if (s.type === 'BlockStatement' && returns(s)) { if (run(s.body, child(e))) return true; continue }
        if (s.type === 'IfStatement' && returns(s)) {
          const rest = list.slice(i + 1), c = ev(s.test, e)
          const side = x => [...(x ? [x] : []), ...(always(x) ? [] : rest)]
          if (typeof c === 'boolean') { run(side(c ? s.consequent : s.alternate), child(e)); return true }
          emit(`if(${c.s}){`); run(side(s.consequent), child(e)); emit('}else{'); run(side(s.alternate), child(e)); emit('}')
          return true
        }
        st(s, e)
      }
      return false
    }
    run(stmts, child(env)); out[slot] = decl.join('')
    return rec ? made : made['']
  }
  const assign = (node, v, env) => {
    const l = node.type === 'Identifier' ? look(env, node.name, node).v[node.name] : ev(node, env)
    if (l instanceof G && l.lv) { emit(`${l.s}=${l.t === 'int' ? asInt(v) : l.t === 'bool' ? g(v).s : wide(v, W[l.t])};`); return l }
    fail(node, 'assignment')
  }
  const st = (s, env) => {
    switch (s.type) {
      case 'VariableDeclaration':
        for (const d of s.declarations) {
          let v = d.init ? ev(d.init, env) : undefined
          if (v instanceof G && env.up) v = store(new G(v.t, v.s), d.id.name ?? 'd')
          else if (s.kind === 'let' && env.up && (typeof v === 'number' || typeof v === 'boolean')) v = store(g(v), d.id.name)
          if (v instanceof Buf) { v.name = d.id.name; v.line = s.loc.start.line }
          if (s.kind === 'let' && Array.isArray(v)) v = v.map(x => store(new G(g(x).t, g(x).s), d.id.name))
          bind(env, d.id, v)
        }
        return
      case 'FunctionDeclaration': env.v[s.id.name] = new Fn(s, env); return
      case 'ExpressionStatement': ev(s.expression, env); return
      case 'BlockStatement': { const e = child(env); for (const x of s.body) st(x, e); return }
      case 'EmptyStatement': return
      case 'BreakStatement': emit('break;'); return
      case 'ContinueStatement': emit('continue;'); return
      case 'IfStatement': {
        const c = ev(s.test, env)
        if (typeof c === 'boolean') { if (c) st(s.consequent, child(env)); else if (s.alternate) st(s.alternate, child(env)); return }
        emit(`if(${c.s}){`); st(s.consequent, child(env)); if (s.alternate) { emit('}else{'); st(s.alternate, child(env)) } emit('}'); return
      }
      case 'ForStatement': {
        const e = child(env), d = s.init.declarations[0], from = ev(d.init, e), id = `${d.id.name}_${uid++}`
        e.v[d.id.name] = new G('float', id, true)
        const test = ev(s.test, e), up = s.update
        const inc = up.type === 'UpdateExpression' ? (up.operator === '++' ? `${id}+=1.` : `${id}-=1.`) : `${id}${up.operator}${g(ev(up.right, e)).s}`
        emit(`for(float ${id}=${g(from).s};${test.s};${inc}){`); st(s.body, e); emit('}'); return
      }
      case 'ForOfStatement': {
        const list = ev(s.right, env), name = s.left.declarations[0].id
        if (list === POINTERS) { const id = `i_${uid++}`, e = child(env); emit(`for(int ${id}=0;${id}<uPtrN;${id}++){`); bind(e, name, ptr(id)); st(s.body, e); emit('}'); return }
        for (const x of list) { const e = child(env); bind(e, name, x); emit('{'); st(s.body, e); emit('}') }
        return
      }
      default: fail(s, s.type)
    }
  }
  const ev = (n, env) => {
    switch (n.type) {
      case 'Literal': return n.value
      case 'Identifier': return n.name === 'undefined' ? undefined : look(env, n.name, n).v[n.name]
      case 'ArrowFunctionExpression': case 'FunctionExpression': return new Fn(n, env)
      case 'ArrayExpression': return n.elements.map(x => ev(x, env))
      case 'ObjectExpression': return Object.fromEntries(n.properties.map(p => [p.key.name ?? p.key.value, ev(p.value, env)]))
      case 'BinaryExpression': return bin(n.operator, ev(n.left, env), ev(n.right, env), n)
      case 'LogicalExpression': {
        const a = ev(n.left, env), and = n.operator === '&&'
        if (typeof a === 'boolean') return a === and ? ev(n.right, env) : a
        const b = ev(n.right, env); if (typeof b === 'boolean') return b === and ? a : b
        return new G('bool', `(${a.s}${n.operator}${b.s})`)
      }
      case 'UnaryExpression': {
        const a = ev(n.argument, env)
        if (n.operator === '-') return typeof a === 'number' ? -a : new G(a.t, `(-${a.s})`)
        if (n.operator === '!') return typeof a === 'boolean' ? !a : new G('bool', `(!${a.s})`)
        if (n.operator === '~') return new G('int', `(~${asInt(a)})`)
        if (n.operator === '+') return a
        return fail(n, n.operator)
      }
      case 'ConditionalExpression': {
        const c = ev(n.test, env)
        if (typeof c === 'boolean') return ev(c ? n.consequent : n.alternate, env)
        // Either side may emit statements (an inlined call): both are worked out, as a select.
        const a = g(ev(n.consequent, env)), b = g(ev(n.alternate, env))
        if (a.t === 'bool' || a.t === 'int') return new G(a.t, `(${c.s}?${a.s}:${a.t === 'int' ? asInt(b) : b.s})`)
        const w = Math.max(W[a.t], W[b.t]); return new G(vecOf(w), `(${c.s}?${wide(a, w)}:${wide(b, w)})`)
      }
      case 'MemberExpression': return member(ev(n.object, env), n.computed ? ev(n.property, env) : n.property.name, n)
      case 'CallExpression': {
        const f = ev(n.callee, env), a = n.arguments.map(x => ev(x, env))
        try { return call(f, a, n) } catch (e) { if (/:\? /.test(e.message)) fail(n, e.message.split(':? ')[1]); throw e }
      }
      case 'AssignmentExpression': {
        const v = ev(n.right, env)
        return assign(n.left, n.operator === '=' ? v : bin(n.operator.slice(0, -1), n.left.type === 'Identifier' ? look(env, n.left.name, n).v[n.left.name] : ev(n.left, env), v, n), env)
      }
      case 'UpdateExpression': return assign(n.argument, bin(n.operator[0], ev(n.argument, env), 1, n), env)
      default: fail(n, n.type)
    }
  }

  const top = child(null); let main
  for (const s of ast.body) {
    if (s.type === 'ImportDeclaration') { for (const i of s.specifiers) { if (!(i.imported.name in lib)) fail(s, `no ${i.imported.name}`); top.v[i.local.name] = lib[i.imported.name] } }
    else if (s.type === 'ExportDefaultDeclaration') main = ev(s.declaration, top)
    else st(s, top)
  }

  const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform float uTime,uDt,uFrame,uFresh,uTurn,uStill,uPx;uniform vec2 uSize,uRes;uniform vec4 uComposer,uPtr[5],uInfo[5];uniform int uPtrN;
${Object.keys(ranges).map(k => `uniform float uV_${k};`).join('')}
`
  const per = f => ['float', 'vec2', 'vec3', 'vec4'].map(f).join('\n')
  const lanes = (t, f) => t === 'float' ? f('') : `${t}(${['x', 'y', 'z', 'w'].slice(0, W[t]).map(l => f('.' + l)).join(',')})`
  const LIB = per(t => `${t} sdiv(${t} a,${t} b){return ${lanes(t, l => `(b${l}==0.?0.:a${l}/b${l})`)};}
${t} srem(${t} a,${t} b){return a-b*trunc(sdiv(a,b));}
${t} smod(${t} a,${t} b){return a-b*floor(sdiv(a,b));}
${t} squot(${t} a,${t} b){return trunc(sdiv(a,b));}
${t} ssqrt(${t} a){return sqrt(max(a,${t}(0)));}
${t} slog(${t} a){return log(max(a,${t}(1e-30)));}
${t} spow(${t} a,${t} b){return pow(max(a,${t}(1e-30)),b);}
${t} snorm(${t} a){float l=length(a);return l>0.?a/l:${t}(0);}
${t} satan(${t} a,${t} b){return ${lanes(t, l => `(a${l}==0.&&b${l}==0.?0.:atan(a${l},b${l}))`)};}
${t} sstep(${t} a,${t} b,${t} x){${t} k=clamp(sdiv(x-a,b-a),${t}(0),${t}(1));return k*k*(3.-2.*k);}`)
  const pix = { uv: u('vec2', '(gl_FragCoord.xy/uRes)'), point: u('vec2', '(gl_FragCoord.xy/uRes*uSize)'), cell: u('vec2', 'floor(gl_FragCoord.xy)'), pixel: u('vec2', 'gl_FragCoord.xy'), px: u('float', 'uPx') }
  const build = (fn, args) => { out = []; uid = 0; used = new Set(); tables = new Map(); const v = call(fn, args); return { v, code: out.join('\n'), used: [...used], tables: [...tables.values()].join('\n') } }
  const samplers = us => us.map(i => i === 'S' ? 'uniform sampler2D uScene;' : `uniform sampler2D uB${i};`).join('')
  const VS = '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}'
  const passes = main.passes.map(p => {
    const { into, ...o } = p.options
    const base = { kind: p.kind, id: p.id, name: p.name, options: { ...o, size: Array.isArray(o.size) ? o.size : undefined } }
    if (p.kind !== 'shapes') {
      if (!p.fn) return { ...base, empty: true }
      const b = build(p.fn, [pix])
      return { ...base, vs: VS, fs: `${HEAD}${samplers(b.used)}${LIB}\n${b.tables}\nout vec4 oC;void main(){\n${b.code}\noC=${wide(b.v, 4)};}`, reads: b.used }
    }
    const a = build(p.place, [new G('float', 'float(gl_VertexID)'), new G('float', 'float(gl_InstanceID)')]), r = a.v
    // The app's compiler writes the place as two lanes and a fixed depth: four lanes go wrong there without a word.
    if (g(r.at).t !== 'vec2') fail({ loc: { start: { line: p.line } } }, `${p.name}: a vertex's at must be a vec2, not a ${g(r.at).t}`)
    const at = g(r.at), hide = r.hide === undefined ? 'false' : g(r.hide).s
    const vs = `${HEAD}${samplers(a.used)}${LIB}\n${a.tables}\nout vec4 vA,vB;void main(){\n${a.code}\nvA=${r.a === undefined ? 'vec4(0)' : pad4(r.a)};vB=${r.b === undefined ? 'vec4(0)' : pad4(r.b)};
gl_Position=${at.t === 'vec4' ? at.s : at.t === 'vec3' ? `vec4(${at.s},1.)` : `vec4(${at.s},0.,1.)`};gl_PointSize=${r.size === undefined ? '1.' : `clamp(${g(r.size).s}/uPx,1.,64.)`};if(${hide})gl_Position=vec4(2.,2.,2.,1.);}`
    const f = build(p.paint, [{ ...pix, coord: lib.coord, a: u('vec4', 'vA'), b: u('vec4', 'vB') }])
    return { ...base, into: into instanceof Buf ? into.id : null, vs, fs: `${HEAD}${samplers(f.used)}${LIB}\n${f.tables}\nin vec4 vA,vB;out vec4 oC;void main(){\n${f.code}\noC=${wide(f.v, 4)};}`, reads: [...new Set([...a.used, ...f.used])] }
  })
  function pad4(v) { const x = g(v), n = W[x.t]; return n === 4 ? x.s : `vec4(${x.s}${',0.'.repeat(4 - n)})` }
  return { fps: main.fps ?? 30, values: ranges, passes }
}
