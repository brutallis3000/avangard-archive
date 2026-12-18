import assert from 'node:assert/strict'
import * as R from './rules.mjs'
let count=0
const eq=(a,b)=>{assert.equal(a,b);count++}
const flags={gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]],formationTest:2,ratAura:true,summonTest:[[26,67,95,119,120,122,125,130,148],[]]}
const make=(mode,our=[],enemy=[])=>{
 const g={boards:[our.slice(),enemy.slice()],rounds:[],step:0,magic:{...structuredClone(flags),auraTest:mode},pass:[false,false],a:1,b:2,opener:1}
 for(let s=0;s<2;s++)for(const id of g.boards[s])g.magic.states[s][id]={d:0,plus:0,lane:R.row(id)}
 return g
}
const p=(g,i)=>R.arc(g).power(0,i)
const a=[120,405,406,1,9,87,99]
for(let mode=0;mode<4;mode++){
 const g=make(mode,a),z=R.arc(g)
 eq(p(g,405),[6,6,6,4][mode]);eq(p(g,406),[6,6,2,4][mode]);
 eq(p(g,120),9)
 g.magic.states[0][405].plus=3;eq(p(g,405),[9,9,9,7][mode]);
 g.magic.states[0][405].d=1;eq(p(g,405),[8,8,8,6][mode]);
 const h=make(mode,[9,19,11,1,405,406]); // first three eligible normal cards in the same row
 const tr={};R.arc(h).power(0,405,undefined,tr); // Mary is already an aura here.
 eq(tr.aura,[2,1,2,2][mode]);
}
for(const mode of [0,1,2,3]){
 const g=make(mode,[113,405,406]),z=R.arc(g);eq(p(g,405),mode===3?4:5);eq(p(g,406),mode===3?4:5);
}
const g=make(3,a,[14]);g.magic.states[1][14].lane=0;
eq(p(g,405),3);g.magic.states[0][405].plus=3;eq(p(g,405),6);
const h=make(2,a);h.magic.states[0][9].mute=true;eq(p(h,405),5);eq(p(h,406),2);
h.boards[0]=h.boards[0].filter(x=>x!==405);eq(p(h,406),5)
const k=make(3,a);k.magic.states[0][405].strip=true;eq(p(k,405),2);
console.log(count,'aura assertions')
