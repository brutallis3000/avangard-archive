// Aggregate by originating deck pair. Keep the two opening orders together in CIs.
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {cards,cost,checkDeck,profiles,legacyDescription} from '../../rules.mjs'
import {styles,split} from './decks.mjs'
const [primary,control,audit]=process.argv.slice(2)
const ids=[68,71,81,93,102]
const read=path=>readdirSync(path).filter(x=>x.endsWith('.ndjson')).flatMap(f=>
 readFileSync(join(path,f),'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s))).sort((a,b)=>a[0]-b[0])
const hash=rows=>{
 const h=createHash('sha256')
 for(const r of rows)h.update(JSON.stringify(r)+'\n')
 return h.digest('hex')
}
const a=read(primary),c=read(control),v=read(audit)
assert.equal(a.length,50000)
assert.equal(c.length,4000)
assert.equal(new Set(c.map(r=>r[0])).size,c.length)
assert.equal(v.length,80)
assert.equal(new Set(v.map(r=>r[0])).size,v.length)
for(const row of v)assert.deepEqual(row,a[row[0]],'Audit mismatch '+row[0])
const counter=()=>({games:0,wins:0,losses:0,draws:0,rounds:0})
const tally=(s,w,n)=>{
 s.games++
 if(w===1)s.wins++;else if(w===-1)s.losses++;else s.draws++
 s.rounds+=n
}
const round=x=>+x.toFixed(3)
function summarize(s){
 assert(s.games===s.wins+s.losses+s.draws)
 return {...s,winPct:round(100*s.wins/s.games),scorePct:round(100*(s.wins+.5*s.draws)/s.games)}
}
const byStyle=styles.map(([name])=>({name,...counter()}))
const bySpell=Array.from({length:5},counter)
const byUnit=Object.fromEntries(ids.map(i=>[i,{id:i,name:cards[i][0],talent:profiles[i][0],cost:cost(i),power:profiles[i][1],
 current:profiles[i][4],former:legacyDescription(i),included:counter(),played:0,triggered:0,shifted:0,hits:0,blocked:0,deaths:0,drains:0,
 comparison:[],old:counter(),now:counter()}]))
const first=counter(),deep=counter(),fast=counter(),left=counter()
const covered=new Set(),distinct=new Set(),distinctPairs=new Set()
let budget=0,under=0,full=0,three=0,allFive=0
for(const [k,r] of a.entries()){
 const [idx,seed,policy,i,j,d1,d2]=r
 assert.equal(k,idx);assert.equal(seed,1+Math.imul(idx+831411,2654435761)>>>0)
 assert.deepEqual(split(idx),[i,j]);assert.equal(policy,+(Math.floor(idx/20)%50===0))
 const pair=[]
 for(const d of [d1,d2]){
  const check=checkDeck(d)
  assert(check.valid)
  budget+=check.spent
  if(check.spent===100)full++;else under++
  d.forEach(x=>covered.add(x))
  pair.push([...d].sort((a,b)=>a-b).join(','))
  distinct.add(pair.at(-1))
  if(ids.every(x=>d.includes(x)))allFive++
 }
 distinctPairs.add(pair.sort().join('/'))
 for(let p=0;p<2;p++){
  const w=r[7+p],n=r[9+p],events=r[15+p]
  assert([1,0,-1].includes(w)&&[2,3].includes(n))
  if(n===3)three++
  tally(left,w,n);tally(first,p?-w:w,n);tally(policy?deep:fast,p?-w:w,n)
  for(const s of [0,1]){
   const deck=r[5+s],played=r[11+p*2+s],result=s?-w:w
   assert.equal(new Set(played).size,played.length)
   assert(played.every(x=>deck.includes(x)))
   tally(byStyle[s?j:i],result,n)
   tally(bySpell[deck.filter(x=>x>=173).length],result,n)
   for(const id of ids)if(deck.includes(id))tally(byUnit[id].included,result,n)
   assert.deepEqual(events.filter(e=>e[0]===s).map(e=>e[1]),played.filter(id=>ids.includes(id)))
  }
  for(const [side,id,shift,hits,blocked,killed,drain] of events){
   const rec=byUnit[id]
   rec.played++;rec.triggered+=Number(!!(shift||hits))
   rec.shifted+=shift;rec.hits+=hits;rec.blocked+=blocked;rec.deaths+=killed;rec.drains+=drain
  }
 }
}
assert.equal(deep.games,2000)
assert.equal(fast.games,98000)
for(const prev of c){
 const r=a[prev[0]]
 assert.deepEqual(prev.slice(0,7),r.slice(0,7))
 const list=r[5].concat(r[6]).filter(i=>ids.includes(i))
 assert.equal(list.length,1)
 const id=list[0],sign=r[5].includes(id)?1:-1,rec=byUnit[id]
 let delta=0
 for(const p of [0,1]){
  const old=prev[7+p]*sign,now=r[7+p]*sign
  assert([-1,0,1].includes(old)&&[2,3].includes(prev[9+p]))
  tally(rec.old,old,prev[9+p]);tally(rec.now,now,r[9+p])
  delta+=(now-old)*25
 }
 rec.comparison.push(delta)
}
for(const rec of Object.values(byUnit)){
 const d=rec.comparison,n=d.length
 assert.equal(n,800)
 const change=d.reduce((s,x)=>s+x,0)/n
 const half=1.96*Math.sqrt(d.reduce((s,x)=>s+(x-change)**2,0)/(n*(n-1)))
 rec.comparison={pairs:n,delta:round(change),ci95:[round(change-half),round(change+half)]}
 rec.old=summarize(rec.old);rec.now=summarize(rec.now);rec.included=summarize(rec.included)
 rec.triggerPct=round(100*rec.triggered/rec.played)
}
console.log(JSON.stringify({version:'6.1.0-rc.1',pairs:a.length,distinctPairs,distinctDecks:distinct.size,
 full,under,allFive,meanOS:round(budget/100000),coverage:covered.size,three,
 first:summarize(first),deep:summarize(deep),fast:summarize(fast),left:summarize(left),
 styles:byStyle.map(summarize),spells:bySpell.map(summarize),units:Object.values(byUnit),
 controlGames:c.length*2,auditGames:v.length*2,sha256:{primary:hash(a),control:hash(c),audit:hash(v)}},
 (k,v)=>v instanceof Set?v.size:v,2))
