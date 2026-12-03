"""Re-burn larger Chinese subtitles into landscape school videos (user decision 2026-12-02).

For each video in batch.json: take the pre-subtitle original from git, measure where the current Chinese
subtitles sit (diff against the current file), break long cues into lines (wrap_srt.py, macOS word
boundaries), and burn Hiragino Sans GB bold 23 at the same bottom position. Output goes to OUT; the repo
is not touched. Resumable: videos already in the manifest are skipped.
usage: batch_burn.py <scratchpad>
"""
import json, os, subprocess, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure

S = sys.argv[1]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
FF = f'{S}/ffmpeg-dl/ffmpeg'
FONTS = f'{S}/pilot/fonts'
WRAP = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'wrap_srt.py')
A = 'xiaojuanschoolpayment.client/public/assets/'
OUT = f'{S}/batch-out'
WORK = f'{S}/batch-work'
FONT_SIZE = 23
os.makedirs(WORK, exist_ok=True)
manifest_path = f'{OUT}/manifest.jsonl'
os.makedirs(OUT, exist_ok=True)
done = set()
if os.path.exists(manifest_path):
    done = {json.loads(l)['video'] for l in open(manifest_path) if l.strip()}

def git_to(spec, path):
    with open(path, 'wb') as f:
        subprocess.run(['git', '-C', REPO, 'show', spec], stdout=f, check=True)

batch = json.load(open(f'{S}/batch.json'))
for n, r in enumerate(batch, 1):
    v = r['video']
    if v in done: continue
    t0 = time.time(); rel = v[len(A):]; w, h = r['w'], r['h']
    orig, cur, src = f'{WORK}/orig.mp4', f'{WORK}/cur.mp4', f'{WORK}/src.srt'
    git_to(f"{r['orig']}:{v}", orig); git_to(f'origin/main:{v}', cur); git_to(f"origin/main:{r['srt']}", src)
    m = measure.measure(FF, orig, cur, open(src, encoding='utf-8-sig').read(), h)
    ds = [x['d'] for x in m if 'd' in x]
    heights = [x['bottom'] - x['top'] + 1 for x in m if 'd' in x]
    rec = {'video': v, 'srt': r['srt'], 'w': w, 'h': h, 'measured': m}
    if not ds:
        rec['status'] = 'not found'
    else:
        d = min(ds); margin = max(4, round(d * 288 / h))
        maxu = round((w - 2 * 10 * w / 384) / (FONT_SIZE / 288 * h) - 0.6, 1)
        srt_out = f"{OUT}/srt/{r['srt'][len('docs/agents/subtitles/'):]}"
        os.makedirs(os.path.dirname(srt_out), exist_ok=True)
        wrap = subprocess.run(['python3', '-I', WRAP, src, srt_out, str(maxu)], capture_output=True, text=True).stdout.strip()
        vid_out = f'{OUT}/video/{rel}'; os.makedirs(os.path.dirname(vid_out), exist_ok=True)
        style = f'FontName=Hiragino Sans GB,FontSize={FONT_SIZE},Bold=1,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,BorderStyle=1,Outline=2,Shadow=0.6,MarginV={margin}'
        srt_esc = srt_out.replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
        p = subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-i', orig, '-vf',
                            f"subtitles=filename='{srt_esc}':fontsdir='{FONTS}':force_style='{style}'",
                            '-c:v', 'libx264', '-preset', 'medium', '-crf', '24', '-c:a', 'copy', '-movflags', '+faststart', vid_out],
                           capture_output=True, text=True, stdin=subprocess.DEVNULL)
        rec.update({'status': 'ok' if p.returncode == 0 else 'ffmpeg error: ' + p.stderr[-300:], 'd': d, 'margin': margin,
                    'old_line_height': min(heights), 'maxu': maxu, 'wrap': wrap,
                    'size_orig': os.path.getsize(orig), 'size_cur': os.path.getsize(cur),
                    'size_new': os.path.getsize(vid_out) if os.path.exists(vid_out) else 0})
    rec['secs'] = round(time.time() - t0, 1)
    with open(manifest_path, 'a') as f: f.write(json.dumps(rec, ensure_ascii=False) + '\n')
    print(f"[{n}/{len(batch)}] {rel}: {rec['status']} margin={rec.get('margin')} lineh={rec.get('old_line_height')} {rec['secs']}s", flush=True)
for p in (f'{WORK}/orig.mp4', f'{WORK}/cur.mp4', f'{WORK}/src.srt'):
    if os.path.exists(p): os.remove(p)
print('DONE', flush=True)
