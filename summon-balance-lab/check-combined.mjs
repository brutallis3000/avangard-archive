import assert from 'node:assert/strict'
import * as R from './rules.mjs'
import {readFileSync} from 'node:fs'
const S=JSON.parse(readFileSync(new URL('./summons.json',import.meta.url)))
const specs=Object.values(S).flat(),small=new Set([400,402,403,405,406,409,410])
let count=0;const eq=(a,b)=>{assert.deepEqual(a,b);count++}
const baseFlags={gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]],formationTest:2,ratAura:true,summonTest:[Object.keys(S).map(Number),Object.keys(S).map(Number)],auraTest:4}
function make(variant,our=[],enemy=[]){const g={boards:[our.slice(),enemy.slice()],rounds:[],step:0,magic:{...structuredClone(baseFlags),tokenPowerTest:variant},pass:[false,false],a:1,b:2,opener:1};for(let side=0;side<2;side++)for(const id of g.boards[side])g.magic.states[side][id]={d:0,plus:0,lane:R.row(id)};return g}
function expected(t,v){return t.power-(v===2||v===1&&small.has(t.id)?1:0)}
for(const v of [0,1,2]){
 for(const t of specs){
  const g=make(v,[t.id],[t.id]),z=R.arc(g)
  eq(z.power(0,t.id),expected(t,v));eq(z.power(1,t.id),expected(t,v));eq(R.profiles[t.id][1],t.power)
  g.magic.states[0][t.id].plus=3;eq(z.power(0,t.id),expected(t,v)+3);
  g.magic.states[0][t.id].d=1;eq(z.power(0,t.id),expected(t,v)+2);
  g.magic.states[0][t.id].plus=0;g.magic.states[0][t.id].d=0;g.magic.states[0][t.id].strip=true;eq(z.power(0,t.id),expected(t,v))
 }
 for(const [idText,ts] of Object.entries(S)){
  let id=Number(idText),g=make(v);R.arc(g).apply(0,id,null);eq(g.boards[0],[id,...ts.map(t=>t.id)])
  for(const t of ts){eq(R.arc(g).power(0,t.id),expected(t,v));eq(R.arc(g).pos(0,t.id),R.row(id))}
  g=make(v);g.magic.summonTest=[[],[]];if(id===67)continue;R.arc(g).apply(0,id,null);eq(g.boards[0],[id])
 }
 const g=make(v,[120,405,406,1,9,87,99]),z=R.arc(g),trace={}
 eq(z.power(0,405,undefined,trace),v?3:4);eq(trace.aura,2);eq(z.power(0,406),v?1:2)
 g.magic.states[0][405].plus=4;eq(z.power(0,405),v?7:8)
 // If first token goes away the next token can get at most +2.
 g.boards[0]=g.boards[0].filter(x=>x!==405);eq(R.arc(g).power(0,406),v?3:4)
}
console.log(count,'combined assertions')
