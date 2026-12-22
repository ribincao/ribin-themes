#!/usr/bin/env node
// Records docs/gifs/<id>.gif for the live scenes: six staged seconds behind a mock window, frame by frame.
//   npm i --prefix /tmp/rec playwright-core acorn && ln -s /tmp/rec/node_modules node_modules
//   node tools/live/record.mjs [id ...]       (needs Google Chrome and ffmpeg; node_modules is gitignored)
import { execFileSync } from 'node:child_process'
import { mkdirSync, rmSync, statSync } from 'node:fs'
import { MOCK_CSS, MOCK_HTML, SAYS, varsOf } from './mock.mjs'
import { SCENES, openPlayer, root } from './stage.mjs'

const W = 1440, H = 900, FPS = 15, SECONDS = 6
const want = process.argv.slice(2)
const stage = await openPlayer()
await Promise.all(SCENES.filter(s => !want.length || want.includes(s.id)).map(async s => {
  const tmp = `${root}/.gif-frames/${s.id}`
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true })
  const { lead, ev } = s.film
  const page = await stage.scene(s, W, H, `<!doctype html><meta charset="utf-8"><style>body{margin:0;overflow:hidden;${varsOf(s)}}canvas{position:absolute;width:100vw;height:100vh}${MOCK_CSS}
    #cur{position:absolute;width:22px;height:22px;margin:-2px 0 0 -3px;display:none}</style><canvas id="c"></canvas>${MOCK_HTML}
    <svg id="cur" viewBox="0 0 22 22"><path d="M3 2v15l4-4 3 6 2.600-1.200-3-6h6z" fill="#fff" stroke="#111" stroke-width="1.300"/></svg>`)
  const sets = ev.filter(e => e[1] === 'set')
  for (let f = 0; f < FPS * SECONDS; f++) {
    const at = lead + (f + 1) / FPS
    await stage.run(page, { until: at, ev })
    const turn = sets.findLast(e => e[2] === 'turns' && e[0] >= lead && e[0] <= at), busy = sets.some(e => e[2] === 'busy' && e[0] <= at)
    await page.evaluate(([say, W, H]) => {
      document.getElementById('row').className = `row ${say.cls}`; document.getElementById('say').textContent = say.text
      // The cursor stays where the last move or press left it.
      const m = P.pointers.findLast(p => p.gone === 0), c = document.getElementById('cur')
      if (m) Object.assign(c.style, { display: 'block', left: `${m.x * W}px`, top: `${(1 - m.y) * H}px` })
    }, [turn ? SAYS.done : busy ? SAYS.busy : SAYS.idle, W, H])
    await page.screenshot({ path: `${tmp}/${String(f).padStart(3, '0')}.png` })
  }
  await page.close()
  const out = `${root}/docs/gifs/${s.id}.gif`
  // The first of these that stays under 4.5 MB: nothing over 5 MB goes in git.
  for (const [w, colors, fps] of [[960, 200, 15], [960, 128, 12], [840, 128, 12], [760, 96, 12], [680, 80, 10], [600, 64, 10]]) {
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', `${tmp}/%03d.png`, '-vf',
      `fps=${fps},scale=${w}:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=${colors}:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle`, out])
    const mb = statSync(out).size / 1048576
    if (mb < 4.5) { console.log(`${s.id.padEnd(16)} ${w} px, ${fps} fps, ${mb.toFixed(2)} MB`); break }
  }
  rmSync(tmp, { recursive: true, force: true })
}))
await stage.close()
