import {duel,useCosts} from './sim.mjs'
import {revised} from './index.mjs'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
useCosts(revised)
const folder=process.argv[2]
let checked=0
for(const name of readdirSync(folder).filter(s=>/^magic-\d+\.ndjson$/.test(s))){
 for(const line of readFileSync(folder+'/'+name,'utf8').trim().split('\n')){
  const {k,fast,magic,zero,enemy,played}=JSON.parse(line)
  if(k>=12)continue
  const seed=Math.imul(k+81761,2654435761)>>>0
  for(const which of [0,2])for(const [j,opener] of [1,-1].entries()){
   const deck=which===0?zero:magic
   const ref=duel(deck,enemy,seed,opener,fast)
   const m=duel(deck,enemy,seed,opener,fast,'normal')
   assert.equal(ref.opening,m.opening)
   assert.equal(ref.win,m.win)
   assert.equal(ref.rounds,m.rounds)
   assert.deepEqual(ref.played[0],m.events.map(e=>e[0]))
   delete m.opening
   assert.deepEqual(m,played[which][j])
   checked++
  }
 }
}
assert.equal(checked,48)
console.log('Identical opening, own moves, rounds, result and replay records:',checked)
