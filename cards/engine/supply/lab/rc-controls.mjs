// Preselect before observing any match results. One reworked unit in the two
// rosters combined. Equal sample size per card. All other rules stay fixed.
import {build,split} from './decks.mjs'
import {revised} from './proposed.mjs'
import {fieldIds} from './rc-sim.mjs'
import assert from 'node:assert/strict'
const groups=Object.fromEntries(fieldIds.map(i=>[i,[]]))
const count=800
for(let idx=0;idx<50000;idx++){
 const [i,j]=split(idx)
 const seed=1+Math.imul(idx+831411,2654435761)>>>0
 const a=build(i,seed^0x2cd91a33,revised),b=build(j,seed^0x7bb3ee5f,revised)
 const changed=a.concat(b).filter(x=>fieldIds.includes(x))
 if(changed.length===1&&groups[changed[0]].length<count)groups[changed[0]].push(idx)
 if(Object.values(groups).every(v=>v.length===count))break
}
const ids=Object.values(groups).flat().sort((x,y)=>x-y)
assert.equal(ids.length,fieldIds.length*count)
console.log(JSON.stringify(ids))
