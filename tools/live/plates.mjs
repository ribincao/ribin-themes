// The drawings some live scenes are painted over: a painting for Station 07, my older themes' art held still for the rest. A shader reads its still picture
// (`scene.sample`), so the picture is both what shows without a shader and the paper, cards and pixels the shader moves.
import { readFileSync } from 'node:fs'
import { corkboard, notebook } from '../paper.mjs'
import { y2kAutumn, y2kRiverside } from '../scenes3.mjs'

/** An animated scene at rest: no style sheet, and none of the pieces that only make sense in motion. */
const atRest = (svg, moving) => {
  let out = svg.replace(/<style>[\s\S]*?<\/style>/, '')
  for (const re of moving) out = out.replace(re, '')
  return out.replace(/ class="[^"]*"/g, '')
}
export const PLATES = {
  // A frame of the scene itself, traced by trace.mjs with --largest, over the room's own gradients.
  'liquid-chrome': () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="lc-room" gradientUnits="userSpaceOnUse" x1="0" y1="1050" x2="500" y2="0"><stop offset="0" stop-color="#f2d6ed"/><stop offset="1" stop-color="#b3d1f2"/></linearGradient><radialGradient id="lc-light" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="1" gradientTransform="translate(800 550) scale(900 790)"><stop offset="0" stop-color="#f6f9fe" stop-opacity=".82"/><stop offset=".3" stop-color="#f6f9fe" stop-opacity=".62"/><stop offset=".65" stop-color="#f6f9fe" stop-opacity=".22"/><stop offset="1" stop-color="#f6f9fe" stop-opacity="0"/></radialGradient><filter id="lc-soft" x="0" y="0" width="1" height="1"><feGaussianBlur stdDeviation="1.5"/></filter></defs><rect width="1600" height="1000" fill="url(#lc-room)"/><rect width="1600" height="1000" fill="url(#lc-light)"/><g filter="url(#lc-soft)">${readFileSync(new URL('./art/liquid-chrome.frag', import.meta.url), 'utf8').trim()}</g></svg>`,
  // Traced from a painting made for it, by trace.mjs.
  'station-07': () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">${readFileSync(new URL('./art/station-07.frag', import.meta.url), 'utf8').trim()}</svg>`,
  corkboard: () => atRest(corkboard(), [/<g class="ck-glint">.*?<\/g>/]),
  // The blink's closed eyes would lie over the open ones.
  // "turns" heads the count the shader keeps under it.
  notebook: () => atRest(notebook(), [/<g class="nb-blink"><g[\s\S]*?<\/g><\/g>/])
    .replace('</svg>', `<text x="242" y="648" font-size="19" fill="#4a4540" font-family="Noteworthy, 'Bradley Hand', 'Marker Felt', 'Comic Sans MS', cursive">turns</text></svg>`),
  'y2k-riverside': () => atRest(y2kRiverside(), [/<g class="rv-sh">.*?<\/g>/, /<circle class="rv-l\d"[^>]*\/>/g, /<path class="rv-w\d"[^>]*\/>/g]),
  'y2k-autumn': () => atRest(y2kAutumn(), [/<g class="at-sh">.*?<\/g>/, /<path class="at-f\d+"[^>]*\/>/g, /<rect class="at-door"[^>]*\/>/, /<circle class="at-halo"[^>]*\/>/]),
}
