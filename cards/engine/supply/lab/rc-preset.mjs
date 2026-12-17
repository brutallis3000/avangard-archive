import {build} from './decks.mjs'
import {revised} from './proposed.mjs'
import {duel} from './rc-sim.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const src=readFileSync(new URL('../../../../standalone/preview/profile.mjs',import.meta.url),'utf8')
const d=JSON.parse(src.match(/const initial=(\[[\d,]+\])/)[1])
for(let k=+process.argv[2];k<500;k+=+process.argv[3]){
 const seed=1+Math.imul(k+234097,2654435761)>>>0
 const b=build(k%20,seed^0x7bb3ee5f,revised),fast=k>=20
 const first=duel(d,b,seed,1,fast),last=duel(d,b,seed,-1,fast)
 assert.equal(first.opening,last.opening)
 console.log(JSON.stringify([k,k%20,seed,d,b,first.win,last.win,first.events,last.events]))
}
