// Fixed-budget pairs. Keep spell slots and compensate cheap magic with
// at most one other swap, only if no equal-price unit group is possible.
import assert from 'node:assert/strict'
import {allIds,divines,divine,isSpell,spellIds} from './baseline/rules.mjs'
import {random,styles} from './decks.mjs'
import {checkDeck,revised} from './current.mjs'

export const support={
 173:[4,16,36,80],174:[13,160],175:[74,136],176:[138,159],
 177:[67,89],178:[78,72],179:[111,140],180:[7,58,101],
 181:[10,29,116],182:[91,64],183:[91,64],184:[74,136]
}
const pool=[0,...allIds].filter(i=>!divine(i)&&!isSpell(i))
const groups=Array.from({length:13},(_,c)=>pool.filter(i=>revised[i]===c))
const pick=(rnd,list)=>list[rnd(list.length)]
function shuffle(rnd,list){
 for(let j=list.length-1;j>0;j--){
   const k=rnd(j+1)
   ;[list[j],list[k]]=[list[k],list[j]]
 }
 return list
}
// Every 12 cases at each spell count, every ID appears exactly n times.
// Rotate a shuffled set of offsets so pairs change between blocks.
function roster(k){
 const n=k%4+1, j=Math.floor(k/4)%12
 const rng=random(Math.imul(190091+Math.floor(k/48)*4+n,2246822519))
 const order=shuffle(rng,spellIds.slice())
 const offsets=shuffle(rng,spellIds.map((_,i)=>i)).slice(0,n)
 return offsets.map(x=>order[(x+j)%12])
}
function pair(rnd,spells,linked){
 const style=rnd(styles.length)
 const [,god,...signature]=styles[style]
 const deck=[], body=[], used=new Set()
 let amount=0
 function add(id,other=id){
   deck.push(id)
   body.push(other)
   used.add(id)
   used.add(other)
   amount+=revised[id]
 }
 if(god!==null)add(god<0?pick(rnd,divines):god)
 if(linked)for(const id of spells){
   const choices=support[id].filter(i=>!used.has(i)&&!divine(i))
   if(choices.length)add(pick(rnd,choices))
 }
 function unit(c){return pick(rnd,groups[c].filter(i=>!used.has(i)))}
 const costs=spells.map(i=>Math.max(2,revised[i]))
 let deficit=spells.filter(i=>revised[i]===1).length
 for(const i of shuffle(rnd,costs.map((_,i)=>i))){
   const discount=Math.min(deficit,costs[i]-2)
   costs[i]-=discount
   deficit-=discount
 }
 for(let i=0;i<spells.length;i++)add(spells[i],unit(costs[i]))
 if(deficit){
   const lower=3+rnd(3)
   add(unit(lower+deficit),unit(lower))
 }
 const core=shuffle(rnd,signature.filter(i=>!isSpell(i)&&!used.has(i)))
 const count=3+rnd(5)
 for(const i of core.slice(0,count)){
   if(amount+revised[i]+3*(19-deck.length)<=100)add(i)
 }
 while(deck.length<20){
   const slots=20-deck.length,balance=100-amount
   const target=balance/slots+(slots>1?(rnd(13)-6)/2:0)
   let chosen,dist=Infinity
   for(let c=Math.max(2,balance-8*(slots-1));c<=Math.min(12,balance-3*(slots-1));c++){
     if(Math.abs(target-c)>=dist||!groups[c].some(i=>!used.has(i)))continue
     chosen=c
     dist=Math.abs(target-c)
   }
   if(chosen==null)return null
   add(unit(chosen))
 }
 const order=shuffle(rnd,deck.map((_,j)=>j))
 for(const d of [deck,body]){
   const check=checkDeck(d)
   assert(check.valid&&check.spent===100)
 }
 return {n:spells.length,deck:order.map(j=>deck[j]),body:order.map(j=>body[j]),style,spells,linked}
}
function generate(k,opponent){
 const rnd=random(Math.imul(k+331543,opponent?3266489917:2654435761))
 const spells=opponent?shuffle(rnd,spellIds.slice()).slice(0,1+rnd(4)):roster(k)
 const linked=!!rnd(2)
 for(let t=0;t<100;t++){
   const result=pair(rnd,spells,linked)
   if(result)return result
 }
 throw Error('Cannot generate deck for '+k)
}
export function peer(k){return generate(k,true).deck}
export function scenario(k){return {...generate(k,false),enemy:generate(k,true).body}}
