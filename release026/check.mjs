import assert from 'node:assert/strict';
import * as R from './edge/rules.mjs';import * as C from './client-engine.mjs';import * as O from '../release025/edge/rules.mjs';
import {ravenTurn} from './edge/game.mjs';import {match} from './edge/match.mjs';
let n=0;const eq=(a,b)=>{assert.deepEqual(a,b);n++};
const ids=[26,67,95,119,120,122,125,130,148];
function game(boards=[[],[]],dead=[[],[]],discard=[[],[]],enabled=true){return {magic:{gods026:enabled,gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead,discard,summon025:true,summonTest:[ids,ids],ratAura:true,formationTest:2,auraTest:4,tokenPowerTest:2},tactical:true,opener:1,a:1,b:2,boards,pass:[false,false],rounds:[],step:0,hands:[[],[]],stocks:[[],[]]}}
const apply=(g,s,i,t=null)=>R.arc(g).apply(s,i,t);
const parity=(g)=>{const a=R.arc(structuredClone(g)),b=C.arc(structuredClone(g));for(let s=0;s<2;s++){eq(a.score(s),b.score(s));for(const i of g.boards[s]){eq(a.power(s,i),b.power(s,i));eq(a.pos(s,i),b.pos(s,i))}eq(a.options(s,24),b.options(s,24))}};
for(const board of [[[],[]],[[28],[72]],[[28,11],[43]]])for(const dead of [[[],[]],[[11,8,2,400,24,183],[14]],[[28,29,17],[]]]){
 const g=game(structuredClone(board),structuredClone(dead));parity(g);const opts=R.arc(g).options(0,24);
 for(const v of opts.length?opts:[null]){const x=structuredClone(g),y=structuredClone(g);R.arc(x).apply(0,24,v);C.arc(y).apply(0,24,v);eq(x.boards,y.boards);eq(x.magic.dead,y.magic.dead);eq(x.magic.discard,y.magic.discard);eq(x.magic.states,y.magic.states);eq(x.magic.fx.returned,y.magic.fx.returned);parity(x)}
}
let g=game([[],[]],[[400,106,183,28,8,2],[]],[[28],[]]);eq(R.arc(g).options(0,24),[28,8,2]);assert.throws(()=>apply(g,0,24,400));n++;assert.throws(()=>apply(g,0,24,null));n++;apply(g,0,24,2);eq(g.boards[0],[24,2]);eq(g.magic.dead[0],[400,106,183,28,8]);eq(g.magic.fx.returned,2);eq(R.arc(g).options(0,24),[]);parity(g);
g=game([[],[]],[[8,28,11],[]]);apply(g,0,24,11);eq(g.magic.states[0][11].plus,2);eq(R.arc(g).power(0,11),R.profiles[11][1]+5);parity(g);
g=game([[],[72]],[[28],[]]);eq(R.arc(g).options(0,24),[]);apply(g,0,24);eq(g.boards[0],[24]);parity(g);
g=game();apply(g,0,106);eq(g.boards[0],[106,412]);eq(R.arc(g).power(0,412),2);eq(R.allIds.includes(412),false);eq(C.allIds.includes(412),false);parity(g);
g=game([[28,31,97,102,2,66,86],[]]);apply(g,0,106);eq(g.magic.fx.summoned,[412]);parity(g);const a=R.arc(g);for(const i of g.boards[0]){const t={};a.power(0,i,undefined,t);if(i===412)assert(t.aura<=2)}n++;
g=game([[],[72]]);apply(g,0,106);eq(g.boards[0],[106]);parity(g);
g=game();apply(g,0,106);apply(g,1,175,412);eq(g.boards[0].includes(412),false);eq(g.magic.dead[0].includes(412),false);parity(g);
g=game();apply(g,0,106);g.rounds.push({});const next=R.carryOver(g);eq(next[0].includes(412),false);eq(g.magic.discard[0].includes(412),false);
// Old matches retain exact 0.1.25 behaviour.
for(const god of [24,106]){g=game([[28],[]],[[11],[]],[[],[]],false);const old=structuredClone(g);R.arc(g).apply(0,god,null);O.arc(old).apply(0,god,null);eq(g.boards,old.boards);eq(R.arc(g).score(0),O.arc(old).score(0));parity(g)}
// Actual Raven must select a target without throwing when Jayra has valid candidates.
g=match(106,24);g.turn=g.b;g.pass[0]=true;g.wa=g.wb=1;g.hands[1]=[24];g.stocks[1]=[];g.magic.dead[1]=[11,28];g.boards[0]=[106];g.boards[1]=[];ravenTurn(g);eq(g.boards[1].includes(24),true);eq(g.boards[1].length,2);eq(g.magic.fx.returned!=null,true);parity(g);
console.log(n,'assertions passed');
