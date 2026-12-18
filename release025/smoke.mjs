import assert from 'node:assert/strict'
import * as C from './client-engine.mjs'
import * as O from '../release024/edge/rules.mjs'
import {R,match,gods,play,pass} from './edge/match.mjs'
let n=0,turns=0,tokens=0,oldMatches=0
const eq=(a,b)=>{assert.deepEqual(a,b);n++}
const compare=(g)=>{
 const a=R.arc(structuredClone(g)),b=C.arc(structuredClone(g))
 for(let s=0;s<2;s++){
  eq(a.score(s),b.score(s))
  for(const id of g.boards[s]){eq(a.power(s,id),b.power(s,id));eq(a.pos(s,id),b.pos(s,id));if(id>=400)tokens++}
  for(const id of g.hands[s])eq(a.plans(s,id),b.plans(s,id))
  eq(g.magic.dead[s].some(i=>i>=400),false);eq(g.magic.discard[s].some(i=>i>=400),false)
 }
}
for(let j=0;j<28;j++){
 let g=match(gods[j%14],gods[(j*3+1)%14]);g.magic.summon025=true
 compare(g)
 for(let t=0;!g.done;t++){
  if(t>35)throw Error('stuck')
  let z=R.arc(g),i=g.hands[0].find(x=>z.plans(0,x).length||!R.isSpell(x))
  if(i==null||t%7===6)pass(g);else{let plan=z.plans(0,i)[0]??null;play(g,i,plan)}
  compare(g);turns++
 }
 eq(g.done,true)
}
for(let j=0;j<14;j++){
 const g=match(gods[j],gods[(j+1)%14]);
 for(const x of ['summon025','summonTest','ratAura','formationTest','auraTest','tokenPowerTest'])delete g.magic[x]
 for(let turn=0;!g.done;turn++){
  const a=R.arc(structuredClone(g)),b=O.arc(structuredClone(g))
  for(let s=0;s<2;s++){eq(a.score(s),b.score(s));for(const id of g.boards[s])eq(a.power(s,id),b.power(s,id))}
  const z=R.arc(g),i=g.hands[0].find(x=>z.plans(0,x).length||!R.isSpell(x))
  if(i==null||turn%7===6)pass(g);else play(g,i,z.plans(0,i)[0]??null)
 }
 oldMatches++
}
console.log({assertions:n,newMatches:28,turns,tokens,oldMatches})
