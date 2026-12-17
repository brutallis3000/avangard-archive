import {run} from './game.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ids=[85,611,939]
const deck=[6,7,3,44,20,33,8,38,12,11,121,125,130,79,4,13,92,97,45,96]
const today='2026-12-16',now=Date.parse(today+'T12:00Z')
let w={players:ids.map(me=>({me,rev:0,coins:0,dust:0,day:today,week:'2026-12-14',log:[],receipts:[],weekly:2,ravenPaid:true,deck,bag:[...deck,me===85?6:7],foils:[6],packs:1,loginPacks:0,wins:4})),seq:38,offers:[],games:[]}
function call(id,op='read',args={}){
 const next=structuredClone(w)
 const out=run(next,id,op,{rev:next.players.find(p=>p.me===id).rev,...args},now)
 w=JSON.parse(JSON.stringify(next))
 return out
}
import {pack} from './game.mjs'
import {arc,spellIds,isSpell,capError,legendary,rareIds,divines,epics} from './rules.mjs'
const gift=call(85,'spellPack')
assert.equal(new Set(gift.prize).size,5)
assert(gift.prize.every(isSpell))
assert.throws(()=>call(85,'spellPack'),/уже получен/)
assert(!capError(spellIds.slice(0,4)))
assert(capError(spellIds.slice(0,5)))
for(let t=0;t<5;t++){
 const seen=new Set()
 for(let n=0;n<1000;n++){
 const {prize,shine}=pack({bag:[],foils:[]},t)
 assert.equal(new Set(prize).size,5)
 assert(prize.filter(i=>[...rareIds,...legendary,...divines,...epics].includes(i)).length>=(t===1?2:1))
 if(t===2)assert(prize.some(i=>legendary.includes(i)))
 if(t===3)assert(shine.length)
 if(t===4)assert(prize.some(i=>epics.includes(i)))
 prize.filter(isSpell).forEach(i=>seen.add(i))
 }
 assert.equal(seen.size,12)
}
for(const supply1 of [false,true])for(const s of [0,1])for(const i of [...spellIds,74,4,6,22,27,47,67,89]){
 const g={a:1,b:2,opener:1,step:1,rounds:[],pass:[false,false],boards:[[7,3,44,20,33,8],[7,3,44,20,33,8]],magic:{supply1,pantheon55:true,balance53:true,diplomacy54:true,casts52:[0,0],states:[{},{}],dead:[[16],[16]],discard:[[],[]],held:[{},{}]}}
 const m=arc(g)
 m.st(s,7).d=1
 const v=i===173?m.volleys(s)[0]:m.options(s,i)[0]
 if(i===173){
  assert.equal(v.length,3)
  assert.throws(()=>m.apply(s,i,[7,7,7]),/двух стрел/)
 }
 if(isSpell(i))assert.throws(()=>m.apply(s,i,999))
 m.apply(s,i,v)
 assert.equal(g.magic.fx.i,i)
 if(i===183)assert(g.boards[s].includes(16))
}
console.log('Gift, cap, 5000 shop packs, 12 spells and 8 heroes on both sides OK')
