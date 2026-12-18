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
function game(a,b,start,randomSeed,testIds,ratAura,formationTest=0){
 seed=randomSeed;
 const g={magic:{...magic(),summonTest:testIds,ratAura,formationTest},tactical:true,starter:start+1,opener:start+1,drawn:[a.slice(0,10),b.slice(0,10)],a:1,b:2,boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:start+1,step:0,hands:[a.slice(0,10),b.slice(0,10)],stocks:[a.slice(10),b.slice(10)],swaps:[0,0],stats:[stat(a),stat(b)]};
 let moves=0;while(!g.done){
  if(++moves>60)throw Error('loop '+JSON.stringify(g));
  if(g.prep){for(let s of [0,1])if(g.prep&&!g.prep[s])lockHand(g,s,[]);continue}
  const s=g.turn===1?0:1,m=choose(g,s);
  if(!m){applyDuelTurn(g,'pass');continue}
  applyDuelTurn(g,'play',m.i,m.v);
 }
 return [Math.sign(g.wa-g.wb),g.rounds.reduce((n,r)=>n+r.a-r.b,0),g.moves||[]];
}

const decks=JSON.parse(readFileSync('formation-lab/decks.json'));
const variants=[[26,0],[67,0],[95,0],[119,0],[120,0],[120,1],[122,0],[125,0],[130,0],[148,0]];
function include(deck,id){
 if(deck.includes(id))return deck
 const choices=shuffle(deck.filter(i=>!divine(i)&&!isSpell(i)&&!summonIds.includes(i))).sort((a,b)=>Math.abs(cost(a)-cost(id))-Math.abs(cost(b)-cost(id)))
 for(const i of choices){const next=deck.map(x=>x===i?id:x);if(checkDeck(next).valid)return next}
 // Make a single small legal budget repair if no equal slot exists.
 for(const i of choices){
  const next=deck.map(x=>x===i?id:x),invalid=checkDeck(next)
  if(!(invalid.spent>100))continue
  const gap=invalid.spent-100;
  for(const j of shuffle(next.filter(x=>x!==id&&!divine(x)&&!isSpell(x)&&!summonIds.includes(x))).sort((a,b)=>cost(b)-cost(a))){
   const replacement=shuffle(R.allIds.filter(x=>!divine(x)&&!isSpell(x)&&!next.includes(x)&&cost(x)<=cost(j)-gap)).sort((a,b)=>cost(b)-cost(a))[0]
   if(replacement!=null){const repaired=next.map(x=>x===j?replacement:x);if(checkDeck(repaired).valid)return repaired}
  }
 }
 throw Error('cannot fit card '+id)
}

const summonIds=[26,67,95,119,120,122,125,130,148]
const units=summonIds.filter(i=>!divine(i))
const pairs=[];for(let a=0;a<divines.length;a++)for(let b=a+1;b<divines.length;b++)pairs.push([divines[a],divines[b]]);
const shard=Number(process.argv[2]||0),shards=Number(process.argv[3]||1),deals=Number(process.argv[4]||20);
const result=[];
for(let j=shard;j<pairs.length;j+=shards){
 const [a,b]=pairs[j];let base={w:0,l:0,t:0,margin:0},variant={w:0,l:0,t:0,margin:0},soft={w:0,l:0,t:0,margin:0},plays={}
 for(let k=0;k<deals;k++){
   seed=920000+j*1000+k;
   let da=decks[a][Math.floor(rand()*24)].slice(),db=decks[b][Math.floor(rand()*24)].slice();
   // half unchanged realistic deck recipes; half add 2 candidate units per deck,
   // so the same recipes test mass summon in multiple rows. Avoid duplicating an existing selected candidate.
   if(k%2===1){
    for(const i of shuffle(units).slice(0,2))da=include(da,i)
    for(const i of shuffle(units).slice(0,2))db=include(db,i)
   }
   if(!checkDeck(da).valid||!checkDeck(db).valid)throw Error('invalid deck');
   const aa=deal(da),bb=deal(db),s=Math.floor(rand()*4294967296);
   for(let first=0;first<2;first++){
    const [x,m]=game(aa,bb,first,s,[summonIds,summonIds],true,0),[y,v,ms]=game(aa,bb,first,s,[summonIds,summonIds],true,1),[z,w]=game(aa,bb,first,s,[summonIds,summonIds],true,2)
    base[x>0?'w':x<0?'l':'t']++;base.margin+=m
    variant[y>0?'w':y<0?'l':'t']++;variant.margin+=v;soft[z>0?'w':z<0?'l':'t']++;soft.margin+=w
    for(const q of ms){if(!summonIds.includes(q[3]))continue;plays[q[3]]=(plays[q[3]]||0)+1}
   }
 }
 const o={a,b,base,variant,soft,plays};result.push(o);console.log(JSON.stringify(o));writeFileSync('formation-lab/combined-'+shard+'.json',JSON.stringify(result))
}
