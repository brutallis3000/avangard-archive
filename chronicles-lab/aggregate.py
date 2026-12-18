import json,glob
res=[json.load(open(f)) for f in glob.glob('chronicles-lab/result-*.json')]
out={'pairs':[],'usage':{},'byCount':{},'cases':{}}
for r in res:
 out['pairs']+=r['result']
 for k in ['usage','byCount','cases']:
  for id,vals in r[k].items():
   acc=out[k].setdefault(id,{})
   for a,b in vals.items():acc[a]=acc.get(a,0)+b
n=sum(x['w']+x['l']+x['t'] for x in out['pairs']);out['matches']=n
json.dump(out,open('chronicles-lab/results.json','w'),indent=2)
print('matches',n,'pairs',len(out['pairs']),'chronicles used',len(out['usage']))
for k,v in out['byCount'].items():
 n=sum(v.values()); print('Chronicles in deck',k,v,'score',round((v['w']+.5*v['t'])/n*100,2))
for k,v in out['cases'].items():
 n=sum(v.values()); print(k,v,'side A score',round((v['w']+.5*v['t'])/n*100,2))
print('card played count',sum(v['played'] for v in out['usage'].values()))
assert out['matches']==10192 and len(out['pairs'])==91 and len(out['usage'])==41
