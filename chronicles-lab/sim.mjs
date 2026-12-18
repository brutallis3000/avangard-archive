import * as R from './rules.mjs';
import {buildRaven,applyDuelTurn,lockHand} from './game.mjs';
import {chronicles,isChronicle,isToken} from './chronicles-data.mjs';
import {readFileSync,writeFileSync} from 'node:fs';
const {arc,divines,divine,isSpell,profiles,cost,checkDeck,carryOver,carryRating}=R;
let seed=12345678;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
Math.random=rand;
// Use reproducible RNG in the imported game (crypto RNG used by deck generator and dealing).
Object.defineProperty(globalThis,'crypto',{value:{getRandomValues(a){for(let j=0;j<a.length;j++)a[j]=Math.floor(rand()*4294967296);return a}}});
const shuffle=a=>{a=[...a];for(let j=a.length-1;j>0;j--){let k=Math.floor(rand()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a};
const magic=()=>({gods024:true,summon025:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]});
const stat=d=>({initial:d.slice(),cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0,plain:false});
const value=i=>isSpell(i)?6:profiles[i][1]+(divine(i)?4:0);
function deal(d){let god=d.find(divine),rest=shuffle(d.filter(i=>i!==god));return [...shuffle([god,...rest.slice(0,9)]),...rest.slice(9)]}
function clone(g){return {...g,hands:g.hands.map(x=>x.slice()),stocks:g.stocks.map(x=>x.slice()),boards:g.boards.map(x=>x.slice()),magic:{...g.magic,states:g.magic.states.map(x=>Object.fromEntries(Object.entries(x).map(([k,v])=>[k,{...v}]))),held:g.magic.held.map(x=>({...x})),dead:g.magic.dead.map(x=>x.slice()),discard:g.magic.discard.map(x=>x.slice()),casts52:g.magic.casts52.slice(),recent:[]}}}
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
function game(a,b,start,randomSeed){
 seed=randomSeed;
 const g={magic:magic(),tactical:true,starter:start+1,opener:start+1,drawn:[a.slice(0,10),b.slice(0,10)],a:1,b:2,boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:start+1,step:0,hands:[a.slice(0,10),b.slice(0,10)],stocks:[a.slice(10),b.slice(10)],swaps:[0,0],stats:[stat(a),stat(b)]};
 let moves=0;while(!g.done){
  if(++moves>60)throw Error('loop '+JSON.stringify(g));
  if(g.prep){for(let s of [0,1])if(g.prep&&!g.prep[s])lockHand(g,s,[]);continue}
  const s=g.turn===1?0:1,m=choose(g,s);
  if(!m){applyDuelTurn(g,'pass');continue}
  applyDuelTurn(g,'play',m.i,m.v);
 }
 return [Math.sign(g.wa-g.wb),g.rounds.reduce((n,r)=>n+r.a-r.b,0),g.moves||[]];
}

const decks=JSON.parse(readFileSync('chronicles-lab/base-decks.json'));
const pairs=[];for(let a=0;a<divines.length;a++)for(let b=a+1;b<divines.length;b++)pairs.push([divines[a],divines[b]]);
function withChronicles(d,n){
 let deck=d.slice()
 for(let k=0;k<n;k++){
   let added=false;
   for(const c of shuffle(chronicles.filter(x=>!deck.includes(x.id)))){
     const choices=shuffle(deck.filter(i=>!divine(i)&&!isChronicle(i))).sort((a,b)=>Math.abs(cost(a)-c.cost)-Math.abs(cost(b)-c.cost))
     for(const i of choices){
       const next=deck.map(x=>x===i?c.id:x),validation=checkDeck(next)
       if(validation.valid){deck=next;added=true;break}
       if(validation.spells>4)continue
       const budget=validation.spent-100;
       if(!(budget>0))continue
       for(const j of shuffle(next.filter(x=>!divine(x)&&!isSpell(x))).sort((a,b)=>cost(b)-cost(a))){
         const alt=shuffle(R.allIds.filter(x=>!divine(x)&&!isSpell(x)&&!next.includes(x)&&cost(x)<=cost(j)-budget)).sort((a,b)=>cost(b)-cost(a))[0]
         if(alt==null)continue
         const repaired=next.map(x=>x===j?alt:x)
         if(checkDeck(repaired).valid){deck=repaired;added=true;break}
       }
       if(added)break
     }
     if(added)break
   }
   if(!added)throw Error('deck construction failed')
 }
 return deck
}
const shard=Number(process.argv[2]||0),shards=Number(process.argv[3]||1),deals=Number(process.argv[4]||56);
const result=[],usage={},byCount={},cases={}
for(let j=shard;j<pairs.length;j+=shards){const [a,b]=pairs[j];let w=0,l=0,t=0,margin=0;
 for(let k=0;k<deals;k++){
  seed=500000+j*1000+k;
  // 0v2, 2v2, 4v2, 2v0, 2v4. All gods tested on both sides and both initiatives.
  const [na,nb]=[[0,2],[2,2],[4,2],[2,0],[2,4]][k%5];
  const xa=withChronicles(decks[a][Math.floor(rand()*decks[a].length)],na),xb=withChronicles(decks[b][Math.floor(rand()*decks[b].length)],nb);
  let da=deal(xa),db=deal(xb),s=Math.floor(rand()*4294967296);
  for(let first=0;first<2;first++){
   const [x,m,moves]=game(da,db,first,s);if(x>0)w++;else if(x<0)l++;else t++;margin+=m;
   const keys=[na,nb];for(let side=0;side<2;side++){
    const cnt=keys[side];const o=byCount[cnt]??={w:0,l:0,t:0};o[x===0?'t':x===(side===0?1:-1)?'w':'l']++;
    for(const id of (side===0?xa:xb).filter(isChronicle)){const u=usage[id]??={inDeck:0,played:0,w:0,l:0,t:0};u.inDeck++}
   }
   for(const v of moves){if(!isChronicle(v[3]))continue;const u=usage[v[3]];u.played++;u[x===0?'t':x===(v[2]===0?1:-1)?'w':'l']++}
   const label=na+'v'+nb,ca=cases[label]??={w:0,l:0,t:0};ca[x===0?'t':x===1?'w':'l']++
  }
 }
 result.push({a,b,w,l,t,margin});console.log(JSON.stringify({a,b,w,l,t,margin}));
 writeFileSync('chronicles-lab/result-'+shard+'.json',JSON.stringify({result,usage,byCount,cases}));
}
