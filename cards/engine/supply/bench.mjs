// Run directly with Node, no production changes. Each bot acts as seat 1 and
// mulligans its own hand, so flip the public board and per-side magic state.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { examples } from './examples.mjs'
import { checkDeck } from './rules.mjs'
const samples=Number(process.argv[2]||40)
assert.ok(Number.isInteger(samples)&&samples>0&&samples%2===0)
let seed=130002
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const src=readFileSync(new URL('./lab/baseline/game.mjs',import.meta.url),'utf8')
  .replace(/const rand=n=>.*/, 'const rand=n=>Math.floor(Math.random()*n)')
  .replace("'./rules.mjs'",JSON.stringify(new URL('./lab/baseline/rules.mjs',import.meta.url).href))
  .replace('deploy,capError,pick','deploy,pick')
  .replace(/^( +)startHands\(g\)$/gm,' g.prep=[false,false]')
  + '\nexport {table,seat,startHands,magicBot};'
  + '\nimport {checkDeck} from '+JSON.stringify(new URL('./rules.mjs',import.meta.url).href)
  + ";const capError=ids=>checkDeck(ids).error||''"
const bot=await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
function mirror(g){
 for(let key of ['boards','hands','stocks','stats','pass','drawn','swaps','spent','prep'])g[key]?.reverse()
 for(let key of ['held','states','dead','discard','casts52'])g.magic[key].reverse()
 ;[g.a,g.b,g.wa,g.wb]=[g.b,g.a,g.wb,g.wa]
 for(let r of g.rounds)[r.left,r.right,r.a,r.b]=[r.right,r.left,r.b,r.a]
}
let decks=Object.values(examples)
function duel(i,j,side){
 const g=bot.table({seq:0,games:[]},{me:1,deck:decks[i]},null)
 bot.seat(g,{me:-1,deck:decks[j]})
 g.b=-1;g.level='raven';g.opener=g.starter=g.turn=side?1:-1;g.prep=[false,false]
 for(let k=0;!g.done;k++){
  assert(k<64)
  if(g.prep){
   bot.startHands(g)
   if(g.prep){
    mirror(g)
    const temp={...g,hands:[[],g.hands[1]],stocks:[[],g.stocks[1]]}
    bot.startHands(temp)
    g.step=temp.step
    delete g.prep
    mirror(g)
   }
  }
  if(g.turn===1){mirror(g);bot.magicBot(g);mirror(g)}
  else bot.magicBot(g)
 }
 return Math.sign(g.wa-g.wb)
}
const original=decks.map(d=>d.slice())
for (const deck of decks) assert(checkDeck(deck).valid)
const results=Object.keys(examples).map(name=>({name,wins:0,draws:0,losses:0}))
const variants={
  1: {name:'8 эпиков, Нерождённый Бог и Король Крыс',changes:{110:113,111:26}},
  2: {name:'Шарль вместо Мастерских',changes:{100:61}}
}
for(const v of Object.values(variants)) results.push({name:v.name,wins:0,draws:0,losses:0})
function record(k,margin){
 results[k][margin>0?'wins':margin<0?'losses':'draws']++
}
for(let n=0;n<samples;n++)for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
 const before=seed
 const ref=duel(i,j,n%2)
 const after=seed
 record(i,ref)
 record(j,-ref)
 // Replay with identical initial RNG state and exactly one variant.
 for(const k of [i,j]){
   if(!variants[k])continue
   decks[k]=original[k].map(x=>variants[k].changes[x]??x)
   assert.equal(checkDeck(decks[k]).spent,100)
   assert(checkDeck(decks[k]).valid)
   seed=before
   const result=duel(i,j,n%2)
   record(3+k,i===k?result:-result)
   decks[k]=original[k].slice()
 }
 seed=after
}
console.table(results)
