from analysis import *
# One ridge model estimates card associations with fractional score, including
# non-played cards to avoid rewarding cards merely played in winning positions.
# A pair is a block. Require the same direction in two disjoint seed subsets.
# Treat costs as a constrained game-design proposal, not a causal exchange rate.
anchors={6,67,85,137,118,60} # five agreed references + peek not used by bot
def propose(rows):
 z,y,pts,apps,stats,decks,values=matrix(rows,prices)
 b,se=fit(z,y)
 mask=np.array([r[0]//400%2==0 for r in rows])
 halves=[fit(z[m],y[m])[0] for m in (mask,~mask)]
 full=np.array([bool(r[2]) for r in rows])
 deep=fit(z[full],y[full])[0]
 out={}
 for k,i in enumerate(ids):
  p=prices[i]
  stable=min(np.sign(b[k])*h[k] for h in halves)>0
  # Price fixes must survive both splits, standard-error screening,
  # and may not strongly contradict the full bot.
  stop=not stable or abs(b[k])<max(2.0,2.7*se[k]) or deep[k]*np.sign(b[k]) < -3.0
  delta=0
  if not stop and i not in anchors:
   delta=int(np.sign(b[k]))*(1+int(abs(b[k])>=5))
   if i>=173 and b[k]<-8:delta=-3
   delta=max((1 if i>=173 else 2)-p,delta)
  out[i]=dict(old=p,new=p+delta,adjusted=round(b[k],3),se=round(se[k],3),deep=round(deep[k],3),
     split=[round(h[k],3) for h in halves],protected=i in anchors)
 return out
if __name__=='__main__':
 path=Path(sys.argv[1])
 rows=get(path,'train')
 out=propose(rows)
 revised={i:v['new'] for i,v in out.items()}
 for i,v in out.items():
  if v['new']!=prices[i]:print(i,names[i],prices[i],'→',v['new'],v['adjusted'],v['deep'])
 print('N:',len(rows),'changed',sum(prices[i]!=revised[i] for i in ids),'net points',sum(revised.values())-sum(prices.values()))
 if '--draft' not in sys.argv:
  assert [r[0] for r in rows]==list(range(30000)) and all(r[1]==0 for r in rows)
  (path/'fit.json').write_text(json.dumps(out))
  (path/'revised.json').write_text(json.dumps(revised))
