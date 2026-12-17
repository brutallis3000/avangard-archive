"""Pair, rather than game, is the independent unit. No player data or network."""
import os
for v in ['OPENBLAS_NUM_THREADS','MKL_NUM_THREADS','OMP_NUM_THREADS']: os.environ[v]='1'
import numpy as np
from pathlib import Path
import json,re,sys,glob
base=Path(__file__).resolve().parent
items=re.findall(r'^  (\d+): (\d+), // (.+)$',(base.parent/'prices.mjs').read_text(),re.M)
ids=[int(i) for i,_,_ in items]
prices={int(i):int(p) for i,p,n in items}
names={int(i):n for i,p,n in items}
assert len(prices)==172
index={i:k for k,i in enumerate(ids)}
style_names=re.findall(r"\['([^']+)',", (base/'decks.mjs').read_text())
assert len(style_names)==20
def get(path,mode):
 rows=[json.loads(line) for part in sorted(Path(path).glob(mode+'-*.ndjson')) for line in part.read_text().splitlines() if line.endswith(']')]
 return sorted(rows,key=lambda x:(x[0],x[1]))
def matrix(rows,price):
 n=len(rows)
 z=np.zeros((n,len(ids)),dtype=float)
 stats=np.zeros((185,6),int)
 y=np.zeros(n)
 pts=np.zeros((n,20))
 apps=np.zeros((n,20))
 deckset=set()
 costs=[]
 for k,r in enumerate(rows):
  idx,v,deep,t0,t1,a,b,w,f,ra,rb,*plays=r
  assert ra in (2,3) and rb in (2,3) and w in (-1,0,1) and f in (-1,0,1)
  y[k]=(w+f)*.25+.5
  for cards,s,style,played in [(a,1,t0,plays[::2]),(b,-1,t1,plays[1::2])]:
   assert len(set(cards))==len(cards)==20 and len(played)==2
   assert sum(i in (24,104,105,106,107,108,113,114,115,116,117,118,119,120) for i in cards)<=1
   assert sum(i>=173 for i in cards)<=4
   total=sum(price[i] for i in cards)
   assert total<=100
   costs.append(total)
   deckset.add(bytes(sorted(cards)))
   z[k,[index[i] for i in cards]]+=s
   pts[k,style]+=1+s*(w+f)/2
   apps[k,style]+=2
   stats[cards,0]+=2
   for win,pl in zip((w,f),played):
    assert set(pl)<=set(cards) and len(pl)==len(set(pl))
    stats[cards,2+win*s]+=1
    stats[pl,4]+=1
   stats[cards,5]+=1
 return z,y,pts,apps,stats,deckset,np.array(costs)
def fit(z,y,alpha=16):
 # Project the two almost constant directions (number of cards, cost).
 # This estimates deviations relative to a typical deck slot at the same price.
 C=np.array([prices[i] for i in ids],float)
 B=np.stack((np.ones(len(C)),C-C.mean()),axis=1)
 proj=np.eye(len(C))-B@np.linalg.inv(B.T@B)@B.T
 X=z@proj
 inv=np.linalg.inv(X.T@X+alpha*np.eye(len(C)))
 b=inv@(X.T@(y-.5))
 resid=y-.5-X@b
 meat=X.T@(X*resid[:,None]**2)
 se=np.sqrt(np.diag(proj@inv@meat@inv@proj))*np.sqrt(len(y)/max(1,len(y)-len(C)))
 return b*100,se*100
def summarize(rows,price):
 z,y,pts,apps,stats,decks,costs=matrix(rows,price)
 b,se=fit(z,y)
 print(len(rows),len(decks),np.mean(costs))
 print(' / '.join('%s %.1f'%(name,100*a/b) for name,a,b in zip(style_names,pts.sum(0),apps.sum(0))))
 for k in np.argsort(-b):
  i=ids[k]
  print('%3d %2d %+5.2f ±%.2f %5d %2.0f%% %s'%(i,prices[i],b[k],se[k],stats[i,5],100*stats[i,4]/max(1,2*stats[i,5]),names[i]))
if __name__=='__main__': summarize(get(sys.argv[1],'train'),prices)
