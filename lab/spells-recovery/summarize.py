import sys,json,pathlib
from collections import Counter
d=pathlib.Path(sys.argv[1])
r=[dict(n=0,w=0,l=0,d=0,casts=Counter(),swaps=0,returns=0,retaliations=0,themes=[[0]*3 for _ in range(8)],gods={}) for _ in range(3)]
for f in d.glob('part-*.json'):
 try: data=json.loads(f.read_text())['res']
 except (ValueError,KeyError):continue
 for a,b in zip(r,data):
  for key in ['n','w','l','d','swaps','returns','retaliations']:a[key]+=b[key]
  a['casts'].update(b['casts'])
  for x,y in zip(a['themes'],b['themes']):
   for k in range(3):x[k]+=y[k]
  for god,v in b['gods'].items():
   x=a['gods'].setdefault(god,[0]*3)
   for k in range(3):x[k]+=v[k]
for a in r:
 a['win_pct']=(a['w']+.5*a['d'])/a['n']*100 if a['n'] else None
print(json.dumps(r,ensure_ascii=False,indent=2))
