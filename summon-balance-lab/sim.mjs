import * as R from './rules.mjs';
import {buildRaven,applyDuelTurn,lockHand} from './game.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const {arc,divines,divine,isSpell,profiles,cost,checkDeck,carryOver,carryRating}=R;
let seed=12345678;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
Math.random=rand;
// Use reproducible RNG in the imported game (crypto RNG used by deck generator and dealing).
Object.defineProperty(globalThis,'crypto',{value:{getRandomValues(a){for(let j=0;j<a.length;j++)a[j]=Math.floor(rand()*4294967296);return a}}});
const shuffle=a=>{a=[...a];for(let j=a.length-1;j>0;j--){let k=Math.floor(rand()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a};
const magic=()=>({gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]});
const stat=d=>({initial:d.slice(),cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0,plain:false});
const value=i=>isSpell(i)?6:profiles[i][1]+(divine(i)?4:0);
function deal(d){let god=d.find(divine),rest=shuffle(d.filter(i=>i!==god));return [...shuffle([god,...rest.slice(0,9)]),...rest.slice(9)]}
function clone(g){return {...g,boards:g.boards.map(x=>x.slice()),magic:{...g.magic,states:g.magic.states.map(x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,{...v}]))),held:g.magic.held.map(x=>({...x})),dead:g.magic.dead.map(x=>x.slice()),discard:g.magic.discard.map(x=>x.slice()),casts52:g.magic.casts52.slice(),recent:[]}}}
function plans(z,s,i){
 let t=z.plans(s,i); if(i===174){const seen=new Set();t=t.filter(v=>{let r=z.pos(1-s,v);if(seen.has(r))return false;seen.add(r);return true})}
 if(i===173&&t.length>10){ // strongest candidate volleys, plus diverse targets
  const p=new Map(z.options(s,i).map(v=>[v,z.power(1-s,v)]));
  t=t.map(v=>[v,v.reduce((sum,id)=>sum+Math.min(4,p.get(id)||0),0)+new Set(v).size]).sort((a,b)=>b[1]-a[1]).slice(0,10).map(a=>a[0]);
 }
 if(i===198&&t.length>5)t=t.slice(0,5);
 if(!t.length&&!isSpell(i))t=[null];return t
}
function choose(g,s){
 const z=arc(g),opp=1-s,lead=z.score(s)-z.score(opp),spare=g.hands[s].length-g.hands[opp].length,hand=g.hands[s],danger=(s?g.wa:g.wb)>=1,finish=(s?g.wb:g.wa)>=1,passed=g.pass[opp];
 if(passed&&(lead>0||lead===0&&finish&&!danger))return null;
 if(!hand.length)return null;
 const choices=[];
 for(const i of hand){for(const v of plans(z,s,i)){
  const next=clone(g);const sim=arc(next);sim.apply(s,i,v,true);
  const margin=sim.score(s)-sim.score(opp),gain=margin-lead;
  const defensive=(!passed&&[180,182].includes(i))?z.protectionValue(i,v,lead)*.65:0;
  let future=carryRating(g,next,s,i,v);
  let costPenalty= (danger&&finish||passed)?0:.28*value(i);
  // Don't waste strong opening effects on an empty field; save gods for meaningful boards.
  const early=divine(i)&&g.boards[s].length+g.boards[opp].length<3?2.7:0;
  choices.push({i,v,margin,score:gain+defensive+future-costPenalty-early});
 }}
 if(!choices.length)return null;
 if(passed){let win=choices.filter(x=>x.margin>0).sort((a,b)=>value(a.i)-value(b.i)||a.margin-b.margin)[0];if(win)return win;
    if(!danger&&lead< -12&&spare<=0)return null;
 }else if(!danger){
  if(lead>=9&&spare<=0||lead>=6&&spare<0)return null;
  if(lead< -10&&spare<=0&&choices.every(m=>m.margin<=0)||lead< -5&&spare<0&&hand.length<=7)return null;
  if(!g.rounds.length&&hand.length<=6&&lead>0&&spare<=0)return null;
 }
 return choices.sort((a,b)=>b.score-a.score||value(a.i)-value(b.i)||a.i-b.i)[0];
}
function game(a,b,start,randomSeed,testIds,ratAura,formationTest=2,auraTest=0,tokenPowerTest=0){
 seed=randomSeed;
 const g={magic:{...magic(),summonTest:testIds,ratAura,formationTest,auraTest,tokenPowerTest},tactical:true,starter:start+1,opener:start+1,drawn:[a.slice(0,10),b.slice(0,10)],a:1,b:2,boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:start+1,step:0,hands:[a.slice(0,10),b.slice(0,10)],stocks:[a.slice(10),b.slice(10)],swaps:[0,0],stats:[stat(a),stat(b)]};
 let moves=0;const metrics=[0,1].map(()=>({maxAura:0,maxPower:0,maxTokens:0,tokenTicks:0,auraSum:0,high:0}));while(!g.done){
  if(++moves>60)throw Error('loop '+JSON.stringify(g));
  if(g.prep){for(let s of [0,1])if(g.prep&&!g.prep[s])lockHand(g,s,[]);continue}
  const s=g.turn===1?0:1,m=choose(g,s);
  if(!m){applyDuelTurn(g,'pass');continue}
  applyDuelTurn(g,'play',m.i,m.v);
  if(!g.done&&!g.prep){
   const z=arc(g);
   for(let side=0;side<2;side++){
    const ts=g.boards[side].filter(i=>i>=400&&i<=411),o=metrics[side];o.maxTokens=Math.max(o.maxTokens,ts.length);
    for(const i of ts){const tr={};const p=z.power(side,i,undefined,tr);o.maxAura=Math.max(o.maxAura,tr.aura||0);o.maxPower=Math.max(o.maxPower,p);o.tokenTicks++;o.auraSum+=tr.aura||0;o.high+=Number(tr.aura>2);}
   }
  }
 }
 return [Math.sign(g.wa-g.wb),g.rounds.reduce((n,r)=>n+r.a-r.b,0),g.moves||[],metrics];
}


