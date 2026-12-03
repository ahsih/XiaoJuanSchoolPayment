"""Frames at idx@second, tiled 4x4: the original, or with --ass the planned .ass (place/dec), or with --final the burn as committed. usage: peek.py <scratchpad> <out dir> [--ass|--final] idx@t ..."""
import json, os, shutil, subprocess, sys
from collections import defaultdict
S, OD = sys.argv[1], sys.argv[2]; ASS = '--ass' in sys.argv; FINAL = '--final' in sys.argv; want = [a.split('@') for a in sys.argv[3:] if not a.startswith('--')]
plan = json.load(open(f'{S}/place/plan2.json'))
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')); FF = f'{S}/ffmpeg-dl/ffmpeg'; FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
A = 'xiaojuanschoolpayment.client/public/assets/'
recs = [json.loads(l) for l in open(f'{S}/batch-out/manifest.jsonl') if l.strip()]; recs = [r for r in recs if r['status'] == 'ok']
orig = {b['video']: b['orig'] for b in json.load(open(f'{S}/batch.json'))}
os.makedirs(OD, exist_ok=True); by = defaultdict(list)
for k, (i, t) in enumerate(want): by[int(i)].append((k, float(t)))
frames = {}
for i, ts in by.items():
    v = recs[i - 1]['video']; tmp = f'{OD}/o.mp4'
    sub = ''; ass = None
    if FINAL and str(i) not in plan: shutil.copyfile(f'{S}/batch-out/video/{v[len(A):]}', tmp)   # first-batch burn, final as it is
    else:
        with open(tmp, 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', f'{orig[v]}:{v}'], stdout=f, check=True)
        if FINAL: ass = os.path.join(REPO, recs[i - 1]['srt'][:-4] + '.ass')
        elif ASS: ass = json.load(open(f'{S}/place/dec/{i:03d}.json'))['ass']
    if ass and not os.path.exists(ass): ass = None; print('no ass for', i)
    if ass:
        esc = ass.replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
        sub = f"subtitles=filename='{esc}':fontsdir='{S}/pilot/fonts',"
    for k, t in ts:
        png = f'{OD}/p{k:03d}.png'
        subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{t}', '-copyts', '-i', tmp, '-frames:v', '1', '-vf',
                        f"{sub}scale=480:270,drawbox=x=0:y=0:w=110:h=24:color=black@0.75:t=fill,drawtext=fontfile='{FONT}':text='{i}@{t:g}':fontcolor=yellow:fontsize=18:x=4:y=3", png], stdin=subprocess.DEVNULL)
        frames[k] = png
    os.remove(tmp)
fl = [frames[k] for k in sorted(frames)]
for k in range(0, len(fl), 16):
    g = fl[k:k + 16]
    while len(g) < 16: g.append(g[-1])
    inputs = sum((['-i', x] for x in g), [])
    rows = ''.join(f"{''.join(f'[{r * 4 + c}]' for c in range(4))}hstack=4[r{r}];" for r in range(4))
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', *inputs, '-filter_complex', rows + '[r0][r1][r2][r3]vstack=4', f'{OD}/sheet-{k // 16 + 1:02d}.png'])
print(len(fl), 'frames')
