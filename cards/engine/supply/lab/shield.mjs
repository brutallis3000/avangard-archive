import {duel,useCosts} from './sim.mjs'
import {revised,checkDeck} from './index.mjs'
import {random,build} from './decks.mjs'
import {allIds,divine,isSpell} from './baseline/rules.mjs'
import {modes,defenders} from './shield-hooks.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,appendFileSync} from 'node:fs'
useCosts(revised)
const units=allIds.filter(i=>!divine(i)&&!isSpell(i)&&!defenders.includes(i))
const sum=deck=>deck.reduce((a,i)=>a+revised[i],0)
const [folder,shard,shards,count]=process.argv.slice(2)
const path=folder+'/shield-'+shard+'.ndjson'
writeFileSync(path,'',{flag:'wx'})
const pressure=process.env.SHIELD_PRESSURE==='1'
function counterDeck(k){
 const rnd=random(Math.imul(321791+k,21753361))
 for(let i=0;i<2000;i++){
   const deck=build(rnd(20),rnd(2**32),revised)
   if(sum(deck)!==100||deck.includes(180))continue
   for(const spell of [175,177]){
     if(deck.includes(spell))continue
     const slot=deck.findIndex(id=>revised[id]===revised[spell]&&(isSpell(id)||deck.filter(isSpell).length<4))
     if(slot!==-1)deck[slot]=spell
   }
   if(deck.includes(175)&&deck.includes(177)&&checkDeck(deck).valid&&sum(deck)===100)return deck
 }
 throw Error('Counter deck '+k)
}
function scenario(k){
 const rnd=random(Math.imul(75121+k,26705363)),pick=a=>a[rnd(a.length)]
 const n=[0,1,3][k%3],core=n===1?[pick(defenders)]:defenders.slice(0,n)
 let enemy
 do{enemy=build(rnd(20),rnd(2**32),revised)}while(sum(enemy)!==100||enemy.includes(180))
 for(let tries=0;tries<2000;tries++){
   const style=rnd(20),deck=build(style,rnd(2**32),revised)
   if(sum(deck)!==100||defenders.some(i=>deck.includes(i)&&!core.includes(i)))continue
   const spell=deck.find(i=>i===180||i===176)??deck.find(i=>isSpell(i)&&revised[i]===1)
   if(spell==null||deck.includes(176)&&deck.includes(180))continue
   deck[deck.indexOf(spell)]=180
   for(const id of core){
     if(deck.includes(id))continue
     const slot=pick(deck.filter(i=>!defenders.includes(i)&&!isSpell(i)&&revised[i]===revised[id]))
     if(slot!=null)deck[deck.indexOf(slot)]=id
   }
   if(!core.every(i=>deck.includes(i)))continue
   const frost=deck.map(i=>i===180?176:i)
   const change=pick(deck.filter(i=>!defenders.includes(i)&&!isSpell(i)&&!divine(i)&&[4,5,6].includes(revised[i])))
   if(change==null)continue
   const low=pick(units.filter(i=>!deck.includes(i)&&revised[i]===2))
   const swap=pick(units.filter(i=>!deck.includes(i)&&revised[i]===revised[change]-1))
   if(low==null||swap==null)continue
   const body=deck.map(i=>i===180?low:i===change?swap:i)
   for(const d of [deck,frost,body,enemy])assert(checkDeck(d).valid&&sum(d)===100)
   return {n,deck,enemy,frost,body,style}
 }
 throw Error('Deck '+k)
}
for(let k=+shard;k<+count;k+=+shards){
 globalThis.gameIndex=k
 const seed=Math.imul(180084+k,2654435761)>>>0
 const r=scenario(k), fast=k%10!==0
 const results={}
 let start
 if(pressure)r.enemy=counterDeck(k)
 const methods=process.env.SHIELD_LIMIT==='1'?['limited']:pressure?['body','current','intact','intactCounter','light','lightCounter']:['body',...Object.keys(modes).filter(x=>x!=='limited')]
 for(const method of methods){
   const deck=r[method]??r.deck
   results[method]=[1,-1].map(opener=>{
     const g=duel(deck,r.enemy,seed,opener,fast,method)
     if(!['body','frost'].includes(method)){
       if(!start)start=g.opening
       assert.equal(start,g.opening)
     }
     assert(g.carried==null||g.carried.id===g.cast?.target&&g.rounds>g.carried.round&&g.carried.start>0)
     return {w:g.win,c:g.cast,t:g.carried,b:g.blocked}
   })
 }
 appendFileSync(path,JSON.stringify({k,fast,...r,results})+'\n')
}
