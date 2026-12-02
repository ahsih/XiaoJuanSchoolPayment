"""Break Chinese subtitle cues into balanced lines (max 2 per screen) at word boundaries;
split longer cues in time.  usage: wrap_srt.py in.srt out.srt max_units"""
import re, sys, math, os, subprocess
src, dst, maxu = sys.argv[1], sys.argv[2], float(sys.argv[3])
SEG = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'zhseg')
PUNCT = '，。、；：！？,.;:!?）)」”…'
OPEN = '（(「“'
SOFT_END = '的了吧呢吗啊着过地得'

def cjk(c): return ord(c) >= 0x2E80
def w(c): return 0.3 if c == ' ' else (1.0 if cjk(c) else 0.55)
def units(s): return sum(w(c) for c in s)
def ts(t): h, m, s = t.replace(',', '.').split(':'); return int(h) * 3600 + int(m) * 60 + float(s)
def fmt(x):
    ms = int(round(x * 1000)); h, ms = divmod(ms, 3600000); m, ms = divmod(ms, 60000); s, ms = divmod(ms, 1000)
    return f'{h:02}:{m:02}:{s:02},{ms:03}'

def word_bounds(texts):
    res = subprocess.run([SEG], input='\n'.join(texts) + '\n', capture_output=True, text=True).stdout.split('\n')
    out = []
    for marked in res[:len(texts)]:
        b, i = set(), 0
        for ch in marked:
            if ch == '|': b.add(i)
            else: i += 1
        out.append(b)
    return out

def penalty(s, i, bounds):
    a, b = s[i - 1], s[i]
    if b in PUNCT or a in OPEN: return None                      # never start a line with punctuation
    if not cjk(a) and not cjk(b) and a != ' ' and b != ' ': return None  # never inside a Latin word
    if a in PUNCT: return 0
    if a == ' ' or b == ' ': return 1
    if i in bounds:
        if not cjk(a) or not cjk(b): return 1.5
        return 1 if a in SOFT_END else 2
    return 12                                                    # inside a Chinese word: last resort

def split_n(s, n, cap, bounds, off=0):
    """split s (starting at offset off of the cue text) into n parts of at most cap units"""
    if n <= 1: return [s.strip()]
    total, best, fallback = units(s), None, None
    for i in range(1, len(s)):
        p = penalty(s, i, {x - off for x in bounds})
        if p is None: continue
        left, right = units(s[:i].rstrip()), units(s[i:].lstrip())
        score = abs(left - total / n) + p * 1.5
        over = max(0, left - cap) + max(0, right - cap * (n - 1))
        if over > 0.01:                                          # too wide: keep only as a fallback
            if fallback is None or (over, score) < fallback[0]: fallback = ((over, score), i)
            continue
        if best is None or score < best[0]: best = (score, i)
    i = best[1] if best else (fallback[1] if fallback else len(s) // n)
    rest = s[i:]; lead = len(rest) - len(rest.lstrip())
    return [s[:i].strip()] + split_n(rest.lstrip(), n - 1, cap, bounds, off + i + lead)

text = open(src, encoding='utf-8-sig').read().replace('\r', '')
cues = re.findall(r'(\d\d:\d\d:\d\d,\d+) --> (\d\d:\d\d:\d\d,\d+)\n(.+?)(?:\n\n|\n*\Z)', text, re.S)
clean = []
for a, b, t in cues:
    parts = [p.strip() for p in t.strip().split('\n')]
    joined = parts[0]
    for p in parts[1:]:
        joined += ('' if (joined and cjk(joined[-1]) and p and cjk(p[0])) else ' ') + p
    clean.append((a, b, joined))
bounds_all = word_bounds([t for _, _, t in clean])
out, changed, inside = [], 0, 0
for (a, b, t), bounds in zip(clean, bounds_all):
    u = units(t)
    if u <= maxu: out.append((ts(a), ts(b), [t])); continue
    changed += 1
    k = max(1, math.ceil(u / (2 * maxu)))
    while True:                                                  # more time splits until every line fits
        parts = split_n(t, k, 2 * maxu, bounds) if k > 1 else [t]
        segs = [(p, split_n(p, 2, maxu, bounds, t.find(p)) if units(p) > maxu else [p]) for p in parts]
        if all(units(l) <= maxu + 0.01 for _, ls in segs for l in ls) or k >= 6: break
        k += 1
    start, end = ts(a), ts(b); tot = sum(units(p) for p in parts); cur = start
    for p, lines in segs:
        d = (end - start) * units(p) / tot
        out.append((cur, cur + d, lines)); cur += d
with open(dst, 'w', encoding='utf-8') as f:
    for n, (a, b, lines) in enumerate(out, 1): f.write(f'{n}\n{fmt(a)} --> {fmt(b)}\n' + '\n'.join(lines) + '\n\n')
over = [l for _, _, ls in out for l in ls if units(l) > maxu + 0.01]
print(f'{os.path.basename(src)}: {len(cues)} cues, {changed} wrapped/split -> {len(out)} cues; lines too wide: {len(over)}')
