import sys
# "start-end|text" (seconds; " / " = line break; optional {b=0.72} prefix) -> .srt
def fmt(t):
    ms=int(round(t*1000)); return f"{ms//3600000:02}:{ms//60000%60:02}:{ms//1000%60:02},{ms%1000:03}"
out=[];n=0
for line in open(sys.argv[1],encoding='utf-8'):
    line=line.strip()
    if not line or line.startswith('#'): continue
    span,text=line.split('|',1); s,e=map(float,span.split('-'))
    n+=1; out.append(f"{n}\n{fmt(s)} --> {fmt(e)}\n{text.replace(' / ', chr(10))}\n")
open(sys.argv[2],'w',encoding='utf-8').write('\n'.join(out))
print(sys.argv[2], n)
