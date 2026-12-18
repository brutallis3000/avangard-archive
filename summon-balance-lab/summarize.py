import json,glob,statistics,math,sys
from pathlib import Path
p=Path(__file__).parent
rows=[x for f in p.glob('result-*.json') for x in json.load(open(f))]
assert len(rows)==2500 and len({(x['j'],x['first']) for x in rows})==2500,len(rows)
groups={'swarm_vs_normal':lambda x:x['kindA']=='swarm' and x['kindB']=='normal','swarm_vs_counter':lambda x:x['kindA']=='swarm' and x['kindB']=='counter','swarm_vs_mirror':lambda x:x['kindA']==x['kindB']=='swarm','normal_vs_normal':lambda x:x['kindA']==x['kindB']=='normal','swarm_vs_other':lambda x:x['kindA']=='swarm' and x['kindB']!='swarm'}
modes=['no_summon','one_token','combined','combined_small','combined_all']
def rate(x):return (x['w']+1)/2
def stats(sel,mode):
 x=[a['modes'][mode] for a in sel]
 t=[v['metrics'][0] for v in x]
 ticks=sum(z['tokenTicks'] for z in t)
 y=[v['metrics'][s] for v in x for s in [0,1]]
 return dict(matches=len(x),w=sum(v['w']==1 for v in x),l=sum(v['w']==-1 for v in x),t=sum(v['w']==0 for v in x),rate=100*statistics.mean(map(rate,x)),meanMargin=statistics.mean(v['m'] for v in x),maxAura=max(z['maxAura'] for z in t),maxAuraEither=max(z['maxAura'] for z in y),maxPower=max(z['maxPower'] for z in t),maxTokens=max(z['maxTokens'] for z in t),tokenTicks=ticks,meanAura=sum(z['auraSum'] for z in t)/max(1,ticks),highPct=100*sum(z['high'] for z in t)/max(1,ticks))
def paired(sel,mode):
 # Cluster both initiative games from the same deal, estimate sampling spread for these simulated recipes.
 by={}
 for x in sel:by.setdefault(x['j'],[]).append(rate(x['modes'][mode])-rate(x['modes'][1]))
 d=[statistics.mean(v) for v in by.values()]
 mean=100*statistics.mean(d);err=100*1.96*statistics.stdev(d)/math.sqrt(len(d)) if len(d)>1 else 0
 return dict(delta=mean,approx95=[mean-err,mean+err],deals=len(d))
out={'totalMatches':len(rows)*5,'variantMatches':len(rows)*3,'controlMatches':len(rows)*2,'groups':{},'overallMaxAura':{}}
for name,pred in groups.items():
 sel=[a for a in rows if pred(a)]
 out['groups'][name]={mode:{**stats(sel,i),**paired(sel,i)} for i,mode in enumerate(modes)}
for i,mode in enumerate(modes):
 out['overallMaxAura'][mode]=max(z['maxAura'] for x in rows for z in x['modes'][i]['metrics'])
out['gods']={}
for god in sorted({x['a'] for x in rows}):
 sel=[x for x in rows if x['a']==god and x['kindA']=='swarm' and x['kindB']!='swarm']
 out['gods'][god]={mode:{**stats(sel,i),**paired(sel,i)} for i,mode in enumerate(modes)}
(p/'results.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
for name,v in out['groups'].items():
 print(name)
 for mode,s in v.items():print(mode,s['matches'],round(s['rate'],2),round(s['meanMargin'],2),s['maxAura'],round(s['meanAura'],3),round(s['highPct'],2),[round(x,2) for x in s['approx95']])
print(out['totalMatches'],out['overallMaxAura'])
