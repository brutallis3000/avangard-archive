import assert from 'node:assert/strict'
import * as R from './rules.mjs'
import {readFileSync} from 'node:fs'
const S=JSON.parse(readFileSync(new URL('./summons.json',import.meta.url)))
const tokenIds=Object.values(S).flat().map(x=>x.id),token=x=>tokenIds.includes(x)
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++}
const magic=(id=null,ratAura=false)=>({gods024:true,summonTest:[id,null],ratAura,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]})
const game=(id,a=[],b=[],ratAura=false)=>({boards:[a.slice(),b.slice()],rounds:[],step:0,magic:magic(id,ratAura),pass:[false,false],a:1,b:2,opener:1})
for(const [idStr,ts] of Object.entries(S)){
 const id=Number(idStr),g=game(id),old=game(null)
 R.arc(g).apply(0,id,null);R.arc(old).apply(0,id,null)
 eq(g.boards[0],[id,...ts.map(t=>t.id)])
 eq(old.boards[0],[id])
 for(const t of ts){
  eq(R.arc(g).pos(0,t.id),R.row(id));eq(R.arc(g).power(0,t.id),t.power)
  eq(R.allIds.includes(t.id),false);eq(R.checkDeck([t.id]).valid,false)
  const other=game(id);R.arc(other).apply(1,id,null);eq(other.boards[1],[id])
 }
 // Independent tokens, not resurrectable, not carried over.
 const x=ts[0].id
 const after=structuredClone(g);R.arc(after).apply(1,175,x)
 eq(after.boards[0].includes(x),false);eq(after.magic.dead[0].includes(x),false)
 eq(R.arc(after).options(0,183).includes(x),false)
 g.magic.states[0][x].shield=5;g.magic.states[0][x].shieldRound=1;g.rounds.push({left:g.boards[0],right:g.boards[1]})
 eq(R.carryOver(g)[0].some(token),false);eq(g.magic.discard[0].some(token),false)
}
const rats=S[120].map(t=>t.id),t=rats[0],u=rats[1]
for(const id of [11,19,17,36,194,110]){
 const g=game(null,[id]),z=R.arc(g),a=z.power(0,id);g.boards[0].push(t);g.magic.states[0][t]={d:0,plus:0,lane:R.row(id)}
 eq(R.arc(g).power(0,id),a-3);g.boards[0].pop();eq(R.arc(g).power(0,id),a)
}
for(const id of [12,39]){
 const g=game(null,[id]),a=R.arc(g).power(0,id);g.boards[0].push(t);g.magic.states[0][t]={d:0,plus:0,lane:R.row(id)}
 eq(R.arc(g).power(0,id),a+2);g.boards[0].push(u);g.magic.states[0][u]={d:0,plus:0,lane:R.row(id)}
 eq(R.arc(g).power(0,id),a);g.boards[0].pop();eq(R.arc(g).power(0,id),a+2)
}
let g=game(null,[107,t]);g.magic.states[0][t]={d:0,plus:0,lane:1};eq(R.arc(g).power(0,t),6);g.boards[0].push(u);g.magic.states[0][u]={d:0,plus:0,lane:1};eq(R.arc(g).power(0,t),2);
g=game(120,[],[72]);R.arc(g).apply(0,120,null);eq(g.boards[0],[120])
g=game(119,[],[72]);R.arc(g).apply(0,119,null);eq(g.boards[0],[119])
g=game(67,[],[5]);R.arc(g).apply(0,67,null);eq(R.arc(g).st(1,5).mute,false)
g=game(null,[],[5]);R.arc(g).apply(0,67,5);eq(R.arc(g).st(1,5).mute,true)
g=game(120,[19],[],true);R.arc(g).apply(0,120,null);eq(R.arc(g).power(0,19),6);eq(R.arc(g).power(0,t),2)
g=game(120,[19],[],false);R.arc(g).apply(0,120,null);eq(R.arc(g).power(0,19),4);
g=game(null,[t,u]);R.arc(g).apply(0,180,t);eq(R.arc(g).st(0,t).shield,4);R.arc(g).apply(1,175,t);eq(g.boards[0].includes(t),true);eq(R.arc(g).power(0,u),2)
g=game(null,[t,u]);g.magic.states[0][t]={d:0,plus:6,lane:0};R.arc(g).apply(1,179,t);eq(R.arc(g).pos(0,t),1);eq(R.arc(g).pos(0,u),0)
let scenarios=0,plays=0
for(const id of R.allIds){
 for(const [a,b] of [[[t,u,5],[t,u,17]], [[u,12,17],[t,19,26]]]){
  if(a.includes(id)||b.includes(id))continue
  const g=game(null,a,b);const z=R.arc(g);let ps=z.plans(0,id);if(!ps.length&&!R.isSpell(id))ps=[null];if(!ps.length)continue
  scenarios++
  for(const plan of ps.slice(0,8)){
    const state=structuredClone(g);R.arc(state).apply(0,id,plan)
    const z2=R.arc(state)
    for(let side=0;side<2;side++){
      eq(Number.isFinite(z2.score(side)),true);eq(new Set(state.boards[side]).size,state.boards[side].length);eq(state.magic.dead[side].some(token),false);eq(state.magic.discard[side].some(token),false)
    }plays++
  }
 }
}
console.log(n,'assertions;',scenarios,'scenarios;',plays,'legal plays')
