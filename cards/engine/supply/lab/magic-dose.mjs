// Reuse the zero-spell opponents and exactly match the price of replaced cards.
import {duel,useCosts} from './sim.mjs'
import {revised,checkDeck} from './index.mjs'
import {random} from './decks.mjs'
import {isSpell} from './baseline/rules.mjs'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,writeFileSync,appendFileSync} from 'node:fs'
useCosts(revised)
const sum=a=>a.reduce((s,i)=>s+revised[i],0)
const [folder,shard,shards,source]=process.argv.slice(2)
const path=folder+'/magic-'+shard+'.ndjson'
writeFileSync(path,'',{flag:'wx'})
function pairs(a){return a.flatMap((x,i)=>a.slice(i+1).map(y=>[x,y]))}
for(const name of readdirSync(source).filter(s=>/^magic-\d+\.ndjson$/.test(s))){
 for(const line of readFileSync(source+'/'+name,'utf8').trim().split('\n')){
  const {k,fast,id,magic,zero,enemy}=JSON.parse(line)
  if(k%shards!==+shard)continue
  globalThis.gameIndex=k
  const seed=Math.imul(k+81761,2654435761)>>>0
  const units=zero.filter(x=>!magic.includes(x)), spells=magic.filter(isSpell)
  const rnd=random((k+99329)*947921)
  const choices=pairs(spells).flatMap(ss=>pairs(units).filter(uu=>sum(uu)===sum(ss)).map(uu=>[ss,uu]))
  const three=magic.map((x,j)=>x===id?zero[j]:x)
  const out={k,fast}
  if(choices.length){
    const [ss,uu]=choices[rnd(choices.length)]
    if(rnd(2))ss.reverse()
    out.two=zero.map(x=>uu.includes(x)?ss[uu.indexOf(x)]:x)
  }
  out.three=three
  for(const key of ['two','three']){
    const deck=out[key]
    if(!deck)continue
    assert(checkDeck(deck).valid&&sum(deck)===100)
    assert.equal(deck.filter(isSpell).length,key==='two'?2:3)
    out[key+'Games']=['normal','second'].map(method=>[1,-1].map(opener=>{
      const {win,draws,events}=duel(deck,enemy,seed,opener,fast,method)
      assert.equal(draws.length,+(method==='second'&&events.filter(([x])=>isSpell(x)).length>=2))
      return {win,bonus:draws.length}
    }))
  }
  appendFileSync(path,JSON.stringify(out)+'\n')
 }
}
