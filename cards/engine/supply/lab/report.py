from analysis import *
import hashlib
path=Path(sys.argv[1])
load=lambda f:{int(i):v for i,v in json.loads((path/f).read_text()).items()}
new=load('revised.json')
coeff=load('fit.json')
assert all(coeff[i]['old']==prices[i] and coeff[i]['new']==new[i] for i in ids)
train=get(path,'train')
control=get(path,'control')
test=get(path,'test')
def verify(rows,lo,n,v):
 assert [r[0] for r in rows]==list(range(lo,lo+n))
 assert all(r[1]==v for r in rows)
 for r in rows:
  assert r[3]==r[0]%20 and r[4]==(r[3]+1+(r[0]//20*7)%19)%20
  assert r[2]==int((r[0]//20)%(20 if lo==0 else 10)==0)
verify(train,0,30000,0)
verify(control,30000,10000,0)
verify(test,30000,10000,1)
def rate(x):return round(float(x)*100,3)
def stats(rows,cost,percard=False):
 z,y,pts,apps,records,decks,values=matrix(rows,cost)
 assert len(decks)==len(rows)*2
 assert (records[ids,0]==records[ids,1:4].sum(1)).all()
 assert (records[ids,0]>=records[ids,4]).all()
 assert (records[ids,4]>0).all()
 wins=np.array([r[7:9] for r in rows])*[1,-1]
 def summary(mask):
  p=pts[mask].sum(0)/apps[mask].sum(0)
  outcomes=wins[mask]
  spells=np.zeros((5,2))
  for r,m in zip(rows,mask):
   if not m:continue
   for sign,deck in [(1,r[5]),(-1,r[6])]:
    n=sum(i>=173 for i in deck)
    spells[n,0]+=1+sign*(r[7]+r[8])/2
    spells[n,1]+=2
  return dict(n=int(outcomes.size),first=int((outcomes>0).sum()),second=int((outcomes<0).sum()),draw=int((outcomes==0).sum()),firstScore=rate(.5+outcomes.mean()/2),
    spread=rate(p.max()-p.min()),mad=rate(abs(p-.5).mean()),scores=list(map(rate,p)),appearances=apps[mask].sum(0).astype(int).tolist(),
    spells=list(map(rate,spells[:,0]/spells[:,1])),spellN=spells[:,1].astype(int).tolist())
 deep=np.array([r[2] for r in rows])==1
 data={k:summary(mask) for k,mask in [('all',deep|~deep),('full',deep),('fast',~deep)]}
 data.update(unique=len(decks),fullySpent=int(sum(values==100)),minCost=int(values.min()),rounds=sum(sum(r[9:11]) for r in rows),played=int(records[:,4].sum()),minSample=int(min(records[ids,0])))
 if percard:
  data['cards']={i:[int(records[i,0]),int(records[i,4]),rate((records[i,3]+records[i,2]/2)/records[i,0])] for i in ids}
 return data,pts,apps,decks
a,_,_,ta=stats(train,prices,True)
b,p,apps,tb=stats(control,prices,True)
c,q,apps2,tc=stats(test,new,True)
assert np.all(apps==apps2)
assert not ta.intersection(tc|tb)
# Paired nonparametric resampling: keep same draw, both opening turns,
# both costs and both teams together. Percentile interval is descriptive.
rng=np.random.default_rng(20261217)
g=[]
for _ in range(1200):
 sel=rng.integers(len(p),size=len(p))
 denom=apps[sel].sum(0)
 def mad(x):return abs(x[sel].sum(0)/denom-.5).mean()
 g.append(mad(q)-mad(p))
report=dict(names=style_names,train=a,control=b,test=c,sameTeams=len(tc&tb),
 samePairs=sum(r[5:7]==s[5:7] for r,s in zip(control,test)),unique=len(ta|tb|tc),
 interval=list(map(rate,np.quantile(g,[.025,.975]))),hashes={})
for title,rows in [('train',train),('control',control),('test',test)]:
 report['hashes'][title]=hashlib.sha256(''.join(json.dumps(r,separators=(',',':'))+'\n' for r in rows).encode()).hexdigest()
report['model']={i:[v['adjusted'],v['se'],v['new'],v['old']] for i,v in coeff.items()}
(path/'evidence.json').write_text(json.dumps(report,separators=(',',':'),ensure_ascii=False)+'\n')
for stage in (a,b,c):
 print(stage['all'])
 print('deep',stage['full'])
 print('plays',stage['played'],'min',stage['minSample'])
print('interval',report['interval'],'unique',report['unique'],'same pairs',report['samePairs'])
