// Draws docs/live/card.jpg, the picture a link to the page shows when it is shared: Station 07 with the name over it.
//
//   node tools/live/card.mjs        (needs Google Chrome; see build.mjs)
import { writeFileSync } from 'node:fs'
import { SCENES, openPlayer, root } from './stage.mjs'

const stage = await openPlayer()
const scene = SCENES.find(s => s.id === 'station-07')
const page = await stage.scene(scene, 1200, 630)
await stage.run(page, { until: 14, ev: [[0, 'set', 'turns', 3], [9, 'set', 'busy', 1]] })
await page.evaluate(() => {
  const d = document.createElement('div')
  d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9;padding:34px 52px 38px;border-radius:26px;background:rgba(248,238,221,.9);color:#2a1f18;font-family:-apple-system,sans-serif;text-align:center;white-space:nowrap'
  d.innerHTML = '<div style="font-size:72px;line-height:1.1;font-weight:700;letter-spacing:-.025em">Ribin Themes</div><div style="font-size:29px;line-height:1.35;margin-top:12px;color:#514237">Live backdrops for the Claude desktop app</div>'
  document.body.append(d)
})
writeFileSync(`${root}/docs/live/card.jpg`, await page.screenshot({ type: 'jpeg', quality: 86, clip: { x: 0, y: 0, width: 1200, height: 630 } }))
await stage.close()
console.log('docs/live/card.jpg')
