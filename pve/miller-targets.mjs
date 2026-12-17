// Summarize calibration and independent verification sets. Each numbered deck is the unit of
// sampling, with two strategies on the same initial deal. Never drop ties.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {checkDeck,formations} from './combat.mjs'
const [path,first='2400',count='1200',other,offset='4800',extra='480']=process.argv.slice(2)
const read=(dir,f)=>readFileSync(join(dir,f),'utf8').trim().split('\n').filter(Boolean).map(s=>JSON.parse(s))
function load(dir,start,n){
 const a=readdirSync(dir).filter(f=>f.endsWith('.ndjson')).flatMap(f=>read(dir,f)).sort((a,b)=>a.k-b.k)
 assert.equal(a.length,+n)
 for(const [j,row] of a.entries())assert.equal(row.k,+start+j)
 return a
}
const rows=load(path,first,count)
if(other){
 assert(+offset>=+first+(+count))
 rows.push(...load(other,offset,extra))
}
const h=createHash('sha256')
const key=d=>d.slice().sort((x,y)=>x-y).join(',')
assert.equal(new Set(rows.map(r=>key(r.deck))).size,rows.length)
for(const row of rows){
 const {k,deck,os,games}=row
 const checked=checkDeck(deck)
 assert(checked.valid&&checked.spent===os)
 assert.equal(games.length,8)
 for(const [i,g] of games.entries()){
  assert.equal(4*g.skill+g.stage,i)
  assert(['win','draw','loss'].includes(g.w))
  assert(g.rounds.length<=3&&g.rounds.flat().every(Number.isFinite))
  if(g.gate<=0)assert(g.stage===3&&g.w==='loss')
 }
 h.update(JSON.stringify(row)+'\n')
}
const round=x=>Number(x.toFixed(3))
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length
const target=[30,40,50,70]
function stats(stage,filter){
 const games=rows.map(r=>r.games.filter(g=>g.stage===stage&&filter(r,g))).filter(gs=>gs.length)
 const flat=games.flat(),n=flat.length
 const wins=flat.filter(g=>g.w==='loss').length
 const draws=flat.filter(g=>g.w==='draw').length
 const player=flat.filter(g=>g.w==='win').length
 assert.equal(wins+draws+player,n)
 const points=games.map(gs=>mean(gs.map(g=>Number(g.w==='loss')*100)))
 const p=mean(points),margin=1.96*Math.sqrt(mean(points.map(v=>(v-p)**2))/(points.length-1))
 assert(Math.abs(100*wins/n-p)<1e-8)
 return {act:stage+1,games:n,target:target[stage],miller:wins,player,draws,millerPct:round(p),deviationPP:round(p-target[stage]),ci95:[round(p-margin),round(p+margin)]}
}
const scopes={all:()=>true,casual:(r,g)=>!g.skill,planner:(r,g)=>!!g.skill,starter:r=>r.type==='starter',magic:r=>r.type==='magic',units:r=>r.type==='units'}
if(other){
 scopes.tuning=r=>r.k<+offset
 scopes.check=r=>r.k>=+offset
}
const result={samples:other?[[+first,+count],[+offset,+extra]]:[[+first,+count]],version:'6.1.0-rc.2',first:+first,decks:rows.length,games:rows.length*8,formations,
 sha256:h.digest('hex'),...Object.fromEntries(Object.entries(scopes).map(([name,filter])=>[name,target.map((_,k)=>stats(k,filter))]))}
console.log(JSON.stringify(result,null,2))
