"""Paired effects. Unit of analysis = both openers under a single deck seed."""
import json,sys,math,statistics
from pathlib import Path
from statistics import mean
from collections import Counter
preview='--preview' in sys.argv
def load(path,count):
 data={}
 for p in Path(path).glob('shield-*.ndjson'):
  for line in p.read_text().splitlines():
   if preview and not line.endswith('}'):continue
   r=json.loads(line)
   assert r['k'] not in data
   assert len(set(r['deck'])&{7,58,101})==r['n']
   assert 180 in r['deck'] and 180 not in r['enemy']
   assert len(set(r['deck'])&set(r['body']))==18
   assert len(set(r['deck'])&set(r['frost']))==19
   for pair in r['results'].values():
    assert len(pair)==2 and all(g['w'] in [-1,0,1] for g in pair)
   data[r['k']]=r
 if not preview:assert sorted(data)==list(range(count))
 return data
def points(pair):return .5+sum(g['w'] for g in pair)*.25
def diff(values):
 y=100*mean(values)
 s=196*statistics.stdev(values)/math.sqrt(len(values))
 return [round(x,3)for x in [y,y-s,y+s]]
def summary(data):
 d={}
 for name in data[0]['results']:
  games=[g for r in data for g in r['results'][name]]
  c=[g['c'] for g in games if g.get('c')]
  t=[g['t'] for g in games if g.get('t')]
  def scores(key):return [points(r['results'][key]) for r in data]
  def vs(key):return diff([a-b for a,b in zip(scores(name),scores(key))])
  rec=dict(n=len(games),points=round(100*mean(scores(name)),3),vsCurrent=vs('current'),vsBody=vs('body'),
           casts=len(c),afterPass=sum(x['passed'] for x in c),buffs=sum(x['count'] for x in c),
           triggered=sum(x['count']>0 for x in c),carried=len(t),blocked=sum(g.get('b',False) for g in games),
           meanStart=round(mean(x['start'] for x in t),3) if t else None,
           topTargets=Counter(x['id'] for x in t).most_common(5))
  if name.endswith('Counter'):rec['vsUnaware']=vs(name[:-7])
  if name=='light' and 'limited' in data[0]['results']:rec['vsLimited']=vs('limited')
  if name=='intact' and 'carry' in data[0]['results']:rec['vsAny']=vs('carry')
  d[name]=rec
 return d
a=load(sys.argv[1],900)
b=load(sys.argv[2],420)
c=load(sys.argv[3],900)
for k,r in b.items():
 assert {177,175}.issubset(r['enemy'])
 if k in a:assert r['deck']==a[k]['deck']
for k in sorted(a.keys()&c.keys()):
 r,t=a[k],c[k]
 for key in ['deck','enemy','body','frost','style','fast']:assert r[key]==t[key]
 r['results'].update(t['results'])
 if r['n']==0:assert r['results']['light']==r['results']['limited']
 assert all(g['t']['id'] in [7,58,101] for g in r['results']['order'] if 't' in g)
 if r['n']==0:assert r['results']['current']==r['results']['react']
rows=[a[k] for k in sorted(a.keys()&c.keys())]
stress=[b[k] for k in sorted(b)]
def sections(group):
 return {'all':summary(group),'full':summary([r for r in group if not r['fast']]),
         **{str(n):summary([r for r in group if r['n']==n]) for n in [0,1,3]}}
report={'main':sections(rows),'pressure':sections(stress)}
report['total']=sum(m['n'] for group in report.values() for m in group['all'].values())
for study in ['main','pressure']:
 for key,table in report[study].items():
  print(study,key,[(k,v['points']) for k,v in table.items()])
  if key=='all':
   for k,v in table.items():print(k,*[v[x] for x in ['n','vsCurrent','vsBody','casts','triggered','carried','blocked','afterPass','meanStart']],v.get('vsUnaware',v.get('vsLimited',v.get('vsAny'))))
print(report['total'])
if not preview:
 assert report['total']==23040
 Path(sys.argv[4]).write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
