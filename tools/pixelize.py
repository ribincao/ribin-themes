#!/usr/bin/env python3
"""Turn a pixel-art PNG into SVG colour blocks (no <image>, which the app refuses).

    python3 tools/pixelize.py <in.png> <out.frag> [--cols 256] [--colors 64] [--sky] [--vertical .64:.93] [--id rv]

Samples the picture onto a cols-wide grid (mode colour of each cell), quantises it to a
fixed palette, then merges equal runs into rectangles: one <path> per colour, in grid
units (viewBox 0 0 cols rows). The fragment's first line is "cols rows", the second "stars x,y ..."; build scenes
from it in tools/scenes3.mjs. Keep the result under ~110k chars so animation fits too.
"""
import sys, argparse
from collections import Counter
from PIL import Image

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--cols', type=int, default=256)
ap.add_argument('--colors', type=int, default=64)
ap.add_argument('--clean', type=int, default=2)
ap.add_argument('--sky', action='store_true')
ap.add_argument('--vertical', default='', help='band of rows as fractions, e.g. .64:.93')
ap.add_argument('--id', default='px')
a = ap.parse_args()

im = Image.open(a.src).convert('RGB')
W, H = im.size
cols = a.cols; rows = round(H * cols / W)
cw, ch = W / cols, H / rows
px = im.load()
grid = Image.new('RGB', (cols, rows))
g = grid.load()
for y in range(rows):
    for x in range(cols):
        # Mode of the inner part of the cell, so edges between art pixels don't blend.
        x0, x1 = int(x * cw + cw * .25), max(int(x * cw + cw * .75), int(x * cw + cw * .25) + 1)
        y0, y1 = int(y * ch + ch * .25), max(int(y * ch + ch * .75), int(y * ch + ch * .25) + 1)
        c = Counter(px[i, j] for i in range(x0, min(x1, W)) for j in range(y0, min(y1, H)))
        g[x, y] = c.most_common(1)[0][0]
