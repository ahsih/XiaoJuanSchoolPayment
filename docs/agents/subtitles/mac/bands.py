"""Where a video's own text sits in the lower part of the frame: for each 2%-of-height row band, the share of
subtitle seconds with OCR text there (centre 30-70% of the width = captions; sides = name tags, labels).
usage: bands.py <scratchpad> <index ...>"""
import json, sys
S = sys.argv[1]
recs = [json.loads(l) for l in open(f'{S}/batch-out/manifest.jsonl') if l.strip()]; recs = [r for r in recs if r['status'] == 'ok']
for i in map(int, sys.argv[2:]):
    r = recs[i - 1]; W, H = r['w'], r['h']; k = 960 / W
    fr = [json.loads(l) for l in open(f'{S}/place/ocr/{i:03d}.jsonl')]
    n = len(fr) or 1; cen = [0] * 50; side = [0] * 50
    for f in fr:
        rows_c, rows_s = set(), set()
        for b in f['boxes']:
            x0, y0, x1, y1 = b['b']; cx = (x0 + x1) / 2 / 960
            yb = int((0.3 + (y1 / k) / H) * 50)
            ya = int((0.3 + (y0 / k) / H) * 50)
            for y in range(max(0, ya), min(49, yb) + 1):
                (rows_c if 0.3 <= cx <= 0.7 and (x1 - x0) > 0.2 * 960 else rows_s).add(y)
        for y in rows_c: cen[y] += 1
        for y in rows_s: side[y] += 1
    print(f"#{i} {r['video'].split('assets/')[1]} margin={r['margin']} (bottom of Chinese at {100 - r['margin'] * 100 / 288:.0f}%) frames={n}")
    print('   y%  ' + ' '.join(f'{y*2:>3}' for y in range(30, 50)))
    print('   cap ' + ' '.join(f'{round(cen[y] * 100 / n):>3}' for y in range(30, 50)))
    print('   side' + ' '.join(f'{round(side[y] * 100 / n):>4}' if y == 30 else f'{round(side[y] * 100 / n):>3}' for y in range(30, 50)))
    # suggestion: rows (2% bands) with captions in at least 20% of frames, from 60% down
    cap_rows = [y for y in range(30, 50) if cen[y] * 100 / n >= 20]
    bot = 100 - r['margin'] * 100 / 288; top2 = bot - 15.6
    clash = [y for y in cap_rows if top2 - 1 <= y * 2 + 1 <= bot + 1]
    if clash:
        groups = []
        for y in cap_rows:
            if groups and y - groups[-1][-1] <= 1: groups[-1].append(y)
            else: groups.append([y])
        g = next(g for g in groups if any(y in clash for y in g))
        ctop, cbot = g[0] * 2, g[-1] * 2 + 2
        above = round((100 - (ctop - 1)) * 288 / 100); below = round((100 - (cbot + 1 + 15.6)) * 288 / 100)
        print(f'   captions {ctop}-{cbot}% clash: base above = {above}' + (f', below = {below}' if below >= 6 else ', no room below'))
