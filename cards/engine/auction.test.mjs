import test from 'node:test'
import assert from 'node:assert/strict'
import {run} from './game.mjs'
import {run as legacy} from './game-legacy.mjs'

for (const engine of [run,legacy]) {
 test('Лоты ограничены числом свободных копий · '+(engine===run?'текущая версия':'старая версия'),()=>{
  const now=Date.parse('2026-12-17T10:00:00Z')
  const deck=[6,7,3,44,20,34,8,38,12,11,121,125,130,79,4,13,92,97,45,96].slice(0,engine===run?20:16)
  const players=[1,2].map(me=>({me,rev:0,coins:100,dust:0,log:[],receipts:[],deck:[...deck],
   bag:[...deck],foils:[],packs:0,wins:0}))
  players[0].foils.push(6)
  players[0].bag.push(...Array(12).fill(6))
  let world={players,games:[],offers:[],seq:0}
  function call(id,act='read',args={},time=now){
   const next=structuredClone(world)
   const out=engine(next,id,act,{rev:next.players[id-1].rev,...args},time)
   world=next
   return out
  }
  call(1)
  call(2)
  const list=()=>call(1,'listLot',{x:6,y:21})
  const stock=out=>out.stock.find(v=>v.i===6).normal
  for(let i=1;i<=12;i++){
   const out=list()
   assert.equal(out.lots.length,i)
   assert.equal(stock(out),12-i)
  }
  const sale=call(2).lots
  assert.equal(sale.length,12)
  assert.equal(new Set(sale.map(o=>o.id)).size,12)
  assert.throws(list,/свободный обычный повтор/)
  assert.throws(()=>call(1,'melt',{x:6,y:0,quote:5}))
  assert.throws(()=>call(2,'removeLot',{x:sale[5].id}))
  assert.throws(()=>call(1,'purchaseLot',{x:sale[5].id,y:21}))
  const seller=call(1), buyer=call(2)
  const acquired=call(2,'purchaseLot',{x:sale[5].id,y:21})
  assert.equal(acquired.coins,buyer.coins-21)
  assert.equal(acquired.bag.length,buyer.bag.length+1)
  assert.equal(call(1).sales[0].amount,18)
  assert.equal(call(1).bag.length,seller.bag.length-1)
  assert.deepEqual(call(1).foils,[6])
  assert.throws(()=>call(2,'purchaseLot',{x:sale[5].id,y:21}),/уже снят/)
  assert.equal(stock(call(1,'removeLot',{x:sale[0].id})),1)
  assert.throws(()=>call(1,'listLot',{x:6,y:1}),/Цена/)
  assert.equal(list().lots.length,11)
  assert.equal(call(1,'read',{},now+72*3600000-1).lots.length,11)
  const expired=call(1,'read',{},now+72*3600000)
  assert.equal(expired.lots.length,0)
  assert.equal(stock(expired),11)
 })
}
