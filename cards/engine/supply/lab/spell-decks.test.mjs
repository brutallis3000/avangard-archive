import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scenario,peer,support} from './spell-decks.mjs'
import {checkDeck,revised} from './current.mjs'
import {spellIds,divine,isSpell} from './baseline/rules.mjs'
test('fixed-price spell pairs, balanced across 2,400 cases, with independent opponents',()=>{
 const counts=Array.from({length:4},()=>spellIds.map(()=>0))
 const seen=new Set(),styles=new Set()
 let linked=0
 function paired(a,b){
   const spells=a.filter(isSpell)
   for(const cards of [a,b]){
     const report=checkDeck(cards)
     assert(report.valid&&report.spent===100)
   }
   assert(!b.some(isSpell))
   assert.deepEqual(a.filter(divine),b.filter(divine))
   const delta=a.filter((x,i)=>x!==b[i])
   const extra=spells.reduce((sum,id)=>sum+revised[id],0)<2*spells.length
   assert.equal(delta.length,spells.length+Number(extra))
   assert(!delta.some(divine))
   return spells
 }
 for(let k=0;k<2400;k++){
   const r=scenario(k)
   if(k%100===0)assert.deepEqual(r,scenario(k))
   const spells=paired(r.deck,r.body)
   const enemy=paired(peer(k),r.enemy)
   assert(enemy.length>=1&&enemy.length<=4)
   assert.equal(r.n,1+k%4)
   assert.equal(r.n,spells.length)
   assert.deepEqual(new Set(r.spells),new Set(spells))
   for(const id of spells){
     counts[r.n-1][id-173]++
     if(r.linked)assert(support[id].some(ally=>r.deck.includes(ally)))
   }
   linked+=r.linked
   seen.add(r.deck.slice().sort((a,b)=>a-b).join(','))
   styles.add(r.style)
 }
 for(const [i,row] of counts.entries())assert(row.every(num=>num===50*(i+1)))
 assert(linked>1100&&linked<1300)
 assert.equal(seen.size,2400)
 assert.equal(styles.size,20)
})
