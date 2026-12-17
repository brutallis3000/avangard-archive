"""Add 2/3-spell samples to the main report. Run after magic-summary.py."""
import json,sys,math,statistics
from statistics import mean
from pathlib import Path
def read(directory,extract):
 data={}
 for p in Path(directory).glob('magic-*.ndjson'):
  for line in p.read_text().splitlines():
   r=json.loads(line)
   assert r['k'] not in data
   data[r['k']]=extract(r)
 return data
def score(pair):
 assert len(pair)==2 and all(abs(g['win'])<=1 for g in pair)
 return .5+sum(g['win'] for g in pair)*.25
def diff(values):
 y=100*mean(values)
 s=196*statistics.stdev(values)/math.sqrt(len(values))
 return [round(x,3)for x in [y,y-s,y+s]]
a=read(sys.argv[1],lambda r:[r['zero'],r['fast'],*[score(g) for g in r['played'][:3]]])
b=read(sys.argv[2],lambda r:score(r['played'][1]))
c=read(sys.argv[3],lambda r:r)
assert sorted(a)==sorted(b)==sorted(c)==list(range(1000))
rows={}
total=20000
for k in sorted(c):
 zero,fast,base,one,four=a[k]
 r=c[k]
 assert r['fast']==fast
 v={'zero':base,'one':one,'four':four,'fourDraw2':b[k],'fast':fast}
 for name,n in [('two',2),('three',3)]:
  if name not in r:
   assert n==2
   continue
  assert len(set(zero)&set(r[name]))==20-n
  normal,bonus=r[name+'Games']
  assert all(g['bonus']==0 for g in normal)
  v[name]=score(normal)
  v[name+'Draw2']=score(bonus)
  v[name+'Trigger']=mean(g['bonus'] for g in bonus)
  total+=4
 rows[k]=v
def summary(rs):
 result={}
 for key in ['zero','one','two','three','four','twoDraw2','threeDraw2','fourDraw2']:
  block=[r for r in rs if key in r]
  result[key]=dict(n=2*len(block),points=round(100*mean(r[key] for r in block),3),
       vsZero95=diff([r[key]-r['zero'] for r in block]))
  if key.endswith('Draw2'):
   result[key]['vsSame95']=diff([r[key]-r[key[:-5]] for r in block])
   if key!='fourDraw2':result[key]['trigger']=round(mean(r[key[:-5]+'Trigger'] for r in block),4)
 return result
report_path=Path(sys.argv[4])
report=json.loads(report_path.read_text())
report['total']=total
report['dose']=summary(rows.values())
report['doseFull']=summary([v for v in rows.values() if not v['fast']])
report['matchedDose']=summary([v for v in rows.values() if 'two' in v])
report_path.write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
print(total)
for name in ['dose','doseFull','matchedDose']:
 print(name)
 for key,item in report[name].items():print(key,item)
