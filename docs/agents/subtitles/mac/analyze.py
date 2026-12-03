"""Summarize scan hits per video: seconds where the new subtitles cover on-screen text.
Positions are given as % of frame height from the top. usage: analyze.py <scratchpad> [hits file] [index ...]"""
import json, re, sys
from collections import defaultdict
S = sys.argv[1]; hf = sys.argv[2] if len(sys.argv) > 2 else f'{S}/scan/hits.jsonl'; only = {int(a) for a in sys.argv[3:]}
recs = [json.loads(l) for l in open(f'{S}/batch-out/manifest.jsonl') if l.strip()]
recs = [r for r in recs if r['status'] == 'ok']
subs = {}
for l in open(f'{S}/scan/log.txt'):
    m = re.match(r'(\d+) \S+: \d+ hits \(frames=(\d+) with_subs=(\d+)\)', l)
    if m: subs[int(m[1])] = int(m[3])
by = defaultdict(list)
MIN_COVER = 0.35
for l in open(hf):
    h = json.loads(l)
    if only and h['idx'] not in only: continue
    t, z, o = h['t'], h['z'], h['old']; th = max(1, t[3] - t[1])
    cov = lambda b: (min(t[2], b[2]) - max(t[0], b[0]) > 0) * max(0, min(t[3], b[3]) - max(t[1], b[1])) / th if b else 0
    h['cover'] = round(cov(z), 2); h['was_old'] = cov(o) >= MIN_COVER
    if h['cover'] < MIN_COVER: continue
    by[h['idx']].append(h)
for i in sorted(by):
    r = recs[i - 1]; W, H = r['w'], r['h']; hc = 0.7 * H * 960 / W
    pct = lambda y: round((0.3 + y / hc * 0.7) * 100)
    hs = by[i]; new = sorted({int(h['id']) for h in hs if not h['was_old']}); old = sorted({int(h['id']) for h in hs if h['was_old']})
    print(f"\n#{i} {h['video'] if (h := hs[0]) else ''} {W}x{H} margin={r['margin']} subs_secs={subs.get(i)} new_hit_secs={len(new)} old_hit_secs={len(old)}")
    z = hs[0]['z']; print(f"   chinese block {pct(z[1])}-{pct(z[3])}%")
    texts = defaultdict(list)
    for h in hs:
        key = h['text'][:40]
        texts[key].append((int(h['id']), pct(h['t'][1]), pct(h['t'][3]), round(h['t'][0] / 9.6), round(h['t'][2] / 9.6), h['was_old']))
    for k, v in sorted(texts.items(), key=lambda kv: kv[1][0][0]):
        secs = sorted({x[0] for x in v}); y0 = min(x[1] for x in v); y1 = max(x[2] for x in v); x0 = min(x[3] for x in v); x1 = max(x[4] for x in v)
        print(f"   {secs[0]:>4}-{secs[-1]:<4}s y{y0}-{y1}% x{x0}-{x1}% {'OLD ' if all(x[5] for x in v) else ''}{k!r}")
