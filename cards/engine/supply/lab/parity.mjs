// One-process cross-check against the unoptimized match engine, including
// move logging, full state cloning, track(), live scoring and both mulligans.
// Run as "node parity.mjs PATH_TO_TRAIN_SHARDS" with training prices.
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {duel} from './sim.mjs'
import {checkDeck} from '../rules.mjs'
import {divine} from './baseline/rules.mjs'

const root=process.argv[2]
const data=new Map()
for(const file of readdirSync(root).filter(f=>/^train-\d+\.ndjson$/.test(f))){
 for(const line of readFileSync(join(root,file),'utf8').split('\n')){
  if(!line)continue
  const row=JSON.parse(line)
  if(row[0]<3000)data.set(row[0],row)
 }
}
const refSource=readFileSync(new URL('./baseline/game.mjs',import.meta.url),'utf8')
 .replace("'./rules.mjs'",JSON.stringify(new URL('./baseline/rules.mjs',import.meta.url).href))
 .replace('deploy,capError,pick','deploy,pick')
 // Defer both players' private mulligans until the original seating is restored.
 .replace(/^ startHands\(g\)$/m,' g.prep=[false,false]')
 // Match the one-ply policy of fast games, keeping all power/target calculations.
 .replace('let cheapest=Infinity,winning', `
  if(g.fast){
    if(passed && danger && lead===0 && hand.length===1 && short[0].margin<=0)return pass()
    if(!danger && (passed ? spare<=0 && lead< -8 && !moves.some(m=>m.margin===0) : short[0].score<=0 && lead>0))return pass()
    return play(short[0])
  }
  let cheapest=Infinity,winning`)
 + '\nimport {checkDeck} from '+JSON.stringify(new URL('../rules.mjs',import.meta.url).href)
 + `; const capError=ids=>checkDeck(ids).error||'';
 const crypto={getRandomValues(a){a[0]=Math.floor(Math.random()*4294967296);return a}}
 export {table,seat,startHands,magicBot}`
const ref=await import('data:text/javascript;base64,'+Buffer.from(refSource).toString('base64'))

// Use a shallow, temporary perspective; do not mutate the reference seating.
function reverse(g){
 const r={...g,a:g.b,b:g.a,wa:g.wb,wb:g.wa,magic:{...g.magic},
   rounds:g.rounds.map(x=>({...x,left:x.right,right:x.left,a:x.b,b:x.a}))}
 for(const k of ['boards','hands','stocks','stats','pass','drawn','swaps','spent','prep'])if(g[k])r[k]=[g[k][1],g[k][0]]
 for(const k of ['held','states','dead','discard','casts52'])r.magic[k]=[g.magic[k][1],g.magic[k][0]]
 return r
}
function replay(a,b,seed,opener,fast){
 const oldRandom=Math.random
 try{
  Math.random=()=>{
   seed=(seed+0x6d2b79f5)>>>0
   let x=Math.imul(seed^(seed>>>15),seed|1)
   x^=x+Math.imul(x^(x>>>7),x|61)
   return ((x^(x>>>14))>>>0)/2**32
  }
  let g=ref.table({seq:0,games:[]},{me:1,deck:a},null)
  ref.seat(g,{me:-1,deck:b})
  Object.assign(g,{b:-1,level:'raven',opener,starter:opener,turn:opener,prep:[false,false],fast})
  const played=[[],[]]
  let opening
  for(let turn=0;!g.done;turn++){
   assert(turn<64)
   if(g.prep){
    ref.startHands(g)
    if(g.prep){
     const x=reverse(g)
     // Let the exact stock policy pick the second mulligan in its own seat.
     x.hands[0]=[]
     x.stocks[0]=[]
     ref.startHands(x)
     assert(!x.prep)
     g.step=x.step
     g.drawn[0]=x.drawn[1]
     g.swaps[0]=0
     delete g.prep
    }
    opening??=g.hands.map(h=>h.join('.')).join('/')
   }
   const first=g.turn===1
   const x=first?reverse(g):g
   ref.magicBot(x)
   const card=x.moves.at(-1)[3]
   if(card!==null)played[first?0:1].push(card)
   g=first?reverse(x):x
  }
  return {win:Math.sign(g.wa-g.wb),rounds:g.rounds.length,played,opening}
 }finally{Math.random=oldRandom}
}
const ids=[...data.keys()].sort((a,b)=>a-b)
let pairs=0,plays=0
const covered=new Set()
for(const deep of [0,1]){
 const pool=ids.filter(id=>data.get(id)[2]===deep)
 const n=deep?8:20
 assert(pool.length>=n)
 for(let k=0;k<n;k++){
  const id=pool[Math.floor((k+.5)*pool.length/n)]
  const row=data.get(id),[,,,,,a,b]=row
  assert(checkDeck(a).valid && checkDeck(b).valid)
  const seed=(1+(id+17771)*2654435761)>>>0
  let opening
  for(let j=0;j<2;j++){
   const args=[a,b,seed,j?-1:1,!deep]
   const actual=duel(...args)
   const reference=replay(...args)
   assert.deepEqual(actual,reference,'Parity mismatch, pair '+id+' seat '+j)
   assert.equal(actual.win,row[7+j])
   assert.equal(actual.rounds,row[9+j])
   assert.deepEqual(actual.played,row.slice(11+2*j,13+2*j))
   opening??=actual.opening
   assert.equal(actual.opening,opening)
   for(const [side,h] of opening.split('/').entries()){
    const d=h.split('.').map(Number)
    assert.equal(new Set(d).size,10)
    assert.equal(d.filter(divine).length,[a,b][side].filter(divine).length)
   }
   for(const i of actual.played.flat()){covered.add(i);plays++}
  }
  pairs++
 }
}
console.log({pairs,games:2*pairs,plays,distinctPlayed:covered.size})
