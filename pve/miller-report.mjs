// Pass NDJSON files before and after the patch separated by --, e.g.
// node pve/miller-report.mjs before*.ndjson -- after*.ndjson
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {checkDeck} from '../cards/engine/rules.mjs'
const args=process.argv.slice(2),split=args.indexOf('--')
const check=args.includes('--check')?args.splice(args.indexOf('--check')+1):[]
if(check.length){assert.equal(check.length,2);args.pop()}
assert(split>0&&split<args.length-1)
const load=files=>files.flatMap(path=>readFileSync(path,'utf8').trim().split('\n').map(l=>JSON.parse(l))).sort((a,b)=>a.k-b.k)
const before=load(args.slice(0,split)),after=load(args.slice(split+1))
const hash=data=>createHash('sha256').update(data.map(row=>JSON.stringify(row)+'\n').join('')).digest('hex')
const n=before.length
assert.equal(n,after.length)
assert.equal(new Set(before.map(row=>row.deck.slice().sort((i,j)=>i-j).join(','))).size,n)
for(const rows of [before,after])rows.forEach(({k,deck,games},j)=>{
 assert.equal(k,j)
 assert.deepEqual(deck,before[j].deck)
 assert(checkDeck(deck).valid)
 assert.equal(games.length,8)
 games.forEach(({stage,skill,w,rounds},i)=>{
  assert.equal(4*skill+stage,i)
  assert(['win','loss','draw'].includes(w))
  assert(rounds.length<=3&&rounds.flat().every(Number.isFinite))
 })
})
const stats=games=>{
 const N=games.length,wins=games.filter(g=>g.w==='win').length,draws=games.filter(g=>g.w==='draw').length
 return {games:N,wins,draws,losses:N-wins-draws,winPct:+(100*wins/N).toFixed(2)}
}
const selectors={all:()=>true,casual:(r,g)=>g.skill===0,planner:(r,g)=>g.skill===1,
 spells:r=>r.type==='magic',units:r=>r.type==='units',starter:r=>r.type==='starter'}
function summarize(rows){
 return Object.fromEntries(Object.entries(selectors).map(([name,filter])=>[name,[0,1,2,3].map(stage=>
  stats(rows.flatMap(r=>r.games.filter(g=>g.stage===stage&&filter(r,g)))))]))
}
const starter=after.filter(r=>r.type==='starter').map(r=>r.os)
const report={decks:n,duelsEach:n*8,starterOS:[Math.min(...starter),Math.max(...starter)],
 bySpellCount:[0,1,2,3,4].map(count=>after.filter(r=>r.n===count).length),
 before:{sha256:hash(before),...summarize(before)},after:{sha256:hash(after),...summarize(after)}}
if(check.length){
 const [beforeCheck,afterCheck]=check.map(path=>load([path]))
 assert.equal(beforeCheck.length,36)
 assert.equal(afterCheck.length,36)
 const used=new Set(before.map(x=>JSON.stringify([...x.deck].sort((a,b)=>a-b))))
 for(let i=0;i<36;i++){
  const a=beforeCheck[i],b=afterCheck[i]
  assert.deepEqual(a.deck,b.deck)
  assert.equal(a.k,b.k)
  assert(a.k>=n&&a.type==='starter'&&a.os<=85&&checkDeck(a.deck).valid)
  const key=JSON.stringify([...a.deck].sort((a,b)=>a-b))
  assert(!used.has(key))
  used.add(key)
  for(const sample of [a,b])assert.deepEqual(sample.games.map(g=>[g.stage,g.skill]),[[1,0],[1,1]])
 }
 const result=rows=>({sha256:hash(rows),...stats(rows.flatMap(r=>r.games))})
 report.checkActII={decks:36,before:result(beforeCheck),after:result(afterCheck)}
}
console.log(JSON.stringify(report,null,2))
