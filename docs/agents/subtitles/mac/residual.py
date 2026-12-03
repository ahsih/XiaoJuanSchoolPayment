"""List cues of the final burn whose Chinese block still touches OCR text (after the plan's ignore lists).
Reads the final .ass (re-placed videos) or the .srt at the video's margin from the worktree.
usage: residual.py <scratchpad> <worktree>"""
import json, math, re, sys
S, WT = sys.argv[1], sys.argv[2]
A = 'xiaojuanschoolpayment.client/public/assets/'
recs = [json.loads(l) for l in open(f'{S}/batch-out/manifest.jsonl') if l.strip()]
plan = json.load(open(f'{S}/place/plan2.json'))
margins = json.load(open(f'{WT}/docs/agents/subtitles/large-margins.json'))
def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h) * 3600 + int(m) * 60 + float(s)
def cjk(c): return ord(c) >= 0x2E80
def units(s): return sum(0.3 if c == ' ' else (1.0 if cjk(c) else 0.55) for c in s)
for i, r in enumerate(recs, 1):
    try: frames = {int(o['id']): o for o in map(json.loads, open(f'{S}/place/ocr/{i:03d}.jsonl'))}
    except FileNotFoundError: continue
    v = r['video'][len(A):]
    if v not in margins: continue
    W, H = r['w'], r['h']; k = 960 / W; base = margins[v]; p = plan.get(str(i), {})
    ign = [re.compile(x, re.I) for x in p.get('ignore', [])]; maxh = p.get('maxh', 1)
    srt = WT + '/' + r['srt']; ev = []
    try:
        for l in open(srt[:-4] + '.ass', encoding='utf-8'):
            if not l.startswith('Dialogue:'): continue
            f = l.rstrip('\n').split(',', 9); text = f[9]; fs = 23
            m = re.match(r'\{\\fs(\d+)\}', text)
            if m: fs = int(m[1]); text = text[m.end():]
            ev.append((ts(f[1]), ts(f[2]), text.split('\\N'), int(f[7]) or base, fs, int(f[5]), int(f[6])))
    except FileNotFoundError:
        for a, b, t in re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.+?)(?:\n\n|\n*\Z)', open(srt, encoding='utf-8').read().replace('\r', ''), re.S):
            ev.append((ts(a), ts(b), t.strip().split('\n'), base, 23, 0, 0))
    out = []
    for a, b, lines, mv, fs, ml, mr in ev:
        fpx = fs / 288 * H; bottom = H - mv / 288 * H + 0.004 * H; top = bottom - len(lines) * fpx * 0.997
        wid = max(units(l) for l in lines) * fpx + 0.014 * H; cx = W * ((ml + 384 - mr) / 2 / 384)
        x0, x1 = cx - wid / 2, cx + wid / 2; hit = set()
        for s in range(math.floor(a), math.ceil(b) + 1):
            if s not in frames or s < a - 0.6 or s > b + 0.6: continue
            for bx in frames[s]['boxes']:
                if any(g.search(bx['text']) for g in ign): continue
                bx0, by0, bx1, by1 = bx['b']
                if (by1 - by0) / k > maxh * H: continue
                X0, Y0, X1, Y1 = bx0 / k, 0.3 * H + by0 / k, bx1 / k, 0.3 * H + by1 / k
                if X0 < x1 and X1 > x0 and (min(Y1, bottom) - max(Y0, top)) >= 0.35 * (Y1 - Y0): hit.add(bx['text'][:40])   # covers at least 35% of the text height, as in the scan
        if hit: out.append(f'   {a:6.1f}-{b:6.1f} mv{mv} {sorted(hit)[:6]}')
    if out: print(f'#{i} {v} ({len(out)} of {len(ev)} cues)'); print('\n'.join(out))
