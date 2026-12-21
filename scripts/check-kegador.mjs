import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {diamondIds,pack} from '../supabase/functions/grimoire-41/game.mjs'
const read = file=>readFileSync(new URL('../cards/'+file,import.meta.url))
const ui=read('grimoire-050.js').toString()
assert.deepEqual(diamondIds,[24,72,104,105,106,107,108,113,114,115,116,117,118,119,120])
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
for(const name of ['volmin','durgarn']){
 assert.ok(ui.includes('/cards/portraits/'+name+'.webp'))
 assert.equal(read('portraits/'+name+'.webp').toString('ascii',8,12),'WEBP')
}
for(const id of [24,104,105,106,107,108,113,114,115,116,117,118,119,120]){
 const anim=read('diamond/'+id+'.webp')
 let frames=0,ms=0
 for(let i=12;i<anim.length;i+=8+((anim.readUInt32LE(i+4)+1)&~1)){
   if(anim.toString('ascii',i,i+4)==='ANMF'){frames++;ms+=anim.readUIntLE(i+20,3)}
 }
 assert.equal(frames,96)
 assert.ok(Math.abs(ms-8000)<3)
}
console.log('Pantheon: 14 eight-second loops OK')
