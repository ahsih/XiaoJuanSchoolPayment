"""Preview placement decisions: render the planned ASS onto the original frame at each moved cue (and two cues of
a video whose base changed), tiled 4x4. usage: placesheets.py <scratchpad> <out dir> <index ...>"""
import json, os, subprocess, sys
S, OD = sys.argv[1], sys.argv[2]; idxs = [int(a) for a in sys.argv[3:]]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
FF = f'{S}/ffmpeg-dl/ffmpeg'; FONTS = f'{S}/pilot/fonts'; FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
A = 'xiaojuanschoolpayment.client/public/assets/'
orig = {b['video'][len(A):]: (b['orig'], b['video']) for b in json.load(open(f'{S}/batch.json'))}
os.makedirs(OD, exist_ok=True)
frames, index = [], []
for i in idxs:
    d = json.load(open(f'{S}/place/dec/{i:03d}.json'))
    shots = []
    only = os.environ.get('ONLY')
    if d['base'] != d['old'] and not only:
        cs = d['cues']; shots += [(cs[0], f"B{d['old']}>{d['base']}"), (cs[len(cs) // 2], f"B{d['old']}>{d['base']}")]
    shots += [((a, b), kind) for a, b, kind, why in d['moved'] if not only or kind == only]
    if not shots: continue
    o, v = orig[d['video']]
    tmp = f'{OD}/orig.mp4'
    with open(tmp, 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', f'{o}:{v}'], stdout=f, check=True)
    esc = d['ass'].replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
    for (a, b), kind in shots:
        t = a + (b - a) * (0.25 if kind == 'split' else 0.5)
        png = f'{OD}/f{len(frames):04d}.png'; label = f'{i}@{a:.0f} {kind}'
        subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{t:.2f}', '-copyts', '-i', tmp, '-frames:v', '1', '-vf',
                        f"subtitles=filename='{esc}':fontsdir='{FONTS}',scale=480:270,drawbox=x=0:y=0:w=170:h=24:color=black@0.75:t=fill,"
                        f"drawtext=fontfile='{FONT}':text='{label}':fontcolor=yellow:fontsize=17:x=4:y=3", png], stdin=subprocess.DEVNULL)
        frames.append(png); index.append(f'{label}\t{d["video"]}')
    os.remove(tmp)
open(f'{OD}/index.txt', 'w').write('\n'.join(index) + '\n')
for k in range(0, len(frames), 16):
    group = frames[k:k + 16]
    while len(group) < 16: group.append(group[-1])
    inputs = sum((['-i', g] for g in group), [])
    rows = ''.join(f"{''.join(f'[{r * 4 + c}]' for c in range(4))}hstack=4[r{r}];" for r in range(4))
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', *inputs, '-filter_complex', rows + '[r0][r1][r2][r3]vstack=4', f'{OD}/sheet-{k // 16 + 1:02d}.png'])
print(len(frames), 'frames,', (len(frames) + 15) // 16, 'sheets')