const decks=JSON.parse(readFileSync('summon-balance-lab/decks.json'));
const summonIds=[26,67,95,119,120,122,125,130,148],units=summonIds.filter(i=>!divine(i));
const buffs=[1,9,10,56,79,82,87,99,103,90,55,75];
const counters=[174,175,177,178,14,35,47,111,27,126,159,80];
function make(god,kind){
 const recipe=decks[god][Math.floor(rand()*decks[god].length)];
 if(kind==='normal')return recipe.slice();
 const deck=[god];
 const add=i=>{if(R.allIds.includes(i)&&!deck.includes(i)&&!divine(i)&&deck.filter(isSpell).length+Number(isSpell(i))<=4&&deck.reduce((a,x)=>a+cost(x),0)+cost(i)+2*(19-deck.length)<=100){deck.push(i);return true}return false};
 if(kind==='swarm'){
  for(const i of shuffle(units))if(deck.length<7)add(i);
  for(const i of shuffle(buffs.filter(i=>i!==90)))if(deck.filter(x=>buffs.includes(x)).length<6)add(i);
  if(rand()<.4)add(90);
 }else{
  for(const i of shuffle(counters))if(deck.filter(x=>counters.includes(x)).length<6)add(i);
 }
 for(const i of shuffle(recipe))if(deck.length<20)add(i);
 for(const i of shuffle(R.allIds).sort((a,b)=>cost(a)-cost(b)))if(deck.length<20)add(i);
 if(deck.length!==20||!checkDeck(deck).valid)throw Error('deck invalid '+JSON.stringify(deck));
 if(kind==='swarm'&&(deck.filter(i=>units.includes(i)).length<5||deck.filter(i=>buffs.includes(i)).length<5))throw Error('weak stress deck');
 return deck;
}
const shard=Number(process.argv[2]||0),shards=Number(process.argv[3]||9),cases=Number(process.argv[4]||1250);
const from=Number(process.argv[5]||0),suffix=from?"extra-":"";
const out=[];
for(let j=from+shard;j<cases;j+=shards){
 seed=9320000+j*7919;
 const a=divines[j%14],b=divines[Math.floor(rand()*14)];
 const phase=j%10,kindA=phase<8?'swarm':'normal',kindB=phase<5?'normal':phase<7?'counter':phase===7?'swarm':'normal';
 const da=make(a,kindA),db=make(b,kindB),aa=deal(da),bb=deal(db),s=Math.floor(rand()*4294967296);
 for(let first=0;first<2;first++){
  const modes=[];
  for(let mode=0;mode<5;mode++){
   // 0: old card abilities, same optimized decks; 1: best prior rule; 2: combined caps;
   // 3: combined + smaller multispawns (+ all rats consistent); 4: combined + all tokens -1.
   const [w,m,ms,metrics]=game(aa,bb,first,s,mode===0?[[],[]]:[summonIds,summonIds],true,2,mode===1?2:4,mode===3?1:mode===4?2:0);
   modes.push({w,m,metrics});
  }
  out.push({j,a,b,kindA,kindB,first,modes});
 }
 if(out.length%20===0)writeFileSync('summon-balance-lab/result-'+suffix+shard+'.json',JSON.stringify(out));
}
writeFileSync('summon-balance-lab/result-'+suffix+shard+'.json',JSON.stringify(out));
