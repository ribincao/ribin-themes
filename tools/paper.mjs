// Paper scenes for ribin-themes: a corkboard scrapbook and a lined notebook ("marginalia").
// Original drawings. Laid out for a 1.6:1 window: the app crops ~80 units off each side,
// the sidebar covers x < ~224 and the chat column runs x ≈ 418–1182, so the collage and
// doodles live at x 230–415 and 1190–1510. Handwriting uses fonts that ship with macOS.
// Every id has a hyphen (the app strips ids that match built-in web names).

const W = 1600, H = 900
const HAND = "Noteworthy, 'Bradley Hand', 'Marker Felt', 'Comic Sans MS', cursive"
const TYPE = "'American Typewriter', 'Courier New', monospace"
const r1 = (n) => Math.round(n * 10) / 10
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647) }

const text = (x, y, size, fill, s, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-family="${HAND}"${extra}>${s}</text>`
const tape = (x, y, w, h, rot, fill) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" opacity=".75" transform="rotate(${rot} ${x + w / 2} ${y + h / 2})"/>`
const pin = (x, y, fill) => `<circle cx="${x + 2}" cy="${y + 3}" r="7" fill="#000" opacity=".25"/><circle cx="${x}" cy="${y}" r="7" fill="${fill}"/><circle cx="${x - 2}" cy="${y - 2}" r="2.2" fill="#fff" opacity=".7"/>`

// A small cat face doodle (C++: cream face, grey-brown ears and mask, eyes closed or open).
function catFace(cx, cy, s, { closed = true, stroke = '#5b4636' } = {}) {
  const k = (v) => r1(v * s)
  return `<g transform="translate(${cx} ${cy})">` +
    `<path d="M${k(-26)} ${k(-8)}L${k(-22)} ${k(-34)}L${k(-8)} ${k(-20)}Z" fill="#9a7b66" stroke="${stroke}" stroke-width="2"/>` +
    `<path d="M${k(26)} ${k(-8)}L${k(22)} ${k(-34)}L${k(8)} ${k(-20)}Z" fill="#9a7b66" stroke="${stroke}" stroke-width="2"/>` +
    `<ellipse rx="${k(30)}" ry="${k(25)}" fill="#f4e9d6" stroke="${stroke}" stroke-width="2.2"/>` +
    `<ellipse cy="${k(6)}" rx="${k(17)}" ry="${k(13)}" fill="#b8988a" opacity=".8"/>` +
    (closed
      ? `<path d="M${k(-15)} ${k(-2)}q${k(5)} ${k(5)} ${k(10)} 0M${k(5)} ${k(-2)}q${k(5)} ${k(5)} ${k(10)} 0" stroke="${stroke}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : `<circle cx="${k(-10)}" cy="${k(-2)}" r="${k(3.5)}" fill="#3e7fd0"/><circle cx="${k(10)}" cy="${k(-2)}" r="${k(3.5)}" fill="#3e7fd0"/>`) +
    `<path d="M${k(-3)} ${k(7)}l${k(3)} ${k(3)} ${k(3)} ${k(-3)}" stroke="${stroke}" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<circle cx="${k(-20)}" cy="${k(10)}" r="${k(4)}" fill="#f2a6a0" opacity=".5"/><circle cx="${k(20)}" cy="${k(10)}" r="${k(4)}" fill="#f2a6a0" opacity=".5"/>` +
    `</g>`
}

// ------------------------------------------------------------------ corkboard
export function corkboard() {
  const rnd = rng(5)
  // A torn edge: a jagged vertical polyline at x, used for both sides of the centre sheet.
  const torn = (x, dir) => { let d = ''; for (let y = 0; y <= H; y += 14) d += `L${r1(x + dir * (rnd() * 9))} ${y}`; return d }
  const sheetL = 425, sheetR = 1175
  const sheet = `M${sheetL} 0${torn(sheetL, -1)}L${sheetR} ${H}${torn(sheetR, 1).replace(/L([\d.]+) (\d+)/g, (m, x, y) => m)}`
  // Build the right edge bottom-to-top so the path closes cleanly.
  let right = ''
  for (let y = H; y >= 0; y -= 14) right += `L${r1(sheetR + rnd() * 9)} ${y}`
  let left = ''
  for (let y = 0; y <= H; y += 14) left += `L${r1(sheetL - rnd() * 9)} ${y}`
  const sheetPath = `M${sheetL} 0${left}${right}Z`
  void sheet

  const css = [
    '@keyframes ck-sway{0%,100%{transform:rotate(-1.4deg)}50%{transform:rotate(1.4deg)}}',
    '.ck-sway-a{animation:ck-sway 7s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 0}',
    '.ck-sway-b{animation:ck-sway 9s ease-in-out infinite 1.5s;transform-box:fill-box;transform-origin:50% 0}',
    '.ck-sway-c{animation:ck-sway 11s ease-in-out infinite 3s;transform-box:fill-box;transform-origin:50% 0}',
    '@keyframes ck-leaf{0%,100%{transform:rotate(-3deg)}50%{transform:rotate(4deg)}}',
    '.ck-leaf{animation:ck-leaf 6s ease-in-out infinite;transform-box:fill-box;transform-origin:100% 100%}',
    '@keyframes ck-glint{0%,90%,100%{opacity:0}94%{opacity:.9}}',
    '.ck-glint{animation:ck-glint 5s ease-in-out infinite}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('')

  // Left column (x 230–415).
  const graph = `<g transform="rotate(-3 320 150)"><rect x="235" y="70" width="175" height="165" fill="#f8f8f4" filter="url(#ck-shadow)"/>` +
    `<rect x="235" y="70" width="175" height="165" fill="url(#ck-grid)"/>` +
    catFace(322, 150, 0.95, { closed: false, stroke: '#4a5a7a' }).replace(/fill="#[0-9a-f]{6}"/g, 'fill="none"').replace(/stroke="#4a5a7a"/g, 'stroke="#4a5a7a"') +
    `<path d="M255 215h135M255 211v8M390 211v8" stroke="#4a5a7a" stroke-width="1.5"/>` +
    text(300, 230, 13, '#4a5a7a', '6 cm') + text(250, 95, 15, '#4a5a7a', 'study no. 1') + `</g>` +
    tape(300, 58, 60, 18, -8, '#9fd3c7')
  const polaroidNight = `<g class="ck-sway-a"><g transform="rotate(4 330 360)"><rect x="255" y="285" width="150" height="170" fill="#fbfaf6" filter="url(#ck-shadow)"/>` +
    `<rect x="265" y="295" width="130" height="115" fill="#1b2752"/>` +
    `<circle cx="365" cy="320" r="11" fill="#f5e7b5"/><circle cx="370" cy="316" r="10" fill="#1b2752"/>` +
    `<path d="M265 380q16-8 32 0t32 0 32 0 34 0v30h-130z" fill="#2b3f78"/><path d="M265 392q16-6 32 0t32 0 32 0 34 0" stroke="#7fa3d8" stroke-width="1.5" fill="none"/>` +
    [0, 1, 2, 3, 4].map((i) => `<circle cx="${280 + i * 23}" cy="${305 + (i % 2) * 18}" r="1.4" fill="#fff"/>`).join('') +
    text(290, 440, 17, '#3d4f8a', 'by night') + `</g>` + pin(330, 290, '#d9423b') + `</g>`
  const checklist = `<g class="ck-sway-b"><g transform="rotate(-2 320 560)"><rect x="240" y="500" width="175" height="120" fill="#fdfcf8" filter="url(#ck-shadow)"/>` +
    [0, 1, 2, 3].map((i) => `<path d="M240 ${538 + i * 22}h175" stroke="#b9cbe0" stroke-width="1"/>`).join('') +
    `<path d="M240 520h175" stroke="#e58a8a" stroke-width="1.5"/>` + text(250, 516, 18, '#3d4f8a', 'my day') +
    ['read the code', 'write it down', 'nap with C++'].map((t, i) => `<rect x="250" y="${541 + i * 22}" width="11" height="11" fill="none" stroke="#3d4f8a" stroke-width="1.4"/>` + (i < 2 ? `<path d="M251 ${546 + i * 22}l4 4 8-9" stroke="#c43c3c" stroke-width="2" fill="none"/>` : '') + text(268, 551 + i * 22, 14, '#3d4f8a', t)).join('') +
    `</g>` + pin(328, 500, '#2f6fd6') + `</g>`
  const leaf = `<g class="ck-leaf"><path d="M240 760q60-30 160-80" stroke="#4f7a3a" stroke-width="3" fill="none"/>` +
    [0, 1, 2, 3, 4, 5, 6].map((i) => { const x = 255 + i * 21, y = 752 - i * 10.5; return `<ellipse cx="${x}" cy="${y - 9}" rx="12" ry="4.5" fill="#5f9446" transform="rotate(-50 ${x} ${y - 9})"/><ellipse cx="${x + 6}" cy="${y + 6}" rx="12" ry="4.5" fill="#6aa34f" transform="rotate(35 ${x + 6} ${y + 6})"/>` }).join('') + `</g>`

  // Right column (x 1190–1510).
  const today = `<g class="ck-sway-c"><g transform="rotate(-3 1330 130)"><rect x="1225" y="70" width="190" height="125" fill="#fffef9" filter="url(#ck-shadow)"/>` +
    [0, 1, 2].map((i) => `<path d="M1225 ${128 + i * 24}h190" stroke="#b9cbe0"/>`).join('') + `<path d="M1240 108h120" stroke="#e05c4f" stroke-width="2"/>` +
    text(1240, 102, 22, '#33415e', 'today') + text(1240, 148, 16, '#3d4f8a', 'ship a theme,') + text(1240, 172, 16, '#3d4f8a', 'then make tea') + `</g>` + pin(1330, 72, '#f2b632') + `</g>`
  const polaroidCat = `<g class="ck-sway-a"><g transform="rotate(-4 1320 330)"><rect x="1235" y="235" width="175" height="200" fill="#fbfaf6" filter="url(#ck-shadow)"/>` +
    `<rect x="1247" y="247" width="151" height="145" fill="#26356b"/>` +
    [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${1260 + i * 25}" cy="${262 + (i % 3) * 14}" r="1.5" fill="#fff" opacity=".8"/>`).join('') +
    catFace(1322, 335, 1.25, { closed: true }) + text(1262, 420, 18, '#3d4f8a', 'C++, asleep') + `</g>` + tape(1290, 225, 70, 20, 4, '#f3a7b5') + `</g>`
  const ticket = `<g transform="rotate(-6 1350 520)"><path d="M1215 480h260v30a12 12 0 0 0 0 24v30h-260v-30a12 12 0 0 0 0-24z" fill="#e96f55" filter="url(#ck-shadow)"/>` +
    `<path d="M1430 480v84" stroke="#fbe1d6" stroke-width="2" stroke-dasharray="5 5"/>` +
    `<text x="1232" y="503" font-size="12" fill="#fde8de" font-family="${TYPE}">ADMIT ONE</text>` + text(1232, 538, 26, '#fff4ec', 'C++ cinema') +
    `<text x="1232" y="556" font-size="11" fill="#fde8de" font-family="${TYPE}">row 1 · seat 1</text>` +
    `<text x="1445" y="545" font-size="12" fill="#fde8de" font-family="${TYPE}" transform="rotate(-90 1445 545)">No. 042</text></g>` + pin(1300, 486, '#d9423b')
  const stamp = (x, y, bg, art, label) => `<g filter="url(#ck-shadow)"><rect x="${x}" y="${y}" width="92" height="108" fill="#fff9ef"/>` +
    `<rect x="${x}" y="${y}" width="92" height="108" fill="none" stroke="#fff9ef" stroke-width="6" stroke-dasharray="3 4"/>` +
    `<rect x="${x + 8}" y="${y + 8}" width="76" height="80" fill="${bg}"/>${art}` +
    `<text x="${x + 46}" y="${y + 101}" font-size="10" fill="#7a5a48" text-anchor="middle" font-family="${TYPE}">${label}</text></g>`
  const t101 = (x, y) => `<path d="M${x + 46} ${y + 14}v8M${x + 40} ${y + 84}l4-58h4l4 58z" stroke="#1d3557" stroke-width="2" fill="#1d3557"/>` + [0, 1, 2, 3, 4].map((i) => `<path d="M${x + 36 + i * 0.6} ${y + 34 + i * 10}h${20 - i * 1.2}" stroke="#1d3557" stroke-width="3"/>`).join('')
  const boba = (x, y) => `<path d="M${x + 30} ${y + 26}h32l-5 56h-22z" fill="#f4e3c9" stroke="#7a5a48" stroke-width="2"/><path d="M${x + 49} ${y + 14}l-3 14" stroke="#e05c4f" stroke-width="4"/>` + [0, 1, 2, 3, 4].map((i) => `<circle cx="${x + 38 + (i % 3) * 7}" cy="${y + 70 + Math.floor(i / 3) * 6}" r="3" fill="#4b2e24"/>`).join('')
  const stamps = `<g transform="rotate(3 1360 690)">` +
    stamp(1240, 620, '#a9d3e8', t101(1240, 620), 'TAIPEI 101') +
    stamp(1345, 620, '#f6c9a8', boba(1345, 620), 'BUBBLE TEA') +
    stamp(1240, 738, '#c8e0b0', catFace(1286, 680 + 100, 0.7, { closed: false }), 'C++ · 2026') +
    stamp(1345, 738, '#f3d36b', `<circle cx="${1391}" cy="${780}" r="18" fill="#e9893b"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return `<path d="M${r1(1391 + Math.cos(a) * 24)} ${r1(780 + Math.sin(a) * 24)}l${r1(Math.cos(a) * 9)} ${r1(Math.sin(a) * 9)}" stroke="#e9893b" stroke-width="3"/>` }).join(''), 'SUNNY DAY') + `</g>`
  const glint = `<g class="ck-glint"><path d="M1328 66l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="#fff"/></g>`
  // Red string between the pins (left column, then right column).
  const string = `<path d="M330 290L328 500" stroke="#b3261e" stroke-width="1.6" fill="none"/><path d="M1330 72L1300 486" stroke="#b3261e" stroke-width="1.6" fill="none"/>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>` +
    `<pattern id="ck-cork" width="90" height="90" patternUnits="userSpaceOnUse"><rect width="90" height="90" fill="#a67b51"/>` +
    Array.from({ length: 34 }, () => `<circle cx="${r1(rnd() * 90)}" cy="${r1(rnd() * 90)}" r="${r1(0.8 + rnd() * 2)}" fill="${rnd() < 0.5 ? '#8d6440' : '#c09468'}" opacity=".7"/>`).join('') + `</pattern>` +
    `<pattern id="ck-grid" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M12 0H0V12" fill="none" stroke="#a8bfe0" stroke-width=".7"/></pattern>` +
    `<pattern id="ck-paper" width="160" height="160" patternUnits="userSpaceOnUse"><rect width="160" height="160" fill="#efe6d2"/>` +
    Array.from({ length: 16 }, () => `<circle cx="${r1(rnd() * 160)}" cy="${r1(rnd() * 160)}" r="${r1(0.6 + rnd())}" fill="#d9ccb0" opacity=".6"/>`).join('') + `</pattern>` +
    `<filter id="ck-shadow" x="-10%" y="-10%" width="125%" height="130%"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#2b1a0c" flood-opacity=".35"/></filter>` +
    `</defs><style>${css}</style>` +
    `<rect width="${W}" height="${H}" fill="url(#ck-cork)"/>` +
    `<path d="${sheetPath}" fill="url(#ck-paper)" filter="url(#ck-shadow)"/>` +
    tape(sheetL - 20, 30, 80, 24, -20, '#e7d9a8') + tape(sheetR - 60, 30, 80, 24, 18, '#e7d9a8') +
    graph + string + polaroidNight + checklist + leaf + today + glint + polaroidCat + ticket + stamps + `</svg>`
}

// ------------------------------------------------------------------- notebook
export function notebook() {
  const css = [
    '@keyframes nb-blink{0%,92%,100%{opacity:0}94%,98%{opacity:1}}',
    '.nb-blink{animation:nb-blink 5s linear infinite}',
    '@keyframes nb-plane{0%,100%{transform:translate(0,0) rotate(-4deg)}50%{transform:translate(10px,-12px) rotate(3deg)}}',
    '.nb-plane{animation:nb-plane 6s ease-in-out infinite;transform-box:fill-box;transform-origin:center}',
    '@keyframes nb-tw{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.35;transform:scale(.8)}}',
    '.nb-star{animation:nb-tw 3.4s ease-in-out infinite;transform-box:fill-box;transform-origin:center}',
    '@keyframes nb-sway{0%,100%{transform:rotate(-1.5deg)}50%{transform:rotate(1.5deg)}}',
    '.nb-note{animation:nb-sway 8s ease-in-out infinite;transform-box:fill-box;transform-origin:50% 0}',
    '@media (prefers-reduced-motion:reduce){*{animation:none!important}}',
  ].join('')
  const lines = Array.from({ length: 30 }, (_, i) => `<path d="M0 ${96 + i * 28}H${W}" stroke="#bcd0e6" stroke-width="1.2"/>`).join('')
  const holes = [190, 450, 710].map((y) => `<circle cx="298" cy="${y}" r="15" fill="#3b3631"/><circle cx="296" cy="${y - 2}" r="13" fill="#2a2622"/><circle cx="292" cy="${y - 6}" r="4" fill="#5a534c" opacity=".7"/>`).join('')
  const margin = `<path d="M392 0V${H}" stroke="#e58a8a" stroke-width="2"/><path d="M398 0V${H}" stroke="#eeb0b0" stroke-width="1"/>`
  const column = `<path d="M1190 20V${H - 20}" stroke="#8d8f96" stroke-width="1.4" opacity=".8"/>`
  // Right column: date, taped sticky square with C++ (blinks), tallies, to-do sticky note.
  const sticky = `<g class="nb-note"><rect x="1255" y="85" width="190" height="180" fill="#fffef6" filter="url(#nb-shadow)"/>` +
    tape(1315, 72, 70, 20, -3, '#d8c08a') +
    catFace(1350, 170, 1.35, { closed: false }) +
    `<g class="nb-blink">${catFace(1350, 170, 1.35, { closed: true })}</g>` +
    text(1322, 248, 20, '#4a4540', 'C++') + `</g>`
  const date = text(1262, 52, 22, '#55504a', "today's page")
  const caption = text(1268, 300, 20, '#55504a', 'is keeping watch')
  const tally = (y, label, n) => text(1210, y, 19, '#4a4540', label) + Array.from({ length: n }, (_, i) => `<path d="M${1300 + i * 8} ${y - 15}l-3 18" stroke="#c4473a" stroke-width="2.2" stroke-linecap="round"/>`).join('') +
    (n >= 5 ? `<path d="M1294 ${y - 6}l38 -6" stroke="#c4473a" stroke-width="2.2"/>` : '')
  const tallies = text(1210, 352, 20, '#55504a', 'this page') + `<path d="M1300 346q20-8 40 0t40 0 40 0" stroke="#8d8f96" stroke-width="1.5" fill="none"/>` +
    tally(386, 'ideas', 5) + tally(414, 'coffee', 3) + tally(442, 'naps', 1)
  const todo = `<g transform="rotate(1.2 1340 560)"><rect x="1210" y="478" width="260" height="170" fill="#f6d5d5" filter="url(#nb-shadow)"/>` +
    `<rect x="1300" y="466" width="70" height="20" fill="#f3a7b5" opacity=".75"/>` +
    text(1228, 512, 22, '#c4473a', 'to do') +
    ['make two themes', 'commit them', 'nap with C++'].map((t, i) => `<rect x="1230" y="${528 + i * 32}" width="13" height="13" fill="none" stroke="#5a5048" stroke-width="1.5"/>` + (i < 2 ? `<path d="M1232 ${534 + i * 32}l4 4 9-10" stroke="#3f7d4a" stroke-width="2.2" fill="none"/>` : '') + text(1252, 540 + i * 32, 17, '#4a4540', t)).join('') + `</g>`
  // Left margin doodles: a paper plane that bobs, a twinkling star, a spiral, a tiny sun.
  const plane = `<g class="nb-plane"><path d="M245 300l120-35-75 80-12-30z" fill="none" stroke="#3a5ea8" stroke-width="2.2" stroke-linejoin="round"/><path d="M278 315l87-50" stroke="#3a5ea8" stroke-width="1.6"/>` +
    `<path d="M230 330q-20 10-5 25t-10 30" stroke="#3a5ea8" stroke-width="1.4" fill="none" stroke-dasharray="4 5"/></g>`
  const star = `<g class="nb-star"><path d="M330 560l8 18 20 2-15 13 5 20-18-11-18 11 5-20-15-13 20-2z" fill="#f2c94c" stroke="#b8860b" stroke-width="1.6"/></g>`
  const spiral = `<path d="M300 840m0 0a6 6 0 1 1 6 6a12 12 0 1 1-12-12a18 18 0 1 1 18 18" stroke="#7a6f66" stroke-width="1.8" fill="none"/>`
  const sun = `<circle cx="345" cy="110" r="14" fill="none" stroke="#e08a2e" stroke-width="2.2"/>` + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return `<path d="M${r1(345 + Math.cos(a) * 20)} ${r1(110 + Math.sin(a) * 20)}l${r1(Math.cos(a) * 8)} ${r1(Math.sin(a) * 8)}" stroke="#e08a2e" stroke-width="2" stroke-linecap="round"/>` }).join('')
  // A pencil lying in the right column.
  const pencil = `<g transform="rotate(-4 1340 770)"><path d="M1225 760h200v22h-200z" fill="#f4c542" stroke="#8a6a18" stroke-width="1.5"/><path d="M1225 760l-24 11 24 11z" fill="#f0d6a8" stroke="#8a6a18" stroke-width="1.5"/><path d="M1201 771l8-4v8z" fill="#3a3530"/>` +
    `<rect x="1425" y="760" width="16" height="22" fill="#b9b9c0"/><rect x="1441" y="760" width="14" height="22" rx="4" fill="#ee8f97"/></g>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice"><defs>` +
    `<pattern id="nb-grain" width="140" height="140" patternUnits="userSpaceOnUse"><rect width="140" height="140" fill="#f6f4ee"/>` +
    Array.from({ length: 18 }, (_, i) => `<circle cx="${(i * 37) % 140}" cy="${(i * 53) % 140}" r=".9" fill="#e2ddd2"/>`).join('') + `</pattern>` +
    `<filter id="nb-shadow" x="-10%" y="-10%" width="125%" height="130%"><feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-color="#5a4a3a" flood-opacity=".25"/></filter>` +
    `</defs><style>${css}</style>` +
    `<rect width="${W}" height="${H}" fill="url(#nb-grain)"/>` + lines + margin + column + holes +
    sun + plane + star + spiral + date + sticky + caption + tallies + todo + pencil + `</svg>`
}
