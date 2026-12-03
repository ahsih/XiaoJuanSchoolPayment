"""Find where burned-in subtitles sit: diff a subtitled video against its original at cue times.
Returns the distance (px) from the frame bottom to the lowest text row, per cue."""
import subprocess, re, statistics, sys
FF = sys.argv[0].rsplit('/', 2)[0] + '/ffmpeg-dl/ffmpeg' if False else None
def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h)*3600 + int(m)*60 + float(s)
def cues(srt_text):
    return [(ts(a), ts(b), t.strip()) for a, b, t in re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.+?)(?:\n\n|\n*\Z)', srt_text.replace('\r', ''), re.S)]
def profile(ff, a, b, t, h):
    cmd = [ff, '-hide_banner', '-loglevel', 'error', '-ss', f'{t:.3f}', '-i', a, '-ss', f'{t:.3f}', '-i', b, '-filter_complex',
           '[0:v]format=gray[x];[1:v]format=gray[y];[x][y]blend=all_mode=difference,scale=1:ih:flags=area', '-frames:v', '1', '-f', 'rawvideo', '-']
    out = subprocess.run(cmd, capture_output=True).stdout
    return list(out[:h]) if len(out) >= h else None
def bands(p, h):
    base = statistics.median(p); thr = max(base + 5, base * 3)
    rows = [i for i, v in enumerate(p) if v > thr]
    out, start = [], None
    for i in range(h + 1):
        on = i < h and p[i] > thr
        if on and start is None: start = i
        if not on and start is not None:
            if i - start >= max(4, h // 90): out.append((start, i - 1, max(p[start:i])))
            start = None
    # merge bands closer than h/60 (two lines of one cue, gaps between glyph rows)
    merged = []
    for b in out:
        if merged and b[0] - merged[-1][1] <= h // 60: merged[-1] = (merged[-1][0], b[1], max(merged[-1][2], b[2]))
        else: merged.append(b)
    return merged
def measure(ff, orig, cur, srt_text, h, n=4):
    cs = [c for c in cues(srt_text) if c[1] - c[0] >= 1.0]
    cs.sort(key=lambda c: -len(c[2]))
    res = []
    for a, b, t in cs[:n]:
        p = profile(ff, orig, cur, (a + b) / 2, h)
        if not p: continue
        bs = bands(p, h)
        lower = [x for x in bs if x[1] > h * 0.45]
        if lower: top, bot, peak = lower[-1]; res.append({'t': round((a + b) / 2, 2), 'top': top, 'bottom': bot, 'd': h - 1 - bot, 'peak': peak, 'all': bs})
        else: res.append({'t': round((a + b) / 2, 2), 'bands': bs})
    return res
if __name__ == '__main__':
    ff, orig, cur, srt, h = sys.argv[1:6]
    for r in measure(ff, orig, cur, open(srt, encoding='utf-8-sig').read(), int(h)): print(r)
