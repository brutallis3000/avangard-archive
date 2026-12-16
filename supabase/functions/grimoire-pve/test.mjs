import {step,visible} from './engine.mjs'
import assert from 'node:assert/strict'
const deck=[0,12,14,21,36,31,80,103,96,78,74,68,27,39,53,77,61,144,43,42]
assert.throws(()=>step({bag:[]},{act:'start',stage:0,x:deck}))
for(let k=0;k<4;k++){
 let s={bag:deck}
 let g=s.state=step(s,{act:'start',x:deck,stage:k})
 assert.throws(()=>step(s,{act:'win'}))
 let n=0
 while(!g.done){
  assert(++n<90)
  assert(visible(s).state.hands[1].every(v=>v===null))
  const b=g.choice?{act:'retreat',x:false}:g.pause?{act:'next'}:g.side?{act:'bot'}:{act:'play',x:g.hands[0][0]??null}
  s=JSON.parse(JSON.stringify(s))
  s.state=g=step(s,b)
 }
 console.log(k,g.done,n)
 assert.throws(()=>step(s,{act:'play',x:null}))
}
