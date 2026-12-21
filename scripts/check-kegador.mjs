import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diamondIds,pack} from '../supabase/functions/grimoire-41/game.mjs'
const read = file=>readFileSync(new URL('../cards/'+file,import.meta.url))
const ui=read('grimoire-050.js').toString()
assert.deepEqual(diamondIds,[24,72,104,107,108])
assert.ok(ui.includes('diamondIds='+JSON.stringify(diamondIds)))
assert.ok(ui.includes('/cards/portraits/kegador.webp'))
assert.ok(!read('portraits/kegador.webp').includes('ANIM'))
assert.ok(read('diamond/104.webp').includes('ANIM'))
const random=crypto.getRandomValues
try {
  // Choose the same percentile for each draw, including the guaranteed slot.
  for(const [index,id] of diamondIds.entries()){
    crypto.getRandomValues=a=>a.fill(2**32*(index+.5)/diamondIds.length)
    const p={bag:[],foils:[],diamonds:[]}
    const result=pack(p,5,true)
    assert.deepEqual(result.diamondPrize,[id])
    assert.deepEqual(p.diamonds,[id])
    assert.ok(p.bag.includes(id))
    assert.ok(!p.foils.includes(id))
    assert.equal(new Set(p.bag).size,5)
    assert.deepEqual(pack(p,0,false).diamondPrize,[])
  }
} finally {crypto.getRandomValues=random}
console.log('Kegador: assets, client, guaranteed pool and free packs OK')
