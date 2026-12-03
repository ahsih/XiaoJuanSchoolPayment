"""Check that each burned video matches its current ASS: at the middle of every moved cue (and two others) render the
original + ASS and the burned frame, and count pixels that differ strongly. usage: verifyburn.py <scratchpad> idx..."""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
S = sys.argv[1]; idxs = [int(a) for a in sys.argv[2:]]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..')); FF = f'{S}/ffmpeg-dl/ffmpeg'; FONTS = f'{S}/pilot/fonts'
A = 'xiaojuanschoolpayment.client/public/assets/'
orig = {b['video']: b['orig'] for b in json.load(open(f'{S}/batch.json'))}
W, H = 320, 180
def grab(src, t, sub=''):
    return subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-ss', f'{t:.2f}', '-copyts', '-i', src, '-frames:v', '1', '-vf',
                           f'{sub}scale={W}:{H},format=gray', '-f', 'rawvideo', '-'], capture_output=True, stdin=subprocess.DEVNULL).stdout
def run(i):
    d = json.load(open(f'{S}/place/dec/{i:03d}.json')); v = A + d['video']
    work = f'{S}/verify-work/{i}'; os.makedirs(work, exist_ok=True); o = f'{work}/orig.mp4'
    with open(o, 'wb') as f: subprocess.run(['git', '-C', REPO, 'show', f'{orig[v]}:{v}'], stdout=f, check=True)
    esc = d['ass'].replace('\\', '\\\\').replace(':', '\\:').replace("'", "\\'")
    sub = f"subtitles=filename='{esc}':fontsdir='{FONTS}',"
    cs = d['cues']; ts = [(a + b) / 2 for a, b, *_ in d['moved']] + [sum(cs[len(cs) // 3]) / 2, sum(cs[2 * len(cs) // 3]) / 2]
    worst = []
    for t in ts:
        x, y = grab(o, t, sub), grab(f"{S}/batch-out/video/{d['video']}", t)
        if len(x) != W * H or len(y) != W * H: worst.append((t, -1)); continue
        lo = int(H * 0.3) * W
        bad = sum(1 for p, q in zip(x[lo:], y[lo:]) if abs(p - q) > 70)
        worst.append((round(t, 1), round(bad / (len(x) - lo) * 100, 2)))
    os.remove(o)
    return i, d['video'], max(w for _, w in worst), worst
with ThreadPoolExecutor(4) as ex:
    for i, v, mx, worst in ex.map(run, idxs):
        print(f'{i:3d} max {mx:5.2f}%  {v}  {worst if mx > 0.4 or mx < 0 else ""}', flush=True)
