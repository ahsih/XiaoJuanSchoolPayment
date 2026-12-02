"""Place each Chinese cue clear of the video's own text and write the ASS to burn.
plan.json: {"<index>": {"base": <MarginV for the whole video, optional>, "ignore": [regex, ...] (scene text such as
T-shirts, signs and books that the subtitles may cover), "maxh": <ignore boxes taller than this share of H>,
"fixed": [[from, to], ...] (cues left where they are), "windows": [[from, to], ...] (only cues overlapping these may move),
"all": true (every cue may move),
"manual": {"<cue start, 1 decimal>": {"mv": <MarginV>, "fs": <font size>, "split": true, "mv2": <MarginV of the second line when split>, "ml"/"mr": <MarginL/R>}}}}
For every cue, OCR boxes from the original frames shown during it (one per second, cached) are checked against the
subtitle block. A cue that touches text is moved to the nearest free MarginV in the lower half of the frame; if none,
a two-line cue is split into one-line cues; then a smaller font is tried; otherwise it stays and is reported.
usage: place.py <scratchpad> <plan.json> [--dry]"""
import json, math, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

S, PLAN = sys.argv[1], json.load(open(sys.argv[2])); DRY = '--dry' in sys.argv
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
FF = f'{S}/ffmpeg-dl/ffmpeg'; OCR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ocrfull')
A = 'xiaojuanschoolpayment.client/public/assets/'; OUT = f'{S}/batch-out'; PD = f'{S}/place'
os.makedirs(f'{PD}/ocr', exist_ok=True)
recs = [json.loads(l) for l in open(f'{OUT}/manifest.jsonl') if l.strip()]
recs = [r for r in recs if r['status'] == 'ok']
orig = {b['video']: b['orig'] for b in json.load(open(f'{S}/batch.json'))}

def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h) * 3600 + int(m) * 60 + float(s)
def ass_t(x): cs = int(round(x * 100)); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100); return f'{h}:{m:02}:{s:02}.{cs:02}'
def cjk(c): return ord(c) >= 0x2E80
def units(s): return sum(0.3 if c == ' ' else (1.0 if cjk(c) else 0.55) for c in s)
HEADER = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'burn_ass.py')).read().split('HEADER = """')[1].split('"""')[0]

def cues_of(r):
    rel = r['srt'][len('docs/agents/subtitles/'):]
    srt = open(f'{S}/rewrap/out/{rel}', encoding='utf-8').read()
    return [(ts(a), ts(b), t.strip().split('\n')) for a, b, t in
            re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.+?)(?:\n\n|\n*\Z)', srt, re.S)]

def ocr(i, r, cues):
    cache = f'{PD}/ocr/{i:03d}.jsonl'
    if os.path.exists(cache): return {int(o['id']): o for o in map(json.loads, open(cache))}
    d = f'{PD}/w{i:03d}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    v = r['video']
    with open(f'{d}/orig.mp4', 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', f'{orig[v]}:{v}'], stdout=f, check=True)
    sel = '+'.join(f'between(t,{math.floor(a)},{math.ceil(b)})' for a, b, _ in cues)
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-hwaccel', 'videotoolbox', '-i', f'{d}/orig.mp4', '-an', '-vf',
                    f"fps=1,select='{sel}',crop=iw:ih*0.7:0:ih*0.3,scale=960:-2", '-fps_mode', 'passthrough', '-frame_pts', '1',
                    '-q:v', '3', f'{d}/o_%06d.jpg'], check=True, stdin=subprocess.DEVNULL)
    out = subprocess.run([OCR, d], capture_output=True, text=True, check=True).stdout
    open(cache, 'w').write(out); shutil.rmtree(d, ignore_errors=True)
    return {int(o['id']): o for o in map(json.loads, out.splitlines())}

