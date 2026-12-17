import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { allIds, ordinaryIds, divines, spellIds, capError } from './lab/baseline/rules.mjs'
import { cost, checkDeck } from './rules.mjs'
import { costs } from './prices.mjs'
import { examples } from './examples.mjs'
const notes = JSON.parse(readFileSync(new URL('./notes.json',import.meta.url)))
test('every selectable ID has an individual price and explanation',()=>{
  const keys = new Set([0,...allIds])
  assert.equal(keys.size,172)
  assert.deepEqual(new Set(Object.keys(costs).map(Number)),keys)
  assert.deepEqual(new Set(Object.keys(notes).map(Number)),keys)
  for(const id of keys){
    assert.ok(Number.isInteger(cost(id)) && cost(id)>0)
    assert.ok(notes[id].length>20)
  }
  assert.deepEqual([6,67,85,137,118].map(cost),[3,4,7,6,13])
  for (const bad of [34,162,-1,185,'0',null,NaN]) assert.throws(()=>cost(bad))
})
test('new archetypes use 100 and break previous rarity caps',()=>{
  for(const [name,list] of Object.entries(examples)){
    assert.equal(checkDeck(list).spent,100)
    assert.equal(checkDeck(list).valid,true)
    assert.equal(Boolean(capError(list)),name !== 'Тайные письмена')
  }
})
test('budget, ownership, uniqueness, personal card and restrictions',()=>{
  const sample = examples['Камень основания']
  const swap = [...sample.slice(0,19),0]
  assert.equal(checkDeck(swap).left,-2)
  assert.equal(checkDeck(swap).valid,false)
  assert.ok(checkDeck(sample,sample.slice(1)).error)
  assert.ok(checkDeck([0,0]).error)
  assert.ok(checkDeck([34]).error)
  assert.ok(checkDeck(['0']).error)
  assert.equal(checkDeck([0,...ordinaryIds.slice(0,19)]).valid,true)
  assert.ok(checkDeck(ordinaryIds.slice(0,21)).error)
  assert.ok(checkDeck(divines.slice(0,2)).error)
  assert.ok(checkDeck(spellIds.slice(0,5)).error)
  assert.equal(checkDeck(ordinaryIds.slice(0,20)).valid,true)
  assert.equal(checkDeck([]).valid,false)
})
test('partial selections reserve enough OS for available unique legal cards',()=>{
  const first19=examples['Камень основания'].slice(0,19)
  assert.equal(checkDeck(first19,[...first19,0]).reserve,8)
  assert.ok(checkDeck(first19,[...first19,0]).error)
  assert.ok(checkDeck(first19,[...first19,...first19,104]).error)
  assert.equal(checkDeck(first19,[...first19,55]).reserve,6)
  assert.equal(checkDeck(first19,[...first19,55]).error,undefined)
  const mages=examples['Тайные письмена'].slice(0,19)
  assert.ok(checkDeck(mages,[...mages,180]).error)
})
