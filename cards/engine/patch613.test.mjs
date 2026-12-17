import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arc,cost} from './rules.mjs'
function board(ours,theirs=[],balance613=true){
 const magic={balance613,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]}
 return arc({a:1,b:2,opener:0,boards:[ours,theirs],magic,step:0,rounds:[],pass:[false,false]})
}
test('Стоимость и сила в старых и новых боях',()=>{
 assert.deepEqual([7,16,23,85].map(cost),[6,6,5,7])
 for(const [id,deck,diff] of [[79,[79],1],[2,[2,100],-2],[110,[109,110],1],[25,[25],0]]){
  assert.equal(board(deck).power(0,id)-board(deck,[],false).power(0,id),diff,String(id))
 }
})
test('Карган защищает только из Оплота и только пока активен',()=>{
 const z=board([137,3],[5])
 z.st(0,3).lane=z.st(1,5).lane=2
 const before=z.power(0,3)
 z.st(0,137).mute=true
 assert.equal(z.power(0,3),before-1)
 Object.assign(z.st(0,137),{mute:false,lane:1})
 assert.equal(z.power(0,3),before-1)
})
test('Союзный триггер не удваивается от копии у противника',()=>{
 for(const [id,partner,n] of [[141,70,2],[147,109,2],[152,112,1]]){
  const z=board([id,partner])
  assert.equal(z.power(0,id)-board([id,partner],[],false).power(0,id),n,String(id))
  const both=board([id,partner],[partner])
  both.st(1,partner).mute=true
  assert.equal(both.power(0,id),z.power(0,id))
 }
})
test('Эльмар распределяет силу по другим рядам',()=>{
 const z=board([25,3,4,6])
 const r=z.pos(0,25)
 z.st(0,3).lane=z.st(0,4).lane=(r+1)%3
 z.st(0,6).lane=(r+2)%3
 const values=()=>[3,4,6].map(i=>z.power(0,i))
 const before=values()
 z.st(0,25).mute=true
 assert.deepEqual(values().map((n,i)=>before[i]-n),[2,0,2])
})
