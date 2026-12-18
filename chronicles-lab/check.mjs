import assert from 'node:assert/strict'
import * as R from './rules.mjs'
import {chronicles,tokens,isToken,isChronicle} from './chronicles-data.mjs'
import {applyDuelTurn} from './game.mjs'
let n=0
const check=(x,y)=>{assert.deepEqual(x,y);n++}
const magic=()=>({gods024:true,summon025:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]})
const game=(a=[],b=[],stock=[],hand=[])=>({boards:[a,b],rounds:[],step:0,magic:magic(),pass:[false,false],a:1,b:2,opener:1,stocks:[stock,[]],hands:[hand,[]]})
let g=game()
R.arc(g).apply(0,120,null)
check(g.boards[0],[120,400,401])
check(R.arc(g).power(0,400),2);check(R.arc(g).power(0,401),2)
check(R.arc(g).pos(0,400),0);check(R.arc(g).pos(0,401),0)
check(R.arc(g).power(0,120),9)
check(R.arc(g).score(0)-R.arc(g).initiative(0),13)
R.arc(g).apply(1,174,400)
check(g.boards[0],[120]);check(g.magic.dead[0],[]);check(R.arc(g).options(0,183),[])
g=game();R.arc(g).apply(0,120,null);g.magic.states[0][400].shieldRound=1;g.magic.states[0][400].shield=5;g.rounds.push({left:g.boards[0],right:g.boards[1]})
check(R.carryOver(g)[0],[]);check(g.magic.discard[0],[120])
g=game([], [72]);R.arc(g).apply(0,120,null);check(g.boards[0],[120])
g=game();g.magic.summon025=false;R.arc(g).apply(0,120,null);check(g.boards[0],[120])
// Dynamic row-count bonuses; each token has its own damage/status.
for(const [id,delta] of [[11,3],[19,3],[17,3],[36,3],[194,3],[110,3]]){
 g=game([id]);let a=R.arc(g).power(0,id)
 g.boards[0].push(400);g.magic.states[0][400]={d:0,plus:0,lane:R.row(id)}
 check(R.arc(g).power(0,id),a-delta)
 g.boards[0].pop();check(R.arc(g).power(0,id),a)
}
for(const id of [12,39]){
 g=game([id]);const a=R.arc(g).power(0,id);g.boards[0].push(400);g.magic.states[0][400]={d:0,plus:0,lane:R.row(id)}
 check(R.arc(g).power(0,id),a+2)
 g.boards[0].push(401);g.magic.states[0][401]={d:0,plus:0,lane:R.row(id)}
 check(R.arc(g).power(0,id),a)
 g.boards[0].pop();check(R.arc(g).power(0,id),a+2)
}
g=game([26]);let a=R.arc(g).power(0,26);g.boards[0].push(400,401);for(const x of [400,401])g.magic.states[0][x]={d:0,plus:0,lane:2};check(R.arc(g).power(0,26),a+2)
g=game([105,17]);let a1=R.arc(g).power(0,17);g.boards[0].push(400);g.magic.states[0][400]={d:0,plus:0,lane:2};check(R.arc(g).power(0,17),a1-7)
g=game([107,400]);g.magic.states[0][400]={d:0,plus:0,lane:1};check(R.arc(g).power(0,400),6);g.boards[0].push(401);g.magic.states[0][401]={d:0,plus:0,lane:1};check(R.arc(g).power(0,400),2)
g=game([120,400,401]);R.arc(g).apply(1,175,400);check(g.boards[0],[120,401]);check(R.arc(g).power(0,401),2)
for(const token of tokens){check(R.allIds.includes(token.id),false);check(R.checkDeck([token.id]).valid,false)}
for(const c of chronicles){
 check(R.allIds.includes(c.id),true);check(R.cost(c.id),c.cost)
 let g=game([5],[400],[...new Set([c.partner??6,6,120])],[c.id,7]);let z=R.arc(g)
 if(c.type==='summon'){
  z.apply(0,c.id,null);check(g.boards[0],[5,...c.tokens]);check(g.hands[0],[c.id,7]);check(g.magic.casts52,[0,0])
 }else if(c.type==='reserve'){
  let valid=z.options(0,c.id);check(valid.includes(120),false);check(valid.length>0,true);let v=valid[0];z.apply(0,c.id,v);check(g.stocks[0].includes(v),false);check(g.boards[0].includes(v),true);check(g.magic.casts52,[0,0])
 }else if(c.type==='boost'){
  let before=z.power(0,5);z.apply(0,c.id,5);check(R.arc(g).power(0,5),before+c.base+(c.partner===5?c.extra:0))
 }else{
  z.apply(0,c.id,400);check(g.boards[1],[]);check(g.magic.dead[1],[])
 }
 let g2=game([5],[6],[7],[c.id]);assert.throws(()=>R.arc(g2).apply(0,c.id,9999));n++
}
check(R.checkDeck([173,174,300,301,302]).error,'Не больше четырёх заклинаний')
g=game([400,401]);R.arc(g).apply(0,180,400);check(R.arc(g).st(0,400).shield,4);R.arc(g).apply(1,175,400);check(g.boards[0].includes(400),true);check(R.arc(g).power(0,401),2)
g=game([400]);g.magic.states[0][400]={d:1,plus:0,lane:0};R.arc(g).apply(0,181,400);check(R.arc(g).st(0,400).d,0);check(R.arc(g).power(0,400)>2,true)
g=game([400,401]);g.magic.states[0][400]={d:0,plus:6,lane:0};R.arc(g).apply(1,179,400);check(R.arc(g).pos(0,400),1);check(R.arc(g).pos(0,401),0)
g=game([400]);R.arc(g).apply(0,182,400);R.arc(g).apply(1,175,400);check(g.boards[0].includes(400),true)
g=game([5],[6],[67,7],[332,9])
Object.assign(g,{tactical:true,starter:1,turn:1,wa:0,wb:0,swaps:[0,0],stats:[{initial:[332,9,67,7],cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0},{initial:[6],cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0}]})
g.hands[1]=[7]
applyDuelTurn(g,'play',332,67)
check(g.hands[0],[9]);check(g.stocks[0],[7]);check(g.boards[0],[5,67]);check(g.turn,2);check(g.stats[0].cards,1);check(g.magic.states[1][6]?.mute??false,false)


// Each active unit/spell/event is exercised with summoned creatures on both sides.
let tested=0, moves=0
for(const id of R.allIds){
 for(const [a,b] of [[[400,401,5],[400,401,17]], [[401,12,17],[400,19,26]]]){
  if(a.includes(id)||b.includes(id)||id===120&&a.some(isToken))continue
  const g=game(a.slice(),b.slice(),[6,7,67,125],[id])
  const z=R.arc(g);let plans=z.plans(0,id)
  if(!plans.length&&!R.isSpell(id))plans=[null]
  if(!plans.length)continue
  tested++
  for(const plan of plans.slice(0,8)){
   const state=structuredClone(g)
   R.arc(state).apply(0,id,plan)
   const z2=R.arc(state)
   for(let side=0;side<2;side++){
    check(Number.isFinite(z2.score(side)),true)
    check(new Set(state.boards[side]).size,state.boards[side].length)
    check(state.magic.dead[side].some(isToken),false)
    check(state.magic.discard[side].some(isToken),false)
   }
   moves++
  }
 }
}
console.log(n,'assertions;',tested,'card/board scenarios;',moves,'legal plays with summoned units')

