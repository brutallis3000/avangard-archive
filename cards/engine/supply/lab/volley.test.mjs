import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build,split} from './decks.mjs'
import {duel} from './sim.mjs'
import {costs} from '../prices.mjs'
test('a stolen copy followed by a matching ally must not cause an illegal triple volley',()=>{
  for (const id of [5955,27561]){
    const [i,j]=split(id)
    const seed=1+Math.imul(id+17771,2654435761)>>>0
    const a=build(i,seed^0x2cd91a33,costs)
    const b=build(j,seed^0x7bb3ee5f,costs)
    globalThis.gameIndex=id
    const r=duel(a,b,seed,-1,true)
    assert.ok(r.rounds===2||r.rounds===3)
    assert.equal(r.played.length,2)
  }
})
