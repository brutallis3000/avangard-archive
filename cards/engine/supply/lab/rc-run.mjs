import {build,split} from './decks.mjs'
import {duel} from './rc-sim.mjs'
import {revised} from './proposed.mjs'
import {checkDeck,cost} from '../../rules.mjs'
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [folder,shard,shards,n,indices]=process.argv.slice(2)
for(const i in revised)assert.equal(cost(+i),revised[i])
const ids=indices?JSON.parse(readFileSync(indices)):null
const log=folder+'/duels-'+shard+'.ndjson'
let start=+shard,lines=''
if(process.env.RESUME==='yes'){
 const done=readFileSync(log,'utf8').trim().split('\n').filter(Boolean)
 start+=done.length*shards
 if(done.length)assert.equal(JSON.parse(done.at(-1))[0],ids?ids[start-shards]:start-shards)
}else writeFileSync(log,'',{flag:'wx'})
for(let k=start;k<(ids?ids.length:+n);k+=+shards){
 const idx=ids?ids[k]:k
 const [i,j]=split(idx)
 const seed=1+Math.imul(idx+831411,2654435761)>>>0
 const deep=Math.floor(idx/20)%50===0
 const a=build(i,seed^0x2cd91a33,revised),b=build(j,seed^0x7bb3ee5f,revised)
 assert(checkDeck(a).valid&&checkDeck(b).valid)
 const l=duel(a,b,seed,1,!deep),r=duel(a,b,seed,-1,!deep)
 assert.equal(l.opening,r.opening)
 lines+=JSON.stringify([idx,seed,Number(deep),i,j,a,b,l.win,r.win,l.rounds,r.rounds,...l.played,...r.played,l.events,r.events])+'\n'
 if(lines.length>=5500){appendFileSync(log,lines);lines=''}
}
if(lines)appendFileSync(log,lines)
