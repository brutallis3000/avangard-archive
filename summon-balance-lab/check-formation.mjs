import assert from 'node:assert/strict'
import * as R from './rules.mjs'
let count=0
const eq=(a,b,msg)=>{assert.equal(a,b,msg);count++}
const token=405,token2=406
const flags={gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]}
const make=(mode,our=[],enemy=[],r=0)=>{
 const g={boards:[our.slice(),enemy.slice()],rounds:[],step:0,magic:{...structuredClone(flags),formationTest:mode},pass:[false,false],a:1,b:2,opener:1}
 for(let side=0;side<2;side++)for(const id of g.boards[side])g.magic.states[side][id]={d:0,plus:0,lane:r}
 return g
}
const p=(g,id,s=0)=>R.arc(g).power(s,id)
for(const mode of [1,2]){
 for(const id of [5,11,17,19,21,36,62,68,93,110,123,157,194]){
  for(const [a,b] of [[[id],[]],[[id,185],[]],[[id],[186]]]){
   const g=make(mode,a,b),h=make(mode,[...a,token,token2],b)
   eq(p(g,id),p(h,id),R.cards[id][0]+' solo + tokens')
  }
 }
 for(const id of [12,39,96,124,127,162,81]){
  for(const a of [[id],[id,185],[id,185,187],[id,185,187,190]]){
   const g=make(mode,a,[186]),h=make(mode,[...a,token,token2],[186])
   eq(p(g,id),p(h,id),R.cards[id][0]+' formation + tokens')
  }
 }
 for(const id of [131,134,164]){
  for(const b of [[186],[186,187],[186,187,190]]){
   const g=make(mode,[id],b),h=make(mode,[id],[...b,token,token2])
   eq(p(g,id),p(h,id),R.cards[id][0]+' enemy count + tokens')
  }
 }
 const g=make(mode,[105,185,187,token,token2]);g.magic.states[0][105].lane=0;g.magic.states[0][185].lane=1;g.magic.states[0][187].lane=2;g.magic.states[0][token].lane=1;g.magic.states[0][token2].lane=2;
 const control=structuredClone(g);control.boards[0].shift();eq(p(g,185),p(control,185)+4);eq(p(g,187),p(control,187)+4);eq(p(g,token),2);eq(p(g,token2),2);
 const duel=make(mode,[],[185,token,token2]);R.arc(duel).apply(0,134,null);eq(R.arc(duel).st(1,185).d,1);eq(R.arc(duel).st(1,token).d,0)
}
for(const mode of [0,1,2]){
 for(const r of [0,1,2]){
  const g=make(mode,[107,185,187,190,token,token2],[],r)
  g.magic.states[0][107].lane=1
  const difference=R.arc(g).score(0)-R.arc(make(mode,[185,187,190,token,token2],[],r)).score(0)
  eq(difference,9+(mode===2?4:0),'Yutar capped aura in crowded row '+r)
 }
 const g=make(mode,[107,185,token],[],1)
 eq(p(g,185),R.profiles[185][1]+(mode?4:0))
 eq(p(g,token),2)
}
console.log(count,'formation assertions')
