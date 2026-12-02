"""Scan re-burned videos for on-screen text covered by the new Chinese subtitles.
One frame per second inside every cue, from the original, the new and the old (current) video; overlap
(Vision OCR) reports text boxes that the new subtitle block intersects.
usage: scan.py <scratchpad> [index ...]   (indexes as in batch-sheets/index.txt; default all)"""
import json, os, re, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor

S = sys.argv[1]; only = {int(a) for a in sys.argv[2:]}
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
FF = f'{S}/ffmpeg-dl/ffmpeg'; OV = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'overlap')
A = 'xiaojuanschoolpayment.client/public/assets/'
OUT = f'{S}/batch-out'; SC = f'{S}/scan'; os.makedirs(SC, exist_ok=True)

def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h) * 3600 + int(m) * 60 + float(s)
recs = [json.loads(l) for l in open(f'{OUT}/manifest.jsonl') if l.strip()]
recs = [r for r in recs if r['status'] == 'ok']
orig = {b['video']: b['orig'] for b in json.load(open(f'{S}/batch.json'))}

def run(i, r):
    srt = f"{OUT}/srt/{r['srt'][len('docs/agents/subtitles/'):]}"
    cues = re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)', open(srt, encoding='utf-8').read())
    sel = '+'.join(f'between(t,{ts(a):.2f},{ts(b):.2f})' for a, b in cues)
    d = f'{SC}/w{i:03d}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    v = r['video']
    for spec, name in ((f"{orig[v]}:{v}", 'orig.mp4'), (f'origin/main:{v}', 'cur.mp4')):
        with open(f'{d}/{name}', 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', spec], stdout=f, check=True)
    srcs = {'o': f'{d}/orig.mp4', 'n': f"{OUT}/video/{v[len(A):]}", 'c': f'{d}/cur.mp4'}
    for k, p in srcs.items():
        subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-hwaccel', 'videotoolbox', '-i', p, '-an', '-vf',
                        f"fps=1,select='{sel}',crop=iw:ih*0.7:0:ih*0.3,scale=960:-2", '-fps_mode', 'passthrough',
                        '-frame_pts', '1', '-q:v', '3', f'{d}/{k}_%06d.jpg'], check=True, stdin=subprocess.DEVNULL)
    p = subprocess.run([OV, d], capture_output=True, text=True)
    hits = [dict(json.loads(l), idx=i, video=v[len(A):]) for l in p.stdout.splitlines() if l.strip()]
    shutil.rmtree(d, ignore_errors=True)
    return i, v[len(A):], hits, p.stderr.strip()

jobs = [(i, r) for i, r in enumerate(recs, 1) if not only or i in only]
out = open(f'{SC}/hits.jsonl', 'a')
with ThreadPoolExecutor(4) as ex:
    for i, v, hits, info in ex.map(lambda a: run(*a), jobs):
        for h in hits: out.write(json.dumps(h, ensure_ascii=False) + '\n')
        out.flush()
        print(f'{i} {v}: {len(hits)} hits ({info})', flush=True)
print('DONE', flush=True)
