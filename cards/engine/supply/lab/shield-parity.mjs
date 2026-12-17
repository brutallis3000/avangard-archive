import {duel,useCosts} from './sim.mjs'
import {revised} from './index.mjs'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
assert.notEqual(process.env.SHIELD_TRIAL,'1')
useCosts(revised)
const dir=process.argv[2]
let total=0
for(const f of readdirSync(dir).filter(x=>/^shield-\d+\.ndjson$/.test(x))){
 for(const line of readFileSync(dir+'/'+f,'utf8').trim().split('\n')){
  const r=JSON.parse(line)
  if(r.k>=12)continue
  const seed=Math.imul(180084+r.k,2654435761)>>>0
  for(const name of ['body','frost','current']){
    for(const [j,opener] of [1,-1].entries()){
      const ref=duel(r[name]??r.deck,r.enemy,seed,opener,r.fast)
      const g=r.results[name][j]
      assert.equal(ref.win,g.w)
      assert.equal(ref.played[0].includes(180),!!g.c)
      total++
    }
  }
 }
}
assert.equal(total,72)
console.log('Records with matching result and shield play:',total)
