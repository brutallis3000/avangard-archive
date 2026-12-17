import test from 'node:test'
import assert from 'node:assert/strict'
import {cost,checkDeck,revised} from './index.mjs'
import {costs as old} from '../prices.mjs'
import {supplyRules} from '../rules.mjs'
import {examples} from './samples.mjs'
import {readFileSync} from 'node:fs'
import {allIds,divines,spellIds,ordinaryIds} from './baseline/rules.mjs'
test('candidate has 172 unique prices by ID, protected anchors and no rarity gate',()=>{
  assert.deepEqual(new Set(Object.keys(revised).map(Number)),new Set([0,...allIds]))
  assert.deepEqual([6,67,85,137,118].map(cost),[3,4,7,6,13])
  assert.throws(()=>supplyRules({...revised,173:0}))
  assert.throws(()=>supplyRules({...revised,34:3}))
  assert.throws(()=>cost(34))
  for(const ids of Object.values(examples)){
    assert.equal(checkDeck(ids).valid,true)
    assert.equal(checkDeck(ids).spent,100)
    assert.ok(checkDeck(ids,ids.slice(1)).error)
    for(let i=0;i<20;i++) assert.equal(checkDeck(ids.slice(0,i),ids).error,undefined)
  }
  assert.ok(checkDeck([6,6]).error)
  assert.ok(checkDeck(divines.slice(0,2)).error)
  assert.ok(checkDeck(spellIds.slice(0,5)).error)
  assert.ok(checkDeck(ordinaryIds.slice(0,21)).error)
  assert.equal(checkDeck(ordinaryIds.slice(0,20)).valid,true)
  const over=examples['Камень основания'].slice(0,19).concat(0)
  assert.equal(checkDeck(over).valid,false)
  assert.equal(checkDeck(over).left,-4)
})
test('evidence matches model, budget table and counts',()=>{
 const d=JSON.parse(readFileSync(new URL('evidence.json',import.meta.url)))
 assert.equal(d.train.all.n,60000)
 assert.equal(d.control.all.n,20000)
 assert.equal(d.test.all.n,20000)
 let full=0
 for(const x of [d.train,d.control,d.test]){
   assert.equal(x.unique,x.all.n)
   assert.equal(Object.keys(x.cards).length,172)
   assert.equal(Object.values(x.cards).reduce((sum,[n])=>sum+n,0),x.all.n*40)
   assert.equal(Object.values(x.cards).reduce((sum,[,n])=>sum+n,0),x.played)
   full+=x.full.n
   for(const a of [x.all,x.full,x.fast]){
     assert.equal(a.first+a.second+a.draw,a.n)
     assert.equal(a.appearances.length,20)
     assert.ok(a.appearances.every(n=>n===a.n/10))
     assert.equal(a.spellN.reduce((a,b)=>a+b),2*a.n)
   }
 }
 assert.equal(full,7000)
 for(const i of [0,...allIds]){
  assert.equal(d.model[i][2],revised[i])
  assert.equal(d.model[i][3],old[i])
 }
})
