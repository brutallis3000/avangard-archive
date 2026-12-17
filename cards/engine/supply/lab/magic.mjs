import {duel,useCosts} from './sim.mjs'
import {revised,checkDeck} from './index.mjs'
import {random,build} from './decks.mjs'
import {allIds,divine,isSpell} from './baseline/rules.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,appendFileSync} from 'node:fs'
useCosts(revised)
const units=allIds.filter(i=>!divine(i)&&!isSpell(i))
const sum=a=>a.reduce((s,i)=>s+revised[i],0)
const [folder,shard,shards,count]=process.argv.slice(2)
const path=folder+'/magic-'+shard+'.ndjson'
writeFileSync(path,'',{flag:'wx'})
const more=process.env.MAGIC_MORE==='1'
const methods=more?['oneDraw','second']:['zero','one','normal','tempo','once','round','always','mulligan']
function make(k){
 const rnd=random((k+5023)*2871061),pick=arr=>arr[rnd(arr.length)]
 let enemy
 for(;;){
   enemy=build(rnd(20),rnd(2**32),revised)
   if(!enemy.some(isSpell)&&sum(enemy)===100)break
 }
 for(;;){
   const style=rnd(20),magic=build(style,rnd(2**32),revised)
   const spells=magic.filter(isSpell)
   if(spells.length!==4||sum(magic)!==100)continue
   const candidates=spells.filter(i=>revised[i]>=2)
   if(!candidates.length)continue
   const id=pick(candidates),pool=units.filter(i=>!magic.includes(i))
   const same=pool.filter(x=>revised[x]===revised[id])
   if(!same.length)continue
   const replace=new Map([[id,pick(same)]])
   const remaining=spells.filter(x=>x!==id)
   let target=sum(remaining)
   for(let j=0;j<3;j++){
    const avail=pool.filter(x=>![...replace.values()].includes(x)&&(j===2?revised[x]===target:revised[x]<=target-2*(2-j)))
    if(!avail.length)break
    const unit=pick(avail)
    replace.set(remaining[j],unit)
    target-=revised[unit]
   }
   if(replace.size!==4)continue
   const zero=magic.map(x=>replace.get(x)??x)
   const one=zero.slice();one[magic.indexOf(id)]=id
   for(const deck of [zero,one,magic,enemy])assert(checkDeck(deck).valid&&sum(deck)===100)
   return {id,magic,zero,one,enemy,style}
 }
}
for(let k=+shard;k<+count;k+=+shards){
 globalThis.gameIndex=k
 const seed=Math.imul(k+81761,2654435761)>>>0
 const {id,magic,zero,one,enemy,style}=make(k)
 const fast=k%10!==0
 const played=[]
 for(const method of methods){
  const deck=method==='zero'?zero:['one','oneDraw'].includes(method)?one:magic
  const result=[1,-1].map(opener=>duel(deck,enemy,seed,opener,fast,method==='oneDraw'?'once':method))
  assert.equal(result[0].opening,result[1].opening)
  if(['tempo','once','round','always'].includes(method))assert.equal(played[2][0].opening,result[0].opening)
  played.push(result)
 }
 for(const pair of played)for(const r of pair)delete r.opening
 appendFileSync(path,JSON.stringify({k,fast,style,id,zero,one,magic,enemy,played})+'\n')
}
