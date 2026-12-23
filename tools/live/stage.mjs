// The live scenes as the tools see them: what to stage for a still or a GIF, and each palette. Shared by build.mjs,
// record.mjs and page.mjs.
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as acorn from 'acorn'
import { compile } from './compile.mjs'
import { PLATES } from './plates.mjs'

export const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
export const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
/** A scene that `hasPlate` is painted over a drawing of its own (see plates.mjs), which is then its still.
 *  Each step is [seconds, what, ...]: set a value, or move, press (a tap), hold (until lift), lift, leave (x and y from 0 to 1, y up). */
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
  {
    id: 'zen-garden', title: 'Zen Garden', window: 'light', glass: { blur: 2, tint: '#f3ead8', opacity: 0.42 },
    still: { until: 8, ev: [[0, 'set', 'turns', 5], [1, 'press', 0.17, 0.35], [3, 'press', 0.86, 0.3]] },
    film: { lead: 5, ev: [[1, 'set', 'turns', 3], [5, 'move', 0.8, 0.8], [5.1, 'glide', 0.93, 0.55, 0.9], [6, 'glide', 0.82, 0.3, 0.9], [7.1, 'press', 0.9, 0.32], [7.6, 'leave'], [7.7, 'set', 'busy', 1], [9.4, 'set', 'turns', 4]] },
    roles: { accent: '#a8502a', danger: '#a8322a', success: '#4f7348', warning: '#8f640f', pro: '#5b5f86' },
    gray: { 'surface-0': '#ebe1cc', 'surface-1': '#f3ead8', 'surface-2': '#f9f3e5', 'surface-3': '#f9f3e5', 'text-primary': '#262019', 'text-secondary': '#4e453a', 'text-muted': '#675c4d' },
  },
  {
    id: 'soap-bubble', title: 'Soap Bubble', window: 'dark', glass: { blur: 3, tint: '#0a0a12', opacity: 0.42 },
    still: { until: 9, ev: [[4, 'press', 0.16, 0.3], [6, 'set', 'turns', 1], [6.6, 'press', 0.88, 0.62]] },
    film: { lead: 4, ev: [[1, 'set', 'busy', 1], [4.1, 'move', 0.6, 0.8], [4.3, 'glide', 0.88, 0.6, 1.2], [5.7, 'press', 0.88, 0.45], [6.6, 'press', 0.13, 0.4], [7.6, 'set', 'turns', 1]] },
    roles: { accent: '#d59bff', danger: '#ff6b80', success: '#6cc7a4', warning: '#e5b653', pro: '#8fa2ff' },
    gray: { 'surface-0': '#09090f', 'surface-1': '#0f0f18', 'surface-2': '#161621', 'surface-3': '#1d1d2b', 'text-primary': '#f3f1fa', 'text-secondary': '#cdcadb', 'text-muted': '#a19eb3' },
  },
  {
    id: 'station-07', title: 'Station 07', window: 'light', hasPlate: true, glass: { blur: 2, tint: '#f1e4d0', opacity: 0.46 },
    still: { until: 9, ev: [[0, 'set', 'turns', 2]] },
    film: { lead: 0.4, ev: [[2.5, 'move', 0.1, 0.3], [2.6, 'glide', 0.2, 0.6, 0.6], [3.2, 'move', 0.48, 0.86], [3.25, 'hold', 0.48, 0.86], [3.3, 'glide', 0.64, 0.62, 0.5], [3.85, 'glide', 0.84, 0.88, 0.6], [4.5, 'lift'], [4.6, 'leave'], [4.5, 'set', 'busy', 1], [4.6, 'set', 'turns', 2]] },
    roles: { accent: '#a5482a', danger: '#a82f28', success: '#55703c', warning: '#8c610f', pro: '#4f627f' },
    gray: { 'surface-0': '#e9dbc5', 'surface-1': '#f1e4d0', 'surface-2': '#f8eedd', 'surface-3': '#f8eedd', 'text-primary': '#2a1f18', 'text-secondary': '#514237', 'text-muted': '#69594a' },
  },
  {
    id: 'liquid-chrome', title: 'Liquid Chrome', window: 'light', hasPlate: true, glass: { blur: 3, tint: '#eef2fb', opacity: 0.42 },
    still: { until: 3, ev: [] },
    film: { lead: 3, ev: [[3.3, 'move', 0.6, 0.9], [3.4, 'glide', 0.75, 0.72, 0.6], [4.3, 'glide', 0.78, 0.42, 0.8], [5.4, 'press', 0.84, 0.55], [5.6, 'leave'], [6.6, 'set', 'busy', 1], [7.6, 'set', 'turns', 1]] },
    roles: { accent: '#4a5fc4', danger: '#b52e4c', success: '#2f7560', warning: '#8a6312', pro: '#8a4bb0' },
    gray: { 'surface-0': '#e3e8f4', 'surface-1': '#eef2fb', 'surface-2': '#f8faff', 'surface-3': '#f8faff', 'text-primary': '#1c2030', 'text-secondary': '#42485c', 'text-muted': '#5a6076' },
  },
  {
    id: 'corkboard', title: 'Corkboard', window: 'light', hasPlate: true, glass: { blur: 2, tint: '#f3ecdc', opacity: 0.3 },
    still: { until: 4, ev: [[0, 'set', 'turns', 15]] },
    film: { lead: 3, ev: [[0, 'set', 'turns', 5], [3.3, 'move', 0.76, 0.75], [3.4, 'glide', 0.95, 0.62, 0.5], [4, 'glide', 0.78, 0.45, 0.5], [4.6, 'glide', 0.95, 0.3, 0.6], [5.6, 'press', 0.92, 0.42], [6, 'set', 'busy', 1], [7.6, 'set', 'turns', 7]] },
    roles: { accent: '#a94a2f', danger: '#b02f2a', success: '#3f7551', warning: '#8f640f', pro: '#3f5c9a' },
    gray: { 'surface-0': '#ece2cc', 'surface-1': '#f4ecda', 'surface-2': '#faf5e8', 'surface-3': '#faf5e8', 'text-primary': '#2a2119', 'text-secondary': '#51453a', 'text-muted': '#695c4d' },
  },
  {
    id: 'notebook', title: 'Notebook', window: 'light', hasPlate: true, glass: { blur: 2, tint: '#f6f4ee', opacity: 0.36 },
    still: { until: 4, ev: [[0, 'set', 'turns', 8]] },
    film: { lead: 3, ev: [[0, 'set', 'turns', 6], [3.1, 'move', 0.05, 0.6], [3.2, 'glide', 0.14, 0.72, 0.3], [3.5, 'glide', 0.05, 0.75, 0.3], [3.8, 'glide', 0.15, 0.58, 0.35], [4.2, 'glide', 0.06, 0.62, 0.3], [4.6, 'set', 'busy', 1], [4.8, 'leave'], [7, 'set', 'turns', 7]] },
    roles: { accent: '#2f5fae', danger: '#b5302e', success: '#3c7650', warning: '#8c6410', pro: '#6a50a0' },
    gray: { 'surface-0': '#ecebe5', 'surface-1': '#f5f3ed', 'surface-2': '#fbfaf6', 'surface-3': '#fbfaf6', 'text-primary': '#212329', 'text-secondary': '#454954', 'text-muted': '#5c606c' },
  },
  {
    id: 'y2k-riverside', title: 'Y2K Riverside', window: 'dark', hasPlate: true, glass: { blur: 3, tint: '#0f0930', opacity: 0.42 },
    still: { until: 6, ev: [[0, 'set', 'busy', 1], [2.6, 'set', 'turns', 1]] },
    film: { lead: 3, ev: [[1, 'set', 'busy', 1], [3.4, 'press', 0.86, 0.8], [4.6, 'press', 0.14, 0.72], [5.1, 'move', 0.14, 0.7], [5.2, 'glide', 0.2, 0.28, 0.6], [6.2, 'set', 'turns', 1]] },
    roles: { accent: '#ff7ac8', danger: '#ff6478', success: '#62cfa6', warning: '#f0bf58', pro: '#8ea0ff' },
    gray: { 'surface-0': '#0d0827', 'surface-1': '#140d36', 'surface-2': '#1b1344', 'surface-3': '#231a53', 'text-primary': '#f4f0ff', 'text-secondary': '#d0c8ea', 'text-muted': '#a9a0c8' },
  },
  {
    id: 'aurora', title: 'Aurora', window: 'dark', glass: { blur: 3, tint: '#07111c', opacity: 0.42 },
    still: { until: 8, ev: [[2, 'set', 'busy', 1]] },
    film: { lead: 3, ev: [[2, 'set', 'busy', 1], [3.2, 'move', 0.6, 0.7], [3.3, 'glide', 0.9, 0.75, 0.8], [4.6, 'press', 0.82, 0.7], [5.6, 'press', 0.3, 0.16], [6.4, 'set', 'turns', 1]] },
    roles: { accent: '#5fdc9f', danger: '#ff6f78', success: '#62c795', warning: '#e4b758', pro: '#a894ff' },
    gray: { 'surface-0': '#060d15', 'surface-1': '#0c1620', 'surface-2': '#121f2b', 'surface-3': '#192937', 'text-primary': '#edf6f4', 'text-secondary': '#c3d2d3', 'text-muted': '#97a9ae' },
  },
  {
    id: 'y2k-autumn', title: 'Y2K Autumn', window: 'dark', hasPlate: true, glass: { blur: 3, tint: '#140f1c', opacity: 0.46 },
    still: { until: 7, ev: [[0, 'set', 'busy', 1]] },
    film: { lead: 4, ev: [[2, 'set', 'busy', 1], [4.1, 'move', 0.1, 0.3], [4.2, 'glide', 0.24, 0.55, 0.7], [5.1, 'press', 0.2, 0.4], [6, 'glide', 0.88, 0.3, 0.8], [6.9, 'set', 'turns', 1]] },
    roles: { accent: '#ff9a3c', danger: '#ff6a58', success: '#86bd6e', warning: '#f0b84a', pro: '#93a5ff' },
    gray: { 'surface-0': '#110c16', 'surface-1': '#19121f', 'surface-2': '#221929', 'surface-3': '#2b2033', 'text-primary': '#fbf1e6', 'text-secondary': '#dccdc1', 'text-muted': '#b1a198' },
  },
]
export const programOf = id => compile(`${root}/hooks/live/${id}/scene.ts`, acorn)
/** The drawing under a scene, with the size an <img> needs to draw it sharp. */
export const plateOf = s => {
  if (!s.hasPlate) return undefined
  const svg = PLATES[s.id](), [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg)
  return svg.replace(/^<svg ([^>]*)>/, (_, a) => `<svg ${a.replace(/ (width|height)="[^"]*"/g, '')} width="1600" height="${Math.round((1600 * h) / w)}">`)
}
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
      await page.evaluate(async ([program, w, h, plate]) => {
        let still
        if (plate) { still = new Image(); still.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(plate); await still.decode() }
        const P = window.P = new window.Player(document.getElementById('c'), program, still); await P.resize(w, h, 1)
        window.play = (until, ev) => {
          const todo = window.todo ??= [...ev]
          while (P.time < until - 1e-4) {
            while (todo.length && todo[0][0] <= P.time + 1e-4) {
              const [, k, ...a] = todo.shift(); window.held = a.at(-2)
              if (k === 'set') P.values[a[0]] = a[1]
              else if (k === 'glide') { const m = P.pointers.find(p => !p.down); window.glide = { x: m.x, y: m.y, to: a, at: P.time } } else if (k === 'hold') P.press(...a); else { P[k](...a); if (k === 'press') window.up = P.time + 0.12 }
            }
            const g = window.glide; if (g) { const t = Math.min(1, (P.time - g.at) / g.to[2]), e = t * t * (3 - 2 * t); P.move(g.x + (g.to[0] - g.x) * e, g.y + (g.to[1] - g.y) * e); if (t >= 1) window.glide = null }
            if (window.up && P.time > window.up) { P.lift(); window.up = 0 }
            P.step(1 / 30)
          }
        }
      }, [programOf(s.id), w, h, plateOf(s)])
      return page
    },
    run: (page, { until, ev }) => page.evaluate(([u, e]) => window.play(u, e), [until, ev]),
    close: () => browser.close(),
  }
}
