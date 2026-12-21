import assert from 'node:assert/strict'
import {arc,spellIds,isSpell} from './rules.mjs'
for(const supply1 of [false,true])for(const s of [0,1])for(const i of [...spellIds.filter(i=>i<201),74,4,6,22,27,47,67,89]){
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
console.log('80 baseline spell/hero checks OK')

