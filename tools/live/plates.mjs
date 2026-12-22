// The drawings some live scenes are painted over: my older themes' art, held still. A shader reads its still picture
// (`scene.sample`), so the picture is both what shows without a shader and the paper, cards and pixels the shader moves.
import { corkboard, notebook } from '../paper.mjs'
import { y2kAutumn, y2kRiverside } from '../scenes3.mjs'

/** An animated scene at rest: no style sheet, and none of the pieces that only make sense in motion. */
const atRest = (svg, moving) => {
  let out = svg.replace(/<style>[\s\S]*?<\/style>/, '')
  for (const re of moving) out = out.replace(re, '')
  return out.replace(/ class="[^"]*"/g, '')
}
export const PLATES = {
  corkboard: () => atRest(corkboard(), [/<g class="ck-glint">.*?<\/g>/]),
  // The blink's closed eyes would lie over the open ones.
  // "turns" heads the count the shader keeps under it.
  notebook: () => atRest(notebook(), [/<g class="nb-blink"><g[\s\S]*?<\/g><\/g>/])
    .replace('</svg>', `<text x="242" y="648" font-size="19" fill="#4a4540" font-family="Noteworthy, 'Bradley Hand', 'Marker Felt', 'Comic Sans MS', cursive">turns</text></svg>`),
  'y2k-riverside': () => atRest(y2kRiverside(), [/<g class="rv-sh">.*?<\/g>/, /<circle class="rv-l\d"[^>]*\/>/g, /<path class="rv-w\d"[^>]*\/>/g]),
  'y2k-autumn': () => atRest(y2kAutumn(), [/<g class="at-sh">.*?<\/g>/, /<path class="at-f\d+"[^>]*\/>/g, /<rect class="at-door"[^>]*\/>/, /<circle class="at-halo"[^>]*\/>/]),
}
