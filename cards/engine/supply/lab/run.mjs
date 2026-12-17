import {duel,useCosts} from './sim.mjs'
import {costs as base} from '../prices.mjs'
import {build,split} from './decks.mjs'
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const [mode,folder,shard,shards,n,adjust]=process.argv.slice(2)
const revised=adjust?JSON.parse(readFileSync(adjust)):null
const log=folder+'/'+mode+'-'+shard+'.ndjson'
const train=mode==='train'
let start=+shard,lines=''
if(!['train','test','control','pilot'].includes(mode))throw Error('mode')
assert.equal(mode==='test',!!revised)
if(process.env.RESUME==='yes'){
 const done=readFileSync(log,'utf8').trim().split('\n').filter(Boolean)
 if(done.length)assert.equal(JSON.parse(done.at(-1))[0],start+(done.length-1)*shards+(train?0:30000))
 start+=done.length*shards
}else writeFileSync(log,'',{flag:'wx'})
for(let k=start;k<+n;k+=+shards){
 const idx=k+(train?0:mode==='pilot'?60000:30000)
 globalThis.gameIndex=idx
 const [i,j]=split(idx)
 const seed=1+Math.imul(idx+17771,2654435761)>>>0
 const deep=Math.floor(idx/20)%(train?20:10)===0
 for(const prices of [revised||base]){
   useCosts(prices)
   const a=build(i,seed^0x2cd91a33,prices),b=build(j,seed^0x7bb3ee5f,prices)
   const l=duel(a,b,seed,1,!deep),r=duel(a,b,seed,-1,!deep)
   assert.equal(l.opening,r.opening)
   lines+=JSON.stringify([idx,Number(prices!==base),Number(deep),i,j,a,b,l.win,r.win,l.rounds,r.rounds,...l.played,...r.played])+'\n'
 }
 if(lines.length>=8000){appendFileSync(log,lines);lines=''}
}
if(lines)appendFileSync(log,lines)
