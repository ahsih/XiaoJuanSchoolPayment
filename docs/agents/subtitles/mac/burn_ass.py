"""Re-burn selected videos with per-video and per-cue subtitle positions (fixes for covered on-screen text).
config.json: {"<index>": {"margin": <MarginV for the whole video, optional>,
                          "moves": [{"from": s, "to": s, "mv": <MarginV>} | {"from": s, "to": s, "top": <MarginV from top>}]}}
A move applies to every cue that overlaps [from, to]. Writes <rel>.ass next to the wrapped srt in batch-out/ass and the
video to batch-out/video. Style is the batch style; the ASS header matches FFmpeg's SRT conversion (384x288).
usage: burn_ass.py <scratchpad> <config.json>"""
import json, os, re, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

S, CFG = sys.argv[1], json.load(open(sys.argv[2]))
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
FF = f'{S}/ffmpeg-dl/ffmpeg'; FONTS = f'{S}/pilot/fonts'
A = 'xiaojuanschoolpayment.client/public/assets/'
OUT = f'{S}/batch-out'
recs = [json.loads(l) for l in open(f'{OUT}/manifest.jsonl') if l.strip()]
recs = [r for r in recs if r['status'] == 'ok']
orig = {b['video']: b['orig'] for b in json.load(open(f'{S}/batch.json'))}

def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h) * 3600 + int(m) * 60 + float(s)
def ass_t(x): cs = int(round(x * 100)); h, cs = divmod(cs, 360000); m, cs = divmod(cs, 6000); s, cs = divmod(cs, 100); return f'{h}:{m:02}:{s:02}.{cs:02}'

HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 384
PlayResY: 288
ScaledBorderAndShadow: yes
YCbCr Matrix: None

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,Hiragino Sans GB,23,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,1,0,0,0,100,100,0,0,1,2,0.6,2,10,10,{margin},0

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def run(idx):
    c = CFG[idx]; r = recs[int(idx) - 1]; v = r['video']; rel = r['srt'][len('docs/agents/subtitles/'):]
    margin = c.get('margin', r['margin'])
    srt = open(f'{S}/rewrap/out/{rel}', encoding='utf-8').read()
    cues = re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.+?)(?:\n\n|\n*\Z)', srt, re.S)
    lines = [HEADER.format(margin=margin)]
    for a, b, t in cues:
        a, b = ts(a), ts(b); mv, tag = 0, ''
        for m in c.get('moves', []):
            if a < m['to'] and b > m['from']:
                if 'top' in m: mv, tag = m['top'], r'{\an8}'
                else: mv, tag = m['mv'], ''
        lines.append(f"Dialogue: 0,{ass_t(a)},{ass_t(b)},Default,,0,0,{mv},,{tag}{t.strip().replace(chr(10), chr(92) + 'N')}\n")
    ass = f'{OUT}/ass/{rel[:-4]}.ass'; os.makedirs(os.path.dirname(ass), exist_ok=True)
    open(ass, 'w', encoding='utf-8').write(''.join(lines))
    work = f'{S}/burn-work/{idx}'; os.makedirs(work, exist_ok=True)
    with open(f'{work}/orig.mp4', 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', f'{orig[v]}:{v}'], stdout=f, check=True)
    vid = f"{OUT}/video/{v[len(A):]}"
    esc = ass.replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
    p = subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-i', f'{work}/orig.mp4', '-vf',
                        f"subtitles=filename='{esc}':fontsdir='{FONTS}'", '-c:v', 'libx264', '-preset', 'medium', '-crf', '24',
                        '-c:a', 'copy', '-movflags', '+faststart', vid], capture_output=True, text=True, stdin=subprocess.DEVNULL)
    os.remove(f'{work}/orig.mp4')
    return idx, v[len(A):], margin, len(c.get('moves', [])), p.returncode, p.stderr[-300:]

with ThreadPoolExecutor(3) as ex:
    for idx, v, margin, nm, rc, err in ex.map(run, list(CFG)):
        print(f'{idx} {v}: margin={margin} moves={nm} {"ok" if rc == 0 else "ERROR " + err}', flush=True)
print('DONE', flush=True)
