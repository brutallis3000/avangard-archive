"""Analyse paired outcomes. Two turn orders are one sampling unit."""
from pathlib import Path
import sys,json,collections,statistics,math
from statistics import mean
modes=['zero','one','normal','tempo','once','round','always','mulligan','oneDraw','second']
def load(path):
 rows=[json.loads(s) for p in Path(path).glob('magic-*.ndjson') for s in p.read_text().splitlines() if s.endswith('}')]
 assert len({r['k'] for r in rows})==len(rows)
 return {r['k']:r for r in rows}
a=load(sys.argv[1])
b=load(sys.argv[2])
if '--preview' not in sys.argv:
 assert sorted(a)==sorted(b)==list(range(1000))
for i in a.keys()&b.keys():
 r=a[i]; t=b[i]
 for key in ['zero','one','magic','enemy','id','style','fast']:assert r[key]==t[key]
 assert len(set(r['zero'])&set(r['one']))==19
 assert len(set(r['zero'])&set(r['magic']))==16
 assert all(j<173 for j in r['enemy'])
 r['played']+=t['played']
def outcome(pair):return .5+sum(g['win'] for g in pair)*.25
def diff(values):
 y=100*mean(values)
 s=196*statistics.stdev(values)/math.sqrt(len(values))
 return [round(x,2)for x in [y,y-s,y+s]]
def compute(rows):
 stats={}
 for j,name in enumerate(modes):
  cases=[r for r in rows if len(r['played'])>j]
  if len(cases)<2:continue
  baseline=[0,0,0,2,2,2,2,2,1,2][j]
  pairs=[r['played'][j]for r in cases]
  games=[g for pair in pairs for g in pair]
  events=[e for g in games for e in g['events']]
  assert all(len(g['events'])<=20 for g in games)
  plays=[delta for i,delta,passed in events if i>=173]
  def gain(fn):
   x=[d for i,d,p in events if fn(i)]
   return round(mean(x),3) if x else None
  rec=dict(n=len(games),points=round(100*mean(map(outcome,pairs)),3),wins=sum(g['win']>0 for g in games),draws=sum(g['win']==0 for g in games),
    relativeTo=modes[baseline],diff95=diff([outcome(r['played'][j])-outcome(r['played'][baseline])for r in cases]),
    cards=round(len(events)/len(games),3),casts=round(len(plays)/len(games),3),
    draw=round(mean(len(g['draws']) for g in games),3),keptTurn=round(mean(sum(bool(x)for x in g['extra']) for g in games),3),
    spellGain=gain(lambda i:i>=173),unitGain=gain(lambda i:i<173 and i not in (24,104,105,106,107,108,113,114,115,116,117,118,119,120)),
    zeroSpellGain=sum(d==0 for d in plays),spellPlays=len(plays),
    leftoverSpell=sum(any(i>=173 for i in g['left']) for g in games),
    forcedSpellPass=sum(any(p[1] and p[2] for p in g['passes']) for g in games))
  stats[name]=rec
 return stats
ref=[a[i]for i in sorted(a)]
report={k:compute(rows) for k,rows in [('all',ref),('full',[r for r in ref if not r['fast']]),('fast',[r for r in ref if r['fast']])]}
report['spell']={}
for i in range(173,185):
 plays=[d for r in ref for g in r['played'][2] for x,d,p in g['events'] if x==i]
 slots=2*sum(i in r['magic'] for r in ref)
 one=[outcome(r['played'][1])-outcome(r['played'][0]) for r in ref if i==r['id']]
 report['spell'][i]=dict(slots=slots,plays=len(plays),gain=round(mean(plays),3) if plays else None,noImmediateChange=plays.count(0),
  singleN=len(one)*2,diff95=diff(one) if len(one)>1 else None)
report['styles']=dict(collections.Counter(r['style']for r in ref))
for name,rec in report['all'].items():
 print(name,rec['n'],rec['points'],rec['diff95'],'full',report['full'].get(name,{}).get('points'),'draw',rec['draw'],'played',rec['cards'],'casts',rec['casts'])
print('normal',report['all']['normal'])
print('by spell',report['spell'])
if '--preview' not in sys.argv:
 assert sum(d['n']for d in report['all'].values())==20000
 Path(sys.argv[3]).write_text(json.dumps(report,indent=2,ensure_ascii=False)+'\n')
