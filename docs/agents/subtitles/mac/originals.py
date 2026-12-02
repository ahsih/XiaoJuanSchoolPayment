import subprocess, os, re, sys, json, collections
repo = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', '..'))
out = sys.argv[1]
def git(*a): return subprocess.run(['git', '-C', repo, *a], capture_output=True, text=True).stdout
mp4 = {}
for line in git('ls-tree', '-r', '-l', 'origin/main', 'xiaojuanschoolpayment.client/public/assets').splitlines():
    meta, path = line.split('\t'); size = meta.split()[3]
    if path.endswith(('.mp4', '.webm', '.mov')): mp4[path] = int(size)
assets = 'xiaojuanschoolpayment.client/public/assets/'
rows = []
for srt in [l for l in git('ls-tree', '-r', '--name-only', 'origin/main', 'docs/agents/subtitles').splitlines() if l.endswith('.srt')]:
    rel = srt[len('docs/agents/subtitles/'):-4]; d, name = os.path.split(rel)
    video = None
    for c in (f'{d}/videos/{name}', f'{d}/{name}', f'philippines/{d}/videos/{name}'):
        for e in ('.mp4', '.webm', '.mov'):
            if not video and assets + c + e in mp4: video = assets + c + e
    if not video: rows.append({'srt': srt, 'video': None}); continue
    log = [l.split('|', 1) for l in git('log', 'origin/main', '--format=%H|%s', '--', video).splitlines()]
    log.reverse()  # oldest first
    first_sub = next((i for i, (h, s) in enumerate(log) if re.search(r'subtitle|字幕', s, re.I)), None)
    orig = None
    if first_sub is None: orig = log[-1][0] if log else None; note = 'no subtitle commit found'
    elif first_sub == 0: note = 'added with subtitles (no clean original)'
    else: orig = log[first_sub - 1][0]; note = 'ok'
    rows.append({'srt': srt, 'video': video, 'size': mp4[video], 'orig': orig, 'note': note, 'commits': len(log)})
json.dump(rows, open(out, 'w'), ensure_ascii=False, indent=1)
c = collections.Counter(r.get('note', 'no video') for r in rows)
print(dict(c))
print('clean originals total MB:', round(sum(r['size'] for r in rows if r.get('orig'))/1048576))
for r in rows:
    if r.get('note') != 'ok': print(r.get('note'), '|', r['srt'][22:], '|', r.get('video', '')[len(assets):] if r.get('video') else '')
