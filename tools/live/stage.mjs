// The live scenes as the tools see them: what to stage for a still or a GIF, and each palette. Shared by build.mjs,
// record.mjs and page.mjs.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as acorn from 'acorn'
import { compile } from './compile.mjs'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
/** Each step is [seconds, what, ...]: set a value, or move, press, lift, leave (x and y from 0 to 1, y up). */
export const SCENES = [
  {
    id: 'event-horizon', title: 'Event Horizon', window: 'dark', glass: { blur: 3, tint: '#08070d', opacity: 0.42 },
    still: { until: 9, ev: [[0, 'set', 'busy', 1], [5, 'press', 0.62, 0.5], [7.6, 'set', 'turns', 1]] },
    film: { lead: 3, ev: [[3, 'move', 0.3, 0.3], [4, 'set', 'busy', 1], [4.3, 'glide', 0.95, 0.75, 1.6], [6, 'press', 0.7, 0.5], [7.4, 'set', 'turns', 1]] },
    roles: { accent: '#ff9a4a', danger: '#ff5f52', success: '#6fbf8a', warning: '#e0a63a', pro: '#8d9cff' },
    gray: { 'surface-0': '#0b0a10', 'surface-1': '#121018', 'surface-2': '#181520', 'surface-3': '#1f1b28', 'text-primary': '#f5eee6', 'text-secondary': '#d2c9c0', 'text-muted': '#a89f9b' },
  },
  {
    id: 'rain-on-glass', title: 'Rain on Glass', window: 'dark', glass: { blur: 3, tint: '#0b0d1a', opacity: 0.42 },
    still: { until: 11, ev: [[1, 'set', 'busy', 1], [6, 'set', 'turns', 4]] },
    film: { lead: 8, ev: [[2, 'set', 'busy', 1], [8.6, 'move', 0.8, 0.74], [8.7, 'glide', 0.97, 0.62, 0.9], [9.8, 'glide', 0.82, 0.5, 0.9], [11, 'press', 0.9, 0.68], [12, 'set', 'turns', 3]] },
    roles: { accent: '#ffab5c', danger: '#ff6b7d', success: '#5fc3a0', warning: '#e6b450', pro: '#9a94ff' },
    gray: { 'surface-0': '#0a0c17', 'surface-1': '#101322', 'surface-2': '#161a2b', 'surface-3': '#1d2134', 'text-primary': '#eef0fa', 'text-secondary': '#c8cbdd', 'text-muted': '#9ca0b8' },
  },
  {
    id: 'ink-mountains', title: 'Ink Mountains', window: 'light', glass: { blur: 2, tint: '#f7f1e3', opacity: 0.42 },
    still: { until: 3, ev: [[0, 'set', 'turns', 15]] },
    film: { lead: 3, ev: [[1, 'set', 'turns', 5], [3.4, 'move', 0.8, 0.25], [3.5, 'glide', 0.87, 0.6, 0.7], [4.3, 'glide', 0.95, 0.3, 0.7], [5.2, 'press', 0.16, 0.42], [5.4, 'leave'], [6, 'set', 'turns', 8]] },
    roles: { accent: '#b23a2c', danger: '#a8322a', success: '#4c7553', warning: '#94660f', pro: '#4d5f86' },
    gray: { 'surface-0': '#efe8d8', 'surface-1': '#f5efe2', 'surface-2': '#faf6ec', 'surface-3': '#faf6ec', 'text-primary': '#23211f', 'text-secondary': '#4b4640', 'text-muted': '#655e54' },
  },
  {
    id: 'sky-lanterns', title: 'Sky Lanterns', window: 'dark', glass: { blur: 3, tint: '#0d0a16', opacity: 0.42 },
    still: { until: 13, ev: [[0, 'set', 'busy', 1], [1, 'press', 0.9, 0.42], [4, 'press', 0.14, 0.45], [6, 'press', 0.82, 0.32], [6.5, 'set', 'turns', 1], [8, 'press', 0.2, 0.28]] },
    film: { lead: 4, ev: [[1, 'press', 0.92, 0.45], [2, 'set', 'busy', 1], [4.4, 'press', 0.82, 0.34], [5.4, 'press', 0.17, 0.32], [6.2, 'set', 'turns', 1], [6.6, 'press', 0.93, 0.28]] },
    roles: { accent: '#ff8a4c', danger: '#ff6257', success: '#79bd84', warning: '#e8b04a', pro: '#b08cff' },
    gray: { 'surface-0': '#0c0914', 'surface-1': '#130f1d', 'surface-2': '#1a1526', 'surface-3': '#211b2f', 'text-primary': '#f7efe6', 'text-secondary': '#d6cabf', 'text-muted': '#aba098' },
  },
]
export const programOf = id => compile(`${root}/hooks/live/${id}/scene.ts`, acorn)
export const PLAYER = readFileSync(`${root}/tools/live/player.js`, 'utf8').replace('export class', 'window.Player = class')

/** A Chrome with a player in it. `run` plays the staged steps to `until` at 30 frames a second. */
export async function openPlayer() {
  const { chromium } = await import('playwright-core')
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
  return {
    browser,
    async scene(s, w, h, html = '<body style="margin:0"><canvas id="c" style="width:100vw;height:100vh;display:block"></canvas>') {
      const page = await browser.newPage({ viewport: { width: w, height: h }, colorScheme: s.window })
      page.on('pageerror', e => { throw e })
      await page.setContent(html); await page.addScriptTag({ content: PLAYER })
      await page.evaluate(async ([program, w, h]) => {
        const P = window.P = new window.Player(document.getElementById('c'), program); await P.resize(w, h, 1)
        window.play = (until, ev) => {
          const todo = window.todo ??= [...ev]
          while (P.time < until - 1e-4) {
            while (todo.length && todo[0][0] <= P.time + 1e-4) {
              const [, k, ...a] = todo.shift(); window.held = a.at(-2)
              if (k === 'set') P.values[a[0]] = a[1]
              else if (k === 'glide') { const m = P.pointers.find(p => !p.down); window.glide = { x: m.x, y: m.y, to: a, at: P.time } } else { P[k](...a); if (k === 'press') window.up = P.time + 0.12 }
            }
            const g = window.glide; if (g) { const t = Math.min(1, (P.time - g.at) / g.to[2]), e = t * t * (3 - 2 * t); P.move(g.x + (g.to[0] - g.x) * e, g.y + (g.to[1] - g.y) * e); if (t >= 1) window.glide = null }
            if (window.up && P.time > window.up) { P.lift(); window.up = 0 }
            P.step(1 / 30)
          }
        }
      }, [programOf(s.id), w, h])
      return page
    },
    run: (page, { until, ev }) => page.evaluate(([u, e]) => window.play(u, e), [until, ev]),
    close: () => browser.close(),
  }
}
