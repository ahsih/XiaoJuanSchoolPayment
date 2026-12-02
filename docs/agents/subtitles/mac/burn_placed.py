"""Burn the ASS files written by place.py into the pre-subtitle originals (same encode settings as the batch).
usage: burn_placed.py <scratchpad> <index ...>"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
S = sys.argv[1]; idxs = [int(a) for a in sys.argv[2:]]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
FF = f'{S}/ffmpeg-dl/ffmpeg'; FONTS = f'{S}/pilot/fonts'; OUT = f'{S}/batch-out'
A = 'xiaojuanschoolpayment.client/public/assets/'
orig = {b['video']: b['orig'] for b in json.load(open(f'{S}/batch.json'))}

def run(i):
    d = json.load(open(f'{S}/place/dec/{i:03d}.json')); v = A + d['video']
    work = f'{S}/burn-work/{i}'; os.makedirs(work, exist_ok=True)
    with open(f'{work}/orig.mp4', 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', f'{orig[v]}:{v}'], stdout=f, check=True)
    esc = d['ass'].replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
    p = subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-i', f'{work}/orig.mp4', '-vf', f"subtitles=filename='{esc}':fontsdir='{FONTS}'",
                        '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-c:a', 'copy', '-movflags', '+faststart', f"{OUT}/video/{d['video']}"],
                       capture_output=True, text=True, stdin=subprocess.DEVNULL)
    os.remove(f'{work}/orig.mp4')
    return i, d['video'], p.returncode, p.stderr[-300:]

with ThreadPoolExecutor(3) as ex:
    for i, v, rc, err in ex.map(run, idxs):
        print(f'{i} {v}: {"ok" if rc == 0 else "ERROR " + err}', flush=True)
print('DONE', flush=True)
