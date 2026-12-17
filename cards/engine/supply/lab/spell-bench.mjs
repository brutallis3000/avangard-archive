import {duel,useCosts} from './sim.mjs'
import {revised} from './index.mjs'
import {scenario,peer} from './spell-decks.mjs'
import {writeFileSync,appendFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
useCosts(revised)
const [folder,shard,shards,count,batch]=process.argv.slice(2)
const path=folder+'/spells-'+shard+'.ndjson'
writeFileSync(path,'',{flag:'wx'})
for(let k=+shard;k<+count;k+=+shards){
 globalThis.gameIndex=k
 const seed=Math.imul(76811+k,2654435761)>>>0
 const single=batch.startsWith('solo')
 const {n,deck,body,enemy,style,spells,linked}=scenario(single?2400+4*k:k)
 const fast=single?Math.floor(k/12)%10!==0:Math.floor(k/4)%10!==0
 const other=peer(k)
 const names=batch==='soloOld'?['old','body']:batch==='base'?['body','old','shield']:batch==='peer'?['peerBody','peer']:['new']
 const results={}
 for(const name of names){
  if(name==='shield'&&!spells.includes(180)){results.shield=results.old;continue}
  const a=name==='body'||name==='peerBody'?body:deck,b=name.startsWith('peer')?other:enemy
  const method=name==='shield'?'lightCounter':['old','body'].includes(name)?'current':'reworkCounter'
  results[name]=[1,-1].map(opener=>{
    const g=duel(a,b,seed,opener,fast,method)
    assert(Number.isFinite(g.win))
    const opening=createHash('sha256').update(g.opening).digest('hex').slice(0,20)
    return {w:g.win,o:opening,r:g.rounds}
  })
 }
 appendFileSync(path,JSON.stringify({k,fast,n,style,spells,linked,results})+'\n')
}