def plan_video(idx):
    p = PLAN[idx]; i = int(idx); r = recs[i - 1]; W, H = r['w'], r['h']
    base = p.get('base', r['margin']); maxu = r['maxu']
    ign = [re.compile(x, re.I) for x in p.get('ignore', [])]
    fixed = p.get('fixed', []); maxh = p.get('maxh', 1)
    cues = cues_of(r); frames = ocr(i, r, cues)
    k = 960 / W
    def boxes(a, b):
        out = []
        for s in range(math.floor(a), math.ceil(b) + 1):
            if s not in frames or (s < a - 0.6 or s > b + 0.6): continue
            for bx in frames[s]['boxes']:
                if any(g.search(bx['text']) for g in ign): continue
                x0, y0, x1, y1 = bx['b']
                if (y1 - y0) / k > maxh * H: continue   # giant logos and wall lettering are scene, not captions
                out.append((x0 / k, 0.3 * H + y0 / k, x1 / k, 0.3 * H + y1 / k, bx['text']))
        return out
    def block(mv, lines, fs):
        fpx = fs / 288 * H
        bottom = H - mv / 288 * H + 0.004 * H
        top = bottom - len(lines) * fpx * 0.997
        wid = max(units(l) for l in lines) * fpx + 0.014 * H
        return (W - wid) / 2, top, (W + wid) / 2, bottom
    def hits(mv, lines, fs, bx):
        x0, y0, x1, y1 = block(mv, lines, fs)
        return [b[4] for b in bx if b[0] - 0.012 * W < x1 and b[2] + 0.012 * W > x0 and b[1] - 0.012 * H < y1 and b[3] + 0.012 * H > y0]
    def search(lines, fs, bx, lo=0.55):   # the block's top stays below lo*H (lower part of the frame)
        fpx = fs / 288 * H
        mvmax = int((H + 0.004 * H - len(lines) * fpx - lo * H) * 288 / H)
        for mv in sorted(range(6, mvmax + 1), key=lambda m: (abs(m - base), m)):
            if not hits(mv, lines, fs, bx): return mv
        return None
    if base == 'auto':   # the MarginV that leaves the least cue time touching text, nearest the old one on ties
        cb = [(a, b, lines, boxes(a, b)) for a, b, lines in cues]
        def cost(m): return sum(b - a for a, b, lines, bx in cb if hits(m, lines, 23, bx))
        top2 = int((H + 0.004 * H - 2 * 23 / 288 * H - 0.48 * H) * 288 / H)
        base = min(range(6, top2 + 1), key=lambda m: (round(cost(m), 1), abs(m - r['margin'])))
    events, log, moved = [], [], []
    prev = None
    for a, b, lines in cues:
        bx = boxes(a, b)
        man = p.get('manual', {}).get(f'{a:.1f}')   # placed by hand after looking at the frames: {"mv", "fs", "split"}
        if man:
            fs = man.get('fs', 23); mv = man['mv']
            if man.get('split') and len(lines) == 2:
                tot = units(lines[0]) + units(lines[1]); cut = a + (b - a) * units(lines[0]) / tot
                events += [(a, cut, [lines[0]], mv, fs), (cut, b, [lines[1]], man.get('mv2', mv), fs)]
            else: events.append((a, b, lines, mv, fs, man.get('ml', 0), man.get('mr', 0)))   # ml/mr move the line sideways, clear of a corner sticker
            log.append(f'  {a:6.1f}-{b:6.1f} manual mv {mv} font {fs}{" split" if man.get("split") else ""}'); moved.append([a, b, 'manual', []]); prev = None; continue
        allowed = p.get('all') or any(a < t and b > f for f, t in p.get('windows', []))
        if not allowed or any(f <= a < t or f < b <= t for f, t in fixed) or not hits(base, lines, 23, bx):
            events.append((a, b, lines, base, 23)); prev = None; continue
        why = sorted(set(hits(base, lines, 23, bx)))
        mv = prev if prev is not None and not hits(prev, lines, 23, bx) else search(lines, 23, bx)
        prev = mv
        if mv is not None:
            events.append((a, b, lines, mv, 23)); log.append(f'  {a:6.1f}-{b:6.1f} mv {base}->{mv}  {why}'); moved.append([a, b, 'mv', why]); continue
        done = False
        for lo in (0.55, 0.45):   # first the lower part of the frame; only then up to 45% (above a high caption or name card)
            hi = '' if lo == 0.55 else ' high'
            if lo != 0.55:
                m = search(lines, 23, bx, lo)
                if m is not None:
                    events.append((a, b, lines, m, 23)); log.append(f'  {a:6.1f}-{b:6.1f} mv{hi} {base}->{m}  {why}'); moved.append([a, b, 'mv' + hi, why]); done = True; break
            if len(lines) == 2:   # one line per screen, each placed on its own
                tot = units(lines[0]) + units(lines[1]); cut = a + (b - a) * units(lines[0]) / tot
                parts = [(a, cut, [lines[0]]), (cut, b, [lines[1]])]
                mvs = [search(l, 23, boxes(x, y), lo) for x, y, l in parts]
                if all(m is not None for m in mvs):
                    for (x, y, l), m in zip(parts, mvs): events.append((x, y, l, m, 23))
                    log.append(f'  {a:6.1f}-{b:6.1f} split{hi} into 1-line cues mv {mvs}  {why}'); moved.append([a, b, 'split' + hi, why]); done = True; break
            for fs in (20, 18, 16):
                cap = maxu * 23 / fs
                one = lines[0] if len(lines) == 1 else lines[0] + ('' if cjk(lines[0][-1]) and cjk(lines[1][0]) else ' ') + lines[1]
                cand = [one] if units(one) <= cap else lines
                if max(units(l) for l in cand) > cap: continue
                m = search(cand, fs, bx, lo)
                if m is not None:
                    events.append((a, b, cand, m, fs)); log.append(f'  {a:6.1f}-{b:6.1f} font {fs}{hi} lines {len(cand)} mv {m}  {why}'); moved.append([a, b, f'font{fs}' + hi, why]); done = True; break
            if done: break
        if not done:
            events.append((a, b, lines, base, 23)); log.append(f'  {a:6.1f}-{b:6.1f} NO FREE PLACE, left at {base}  {why}'); moved.append([a, b, 'stuck', why])
    rel = r['srt'][len('docs/agents/subtitles/'):]
    os.makedirs(f'{PD}/dec', exist_ok=True)
    json.dump({'idx': i, 'video': r['video'][len(A):], 'old': r['margin'], 'base': base, 'moved': moved,
               'cues': [[a, b] for a, b, _ in cues], 'ass': f'{OUT}/ass/{rel[:-4]}.ass'}, open(f'{PD}/dec/{i:03d}.json', 'w'), ensure_ascii=False)
    if not DRY:
        ass = f'{OUT}/ass/{rel[:-4]}.ass'; os.makedirs(os.path.dirname(ass), exist_ok=True)
        with open(ass, 'w', encoding='utf-8') as f:
            f.write(HEADER.format(margin=base))
            for a, b, lines, mv, fs, *lr in events:
                tag = f'{{\\fs{fs}}}' if fs != 23 else ''
                text = tag + '\\N'.join(lines); ml, mr = lr or (0, 0)
                f.write(f"Dialogue: 0,{ass_t(a)},{ass_t(b)},Default,,{ml},{mr},{mv if mv != base else 0},,{text}\n")
    return i, r['video'][len(A):], base, r['margin'], log

with ThreadPoolExecutor(4) as ex:
    for i, v, base, old, log in ex.map(plan_video, list(PLAN)):
        print(f'#{i} {v} base {old}->{base}: {len(log)} cues changed'); print('\n'.join(log)) if log else None
