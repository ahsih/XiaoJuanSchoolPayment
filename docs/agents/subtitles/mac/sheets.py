"""Contact sheets for checking re-burned subtitles: 2 frames per video (the two longest cues), 4x4 per sheet,
each frame numbered as <video index>.<frame>. usage: sheets.py <scratchpad> [first_index]"""
import json, os, re, subprocess, sys
S = sys.argv[1]; first = int(sys.argv[2]) if len(sys.argv) > 2 else 1
FF = f'{S}/ffmpeg-dl/ffmpeg'; OUT = f'{S}/batch-out'; SH = f'{S}/batch-sheets'; os.makedirs(SH, exist_ok=True)
FONT = '/System/Library/Fonts/Hiragino Sans GB.ttc'
A = 'xiaojuanschoolpayment.client/public/assets/'
def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h)*3600 + int(m)*60 + float(s)
recs = [json.loads(l) for l in open(f'{OUT}/manifest.jsonl') if l.strip()]
recs = [r for r in recs if r['status'] == 'ok']
index = []
frames = []
for i, r in enumerate(recs, 1):
    if i < first: continue
    srt = f"{OUT}/srt/{r['srt'][len('docs/agents/subtitles/'):]}"
    cues = re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.+?)(?:\n\n|\n*\Z)', open(srt, encoding='utf-8').read(), re.S)
    cues = sorted(cues, key=lambda c: -len(c[2]))[:2]
    for j, (a, b, _) in enumerate(cues, 1):
        png = f'{SH}/f{i:03d}-{j}.png'
        t = (ts(a) + ts(b)) / 2
        subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{t:.2f}', '-i', f"{OUT}/video/{r['video'][len(A):]}", '-frames:v', '1',
                        '-vf', f"scale=480:270,drawbox=x=0:y=0:w=62:h=26:color=black@0.75:t=fill,drawtext=fontfile='{FONT}':text='{i}.{j}':fontcolor=yellow:fontsize=20:x=5:y=3",
                        png], stdin=subprocess.DEVNULL)
        frames.append(png)
    index.append(f"{i}\t{r['video'][len(A):]}\tmargin={r['margin']}\toldline={r['old_line_height']}")
open(f'{SH}/index.txt', 'w').write('\n'.join(index) + '\n')
for k in range(0, len(frames), 16):
    group = frames[k:k + 16]
    while len(group) < 16: group.append(group[-1])
    inputs = sum((['-i', g] for g in group), [])
    rows = ''.join(f"{''.join(f'[{r * 4 + c}]' for c in range(4))}hstack=4[r{r}];" for r in range(4))
    subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', *inputs, '-filter_complex', rows + '[r0][r1][r2][r3]vstack=4', f'{SH}/sheet-{k // 16 + 1:02d}.png'])
print(len(index), 'videos,', len(frames), 'frames,', (len(frames) + 15) // 16, 'sheets')
