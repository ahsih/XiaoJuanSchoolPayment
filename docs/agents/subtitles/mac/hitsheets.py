"""Contact sheets of the new videos at seconds where scan hits cover on-screen text (one frame per run of
consecutive hit seconds). usage: hitsheets.py <scratchpad> <out dir> [hits file] [index ...]"""
import json, os, subprocess, sys
from collections import defaultdict
S, OD = sys.argv[1], sys.argv[2]; hf = sys.argv[3] if len(sys.argv) > 3 else f'{S}/scan/hits.jsonl'
only = {int(a) for a in sys.argv[4:]}
FF = f'{S}/ffmpeg-dl/ffmpeg'; FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'; A = 'xiaojuanschoolpayment.client/public/assets/'
os.makedirs(OD, exist_ok=True)
secs = defaultdict(set); video = {}
for l in open(hf):
    h = json.loads(l)
    if only and h['idx'] not in only: continue
    t, z = h['t'], h['z']; th = max(1, t[3] - t[1])
    cover = (min(t[2], z[2]) - max(t[0], z[0]) > 0) * max(0, min(t[3], z[3]) - max(t[1], z[1])) / th
    if cover < 0.35: continue
    secs[h['idx']].add(int(h['id'])); video[h['idx']] = h['video']
picks = []
for i in sorted(secs):
    run = []
    for s in sorted(secs[i]):
        if run and s - run[-1] > 2: picks.append((i, run[0], run[-1])); run = []
        run.append(s)
    if run: picks.append((i, run[0], run[-1]))
frames = []
for k, (i, a, b) in enumerate(picks):
    png = f'{OD}/f{k:04d}.png'
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{a + 0.2:.2f}', '-i', f'{S}/batch-out/video/{video[i]}', '-frames:v', '1',
                    '-vf', f"scale=480:270,drawbox=x=0:y=0:w=150:h=24:color=black@0.75:t=fill,drawtext=fontfile='{FONT}':text='{i}@{a}-{b}':fontcolor=yellow:fontsize=18:x=4:y=3",
                    png], stdin=subprocess.DEVNULL)
    frames.append(png)
open(f'{OD}/index.txt', 'w').write('\n'.join(f'{i}@{a}-{b}\t{video[i]}' for i, a, b in picks) + '\n')
for k in range(0, len(frames), 16):
    group = frames[k:k + 16]
    while len(group) < 16: group.append(group[-1])
    inputs = sum((['-i', g] for g in group), [])
    rows = ''.join(f"{''.join(f'[{r * 4 + c}]' for c in range(4))}hstack=4[r{r}];" for r in range(4))
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', *inputs, '-filter_complex', rows + '[r0][r1][r2][r3]vstack=4', f'{OD}/sheet-{k // 16 + 1:02d}.png'])
print(len(picks), 'runs,', (len(frames) + 15) // 16, 'sheets')