q = grid.quantize(colors=a.colors, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
pal = q.getpalette()[: a.colors * 3]
idx = q.load()

# Clean isolated specks (a pixel unlike all 4 neighbours and not much brighter than them):
# dithering noise costs a run each and is barely visible at this size. Stars stay.
lum = lambda c: sum(pal[c * 3: c * 3 + 3])
for _ in range(a.clean):
    ch_ = []
    for y in range(1, rows - 1):
        for x in range(1, cols - 1):
            c = idx[x, y]; nb = [idx[x - 1, y], idx[x + 1, y], idx[x, y - 1], idx[x, y + 1]]
            if c in nb: continue
            m = Counter(nb).most_common(1)[0]
            if m[1] >= 2 and lum(c) < max(lum(n) for n in nb) + 150: ch_.append((x, y, m[0]))
    for x, y, c in ch_: idx[x, y] = c

# --sky: the sky (colours common along the top, flood-filled from the top edge) is not
# drawn pixel by pixel; it becomes a gradient sampled from the picture, and small bright
# specks inside it are returned as star positions so the scene can make them twinkle.
sky = set(); stars = []; stops = []
if a.sky:
    top = Counter(idx[x, y] for y in range(max(1, rows // 10)) for x in range(cols))
    area = sum(top.values())
    S = {c for c, k in top.items() if k > area * 0.01 and lum(c) < 330}
    todo = [(x, 0) for x in range(cols) if idx[x, 0] in S]
    sky = set(todo)
    while todo:
        x, y = todo.pop()
        for nx, ny in ((x + 1, y), (x - 1, y), (x, y + 1), (x, y - 1)):
            if 0 <= nx < cols and 0 <= ny < rows and (nx, ny) not in sky and idx[nx, ny] in S:
                sky.add((nx, ny)); todo.append((nx, ny))
    seen = set()
    for y in range(rows):
        for x in range(cols):
            if (x, y) in sky or (x, y) in seen: continue
            comp, todo, ok = [(x, y)], [(x, y)], True
            seen.add((x, y))
            while todo and ok:
                cx_, cy_ = todo.pop()
                for nx, ny in ((cx_ + 1, cy_), (cx_ - 1, cy_), (cx_, cy_ + 1), (cx_, cy_ - 1)):
                    if not (0 <= nx < cols and 0 <= ny < rows): ok = False; break
                    if (nx, ny) in sky or (nx, ny) in seen: continue
                    seen.add((nx, ny)); comp.append((nx, ny)); todo.append((nx, ny))
                    if len(comp) > 6: ok = False; break
            if ok:
                sky.update(comp)
                b = max(comp, key=lambda p: lum(idx[p]))
                if lum(idx[b]) > 450: stars.append(b)
    band = max(2, rows // 24)
    for y0 in range(0, rows, band):
        px_ = [grid.getpixel((x, y)) for y in range(y0, min(rows, y0 + band)) for x in range(cols) if (x, y) in sky]
        if len(px_) > cols // 4:
            stops.append((y0 + band / 2, '#%02x%02x%02x' % tuple(sum(p[i] for p in px_) // len(px_) for i in range(3))))

# Pixels become stroked runs, one path per colour: "m dx dy h len" relative to the end of
# the previous run (stroke-width 1 at y+.5 covers exactly one row). Rows inside --vertical
# (e.g. water with long vertical reflections) are encoded as column runs ("v len") instead.
v0, v1 = (round(float(f) * rows) for f in a.vertical.split(':')) if a.vertical else (0, 0)
runs = {}
for y in range(rows):
    if v0 <= y < v1: continue
    x = 0
    while x < cols:
        c = idx[x, y]; s0 = x
        while x < cols and idx[x, y] == c and (x, y) not in sky: x += 1
        if x == s0: x += 1; continue
        runs.setdefault(c, []).append(('h', s0, y + .5, x - s0))
for x in range(cols):
    y = v0
    while y < v1:
        c = idx[x, y]; s0 = y
        while y < v1 and idx[x, y] == c and (x, y) not in sky: y += 1
        if y == s0: y += 1; continue
        runs.setdefault(c, []).append(('v', x + .5, s0, y - s0))
hexc = lambda c: '#%02x%02x%02x' % tuple(pal[c * 3: c * 3 + 3])
out = [f'{cols} {rows}', 'stars ' + ' '.join(f'{x},{y}' for x, y in stars)]
if a.sky:
    out.append(f'<defs><linearGradient id="{a.id}-sky" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="{rows}">' +
               ''.join(f'<stop offset="{y / rows:.3f}" stop-color="{c}"/>' for y, c in stops) + '</linearGradient></defs>' +
               f'<rect width="{cols}" height="{rows}" fill="url(#{a.id}-sky)"/>')
    order = sorted(runs.items(), key=lambda kv: -len(kv[1]))
else:
    bg = max(runs, key=lambda c: sum(r[3] for r in runs[c]))
    out.append(f'<rect width="{cols}" height="{rows}" fill="{hexc(bg)}"/>')
    order = [kv for kv in sorted(runs.items(), key=lambda kv: -len(kv[1])) if kv[0] != bg]
out.append(f'<g fill="none" stroke-width="1.04" class="{a.id}-px">')
n = 0
for c, rs in order:
    d = []; cx, cy = 0, 0
    for k, x, y, w in rs:
        d.append(f'm{x - cx:g} {y - cy:g}{k}{w}')
        cx, cy = (x + w, y) if k == 'h' else (x, y + w)
    out.append(f'<path stroke="{hexc(c)}" d="M0 0{"".join(d).replace(" -", "-")}"/>'); n += len(rs)
out.append('</g>')
open(a.out, 'w').write('\n'.join(out))
print(f'{a.out}: {cols}x{rows}, {n} runs, {len(stars)} stars, {sum(map(len, out[2:]))} chars')
