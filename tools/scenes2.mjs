// Two illustrated scenes for ribin-themes: Taipei 101 fireworks and aurora over snowy
// peaks. Original vector drawings.
// Layout for a 1.6:1 window: the busy parts sit at x 230–415 and 1190–1510, beside the
// chat column (x ≈ 418–1182). Every id has a hyphen.

const W = 1600, H = 900
const r1 = (n) => Math.round(n * 10) / 10
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }
const REDUCED = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}'
const svgOpen = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">`

function stars(rnd, n, maxY, cls = 'tw') {
  let out = ''
  for (let i = 0; i < n; i++) {
    const c = i % 4 === 0 ? ` class="${cls}${i % 3}"` : ''
    out += `<circle cx="${r1(rnd() * W)}" cy="${r1(rnd() * maxY)}" r="${r1(0.6 + rnd() * 1.4)}" fill="#fff" opacity="${r1(0.4 + rnd() * 0.6)}"${c}/>`
  }
  return out
}
const twinkleCss = (p) => `@keyframes ${p}k{0%,100%{opacity:1}50%{opacity:.15}}.${p}0{animation:${p}k 3.1s ease-in-out infinite}.${p}1{animation:${p}k 4.7s ease-in-out infinite 1.2s}.${p}2{animation:${p}k 6.3s ease-in-out infinite 2.6s}`

// ------------------------------------------------------------- Taipei 101
export function taipei101() {
  const rnd = rng(101)
  // Skyline: buildings along the bottom, lit windows (some twinkle).
  let city = '', windows = ''
  for (let x = -20; x < W + 20;) {
    const w = 40 + Math.floor(rnd() * 70), h = 80 + Math.floor(rnd() * 170), y = H - h
    city += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#0b1026"/>`
    for (let wy = y + 10; wy < H - 8; wy += 14) for (let wx = x + 6; wx < x + w - 8; wx += 11) {
      if (rnd() > 0.28) continue
      windows += `<rect x="${wx}" y="${wy}" width="5" height="7" fill="${rnd() < 0.7 ? '#f6c86a' : '#8fd3ff'}" opacity="${r1(0.4 + rnd() * 0.5)}"${rnd() < 0.08 ? ` class="tp${Math.floor(rnd() * 3)}"` : ''}/>`
    }
    x += w + Math.floor(rnd() * 8)
  }
  // Taipei 101 on the right: base, 8 flared tiers, spire; edge lights.
  const tx = 1360, base = H - 120
  let tower = `<path d="M${tx - 46} ${H}V${base}h92V${H}z" fill="#0e1633"/>`
  for (let i = 0; i < 8; i++) {
    const y = base - (i + 1) * 46, wb = 34, wt = 44
    tower += `<path d="M${tx - wb} ${y + 46}L${tx - wt} ${y + 6}H${tx + wt}L${tx + wb} ${y + 46}Z" fill="#101a3d" stroke="#2c3f7a" stroke-width="1.5"/>`
    tower += `<path d="M${tx - wt + 4} ${y + 10}H${tx + wt - 4}" stroke="#7fe0c4" stroke-width="2" opacity=".75"/>`
  }
  const top = base - 8 * 46
  tower += `<path d="M${tx - 24} ${top + 6}h48l-6-34h-36z" fill="#101a3d" stroke="#2c3f7a" stroke-width="1.5"/><path d="M${tx} ${top - 28}V${top - 120}" stroke="#a8b6d8" stroke-width="3"/><circle cx="${tx}" cy="${top - 122}" r="4" fill="#ff5d5d" class="tp-beacon"/>`
  // Fireworks: bursts that bloom, sparkle and fade, staggered.
  const bursts = [[300, 150, '#ff6b8a', 0], [1250, 120, '#ffd166', 1.3], [800, 90, '#7fe0c4', 2.6], [1460, 260, '#b28dff', 3.4], [260, 330, '#7fc8ff', 4.2], [1080, 200, '#ff9f5a', 5.1]]
  let fw = '', css = ''
  bursts.forEach(([x, y, color, delay], b) => {
    let rays = ''
    const n = 22
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, r = 70 + (i % 3) * 10
      rays += `<path d="M${r1(x + Math.cos(a) * 12)} ${r1(y + Math.sin(a) * 12)}L${r1(x + Math.cos(a) * r)} ${r1(y + Math.sin(a) * r)}" stroke="${color}" stroke-width="2.4" stroke-linecap="round"/>` +
        `<circle cx="${r1(x + Math.cos(a) * (r + 8))}" cy="${r1(y + Math.sin(a) * (r + 8))}" r="2.6" fill="#fff8e1"/>`
    }
    css += `.tp-b${b}{animation:tp-bloom 6s ease-out infinite ${delay}s;transform-origin:${x}px ${y}px;opacity:0}`
    fw += `<g class="tp-b${b}" filter="url(#tp-glow)">${rays}<circle cx="${x}" cy="${y}" r="10" fill="${color}"/></g>`
  })
  css = '@keyframes tp-bloom{0%{transform:scale(.1);opacity:0}6%{opacity:1}30%{transform:scale(1);opacity:1}55%{transform:scale(1.08) translateY(14px);opacity:0}100%{opacity:0}}' + css +
    '@keyframes tp-blink{0%,100%{opacity:1}50%{opacity:.2}}.tp-beacon{animation:tp-blink 1.6s ease-in-out infinite}' + twinkleCss('tp') + REDUCED
  return svgOpen + `<defs><linearGradient id="tp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05071a"/><stop offset=".7" stop-color="#151c4a"/><stop offset="1" stop-color="#2a2453"/></linearGradient>` +
    `<radialGradient id="tp-haze" cx="85%" cy="70%" r="45%"><stop offset="0" stop-color="#ff9f5a" stop-opacity=".18"/><stop offset="1" stop-color="#ff9f5a" stop-opacity="0"/></radialGradient>` +
    `<filter id="tp-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
    `<style>${css}</style><rect width="${W}" height="${H}" fill="url(#tp-sky)"/><rect width="${W}" height="${H}" fill="url(#tp-haze)"/>` +
    stars(rnd, 120, 500, 'tp') + fw + city + windows + tower + `</svg>`
}
