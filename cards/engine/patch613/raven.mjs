import fs from 'node:fs'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(process.argv[2]||'cards/engine')
const url=pathToFileURL(root+'/rules.mjs').href
const {ordinaryIds,checkDeck}=await import(url)
const source=fs.readFileSync(root+'/game.mjs','utf8').replace("'./rules.mjs'",JSON.stringify(url))
const {table}=await import('data:text/javascript;base64,'+Buffer.from(source+'\nexport {table}').toString('base64'))
const out={}
for(const level of ['easy','veteran','raven']){
 const counts={},spellCounts=[0,0,0,0,0],n=1000
 for(let i=0;i<n;i++){
  const g=table({seq:0,games:[]},{me:1,deck:ordinaryIds.slice(0,20)},level)
  const deck=g.stats[1].initial,ck=checkDeck(deck)
  assert(ck.valid&&deck.length===20)
  assert.equal(ck.gods,Number(level==='raven'))
  if(level!=='raven')assert.equal(ck.spells,level==='easy'?1:3)
  spellCounts[ck.spells]++
  counts[ck.spent]=(counts[ck.spent]||0)+1
 }
 out[level]={n,counts,spellCounts,mean:Object.entries(counts).reduce((a,[v,k])=>a+v*k,0)/n}
}
console.log(JSON.stringify(out,null,2))
