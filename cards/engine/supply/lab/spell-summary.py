"""Paired spell comparisons. A seed, including both openers, is the sampling unit."""
from pathlib import Path
from statistics import mean,stdev
from math import sqrt
import sys,json
def load(path,count):
 d={}
 for f in Path(path).glob('spells-*.ndjson'):
  for line in f.read_text().splitlines():
   r=json.loads(line)
   assert r['k'] not in d
   assert all(len(p)==2 and p[0]['o']==p[1]['o'] and all(g['w'] in [-1,0,1] and g['r'] in (2,3) for g in p) for p in r['results'].values())
   d[r['k']]=r
 assert sorted(d)==list(range(count))
 return [d[k] for k in sorted(d)]
def combine(a,b):
 assert len(a)==len(b)
 for r,t in zip(a,b):
  for key in ('k','n','fast','style','spells','linked'):assert r[key]==t[key]
  r['results'].update(t['results'])
  for side in ['new','shield']:
   if side in r['results']:assert r['results'][side][0]['o']==r['results']['old'][0]['o']
 return a
def score(pair):
 return 50+25*sum(g['w'] for g in pair)
def delta(seq):
 m=mean(seq);s=1.96*stdev(seq)/sqrt(len(seq))
 return [round(x,3)for x in (m,m-s,m+s)]
def table(rows):
 scores={mode:[score(r['results'][mode])for r in rows] for mode in rows[0]['results']}
 primary='new' if 'new' in scores else 'peer'
 d=dict(games=2*len(rows),points={k:round(mean(xs),3) for k,xs in scores.items()})
 d['diff']={k:delta([a-b for a,b in zip(scores[primary],xs)])for k,xs in scores.items() if k!=primary}
 return d
def section(rs):
 return {**{str(n):table([r for r in rs if r['n']==n]) for n in range(1,5)},
         'all':table(rs),'full':table([r for r in rs if not r['fast']]),
         'linked':table([r for r in rs if r['linked']]),'free':table([r for r in rs if not r['linked']])}
a=combine(load(sys.argv[1],2400),load(sys.argv[2],2400))
b=load(sys.argv[3],960)
s=combine(load(sys.argv[4],2400),load(sys.argv[5],2400))
for r,t in zip(a,b):
 assert r['spells']==t['spells'] and r['style']==t['style']
assert all(r['n']==1 for r in s)
assert all(r['results']['old']==r['results']['shield'] for r in a if 180 not in r['spells'])
solo={str(i):table([r for r in s if r['spells']==[i]]) for i in range(173,185)}
assert all(v['games']==400 for v in solo.values())
total=2*(len(a)*3+sum(180 in r['spells'] for r in a)+len(b)*2+len(s)*3)
assert total==33640
out={'duels':total,'main':section(a),'peer':section(b),'solo':solo}
for name,entries in out.items():
 if name=='duels':print(entries);continue
 print(name)
 for key,d in entries.items():print(key,d['points'],d['diff'])
Path(sys.argv[6]).write_text(json.dumps(out,indent=2,ensure_ascii=False)+'\n')
