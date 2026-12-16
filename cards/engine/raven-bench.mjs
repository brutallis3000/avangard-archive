// Run from cards/engine. Use a fixed snapshot of the previous live opponent.
import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import {capError,allIds} from './rules.mjs'
import assert from 'node:assert/strict'
let seed=+process.argv[3]||1
Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
async function load(path){
 let src=(path==='orig'?execFileSync('git',['show','7db48a3bc8bf5c4558b50ad4d16bb6cfa2c06272:cards/engine/game.mjs'],{encoding:'utf8'}):fs.readFileSync(path,'utf8')).replace(/const rand=n=>.*/, 'const rand=n=>Math.floor(Math.random()*n)').replace("'./rules.mjs'",JSON.stringify(new URL('./rules.mjs',import.meta.url).href))
 // Each AI controls seat 1 on its own turn. Defer both swaps until
 // the next round starts so neither AI can replace the other's cards.
 src=src.replace(/^( +)startHands\(g\)$/gm,' g.prep=[false,false]')
 src+='\nexport {table,magicBot,lockHand,stats,move,links,startHands'+(path==='game.mjs'?',buildRaven':'')+'}'
 return import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))
}
const old=await load('orig'),bot=await load('game.mjs')
function mirror(g){
 for(let key of ['boards','hands','stocks','stats','pass','drawn','swaps','spent','prep'])g[key]?.reverse()
 for(let key of ['held','states','dead','discard'])g.magic[key].reverse()
 ;[g.a,g.b,g.wa,g.wb]=[g.b,g.a,g.wb,g.wa]
 for(let r of g.rounds)[r.left,r.right,r.a,r.b]=[r.right,r.left,r.b,r.a]
}
let wins=0,loss=0,draw=0,links=0,baseline=0,max=0,rounds=0,comebacks=0
for(let n=0;n<+process.argv[2];n++){
 const p={me:1,deck:bot.buildRaven()}
 const g=bot.table({seq:0,games:[]},p,'raven'),other=old.table({seq:0,games:[]},p,'raven')
 g.prep??=[false,true];g.prep[0]=false;g.hands[0]=other.hands[1];g.stocks[0]=other.stocks[1];g.stats[0]=other.stats[1]
 if(process.argv[4]==='mirror'){g.hands[0]=g.hands[1].slice();g.stocks[0]=g.stocks[1].slice();g.stats[0]=structuredClone(g.stats[1])}
 g.turn=g.starter=g.opener=n%2?1:-1
 for(const d of g.stats.map(x=>x.initial)){assert.equal(new Set(d).size,20);assert(!capError(d)&&d.every(i=>allIds.includes(i)))}
 for(let k=0;!g.done;k++){
  assert(k<64)
  if(g.prep){
   bot.startHands(g)
   if(g.prep){
    mirror(g)
    const hand=g.hands[1],stock=g.stocks[1]
    const temp={...g,hands:[[],hand],stocks:[[],stock]}
    old.startHands(temp)
    g.step=temp.step
    delete g.prep
    mirror(g)
   }
  }
  const t=performance.now()
  if(g.turn===1){mirror(g);old.magicBot(g);mirror(g)}
  else{bot.magicBot(g);max=Math.max(max,performance.now()-t)}
 }
 if(g.wb>g.wa)wins++;else if(g.wb<g.wa)loss++;else draw++
 links+=g.stats[1].combo;baseline+=g.stats[0].combo;rounds+=g.rounds.length
 if(g.rounds[0].a>g.rounds[0].b&&g.wb>g.wa)comebacks++
}
console.log(JSON.stringify({wins,loss,draw,links,baseline,max,rounds,comebacks}))
