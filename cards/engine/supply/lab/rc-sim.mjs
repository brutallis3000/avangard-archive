// Duel worker. Imports the release rules directly, without patching card powers,
// effects, prices or validators. CONTROL=1 restores just the five former passives.
import {readFileSync} from 'node:fs'
import {checkDeck} from '../../rules.mjs'
import assert from 'node:assert/strict'
export const fieldIds=[68,71,81,93,102]
let state
function reset(n){state=n>>>0}
function rng(){
  let t=state=(state+0x6d2b79f5)>>>0
  t=Math.imul(t^t>>>15,t|1)
  t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/4294967296
}
Math.random=rng

globalThis.simCap=ids=>checkDeck(ids).error
const audit=process.env.AUDIT==='1'
let rules=readFileSync(new URL('../../rules.mjs',import.meta.url),'utf8')
if(process.env.CONTROL==='1'){
 assert.ok(rules.includes('const interactions=sorcery'))
 rules=rules.replace('const interactions=sorcery','const interactions=false')
}
if(!audit)rules=rules
  .replace('for(;;){let gone=[],saved=false','for(;;){let gone=[],saved=false,totals=[initiative(0),initiative(1)]')
  .replace('for(let i of B(s))if(!power(s,i)){','for(let i of B(s)){const hp=power(s,i); totals[s]+=hp; if(!hp){')
  .replace('if(!gone.length&&!saved)return','}if(!gone.length&&!saved){duel.lastMargin=totals[1]-totals[0];return}')

const url='data:text/javascript;base64,'+Buffer.from(rules).toString('base64')
let src=readFileSync(new URL('../../game.mjs',import.meta.url),'utf8')
  .replace(/const rand=n=>.*/, 'const rand=n=>Math.floor(Math.random()*n)')
  .replace("'./rules.mjs'",JSON.stringify(url))
if(!audit)src=src
  .replace('const margin=sim.score(1)-sim.score(0),gain=', 'const margin=next.lastMargin,gain=')
  .replace('Object.fromEntries(Object.entries(m).map(([k,o])=>[k,{...o}]))','cloneStatuses(m)')
  .replace('function ravenTurn(g){', 'function cloneStatuses(m){const o={};for(const k in m)o[k]={...m[k]};return o} function ravenTurn(g){')
  .replace(' const before=fieldValues(g)','')
  .replace(/^ recordMove\(g,side,k,i,target,before\)$/m,'')
  .replace(' track(g);if(!h.length)',' if(!h.length)')
src=src
  .replace('const moves=choices(g,hand)','const moves=choices(g,g.fast?shortlist(g,hand):hand)')
  .replace('const targets=i===173?z.volleys(side):z.options(side,i),rows=', 'const targets=g.fast?candidates(g,z,i):i===173?z.volleys(side):z.options(side,i),rows=')
  .replace('const z=arc(state),before=z.score(1)-z.score(0),out=[]','const z=arc(state),before=state===g?lead:z.score(1)-z.score(0),out=[]')
  .replace(/^( +)startHands\(g\)$/gm,' g.prep=[false,false]')
  .replace('h.splice(h.indexOf(i),1);v.cards++',`g.played[g.turn===1?0:1].push(i)
  if([68,71,81,93,102].includes(i)){
    const fx=g.magic.fx
    g.events.push([g.turn===1?0:1,i,fx.shift?1:0,fx.hits.length,fx.hits.reduce((n,h)=>n+h[1],0),fx.deaths.filter(d=>d[0]!==side).length,Number(fx.rewards?.some(a=>a[1]===71)||false)])
  }
  h.splice(h.indexOf(i),1);v.cards++`)
  .replace('let cheapest=Infinity,winning',`if(g.fast) {
    if(passed&&!danger&&spare<=0&&lead< -8&&!moves.some(m=>m.margin===0))return pass()
    const best=short[0]
    if(passed&&danger&&lead===0&&best.margin<=0&&hand.length===1)return pass()
    if(!danger&&!passed&&best.score<=0&&lead>0)return pass()
    return play(best)
  }
  let cheapest=Infinity,winning`)
  + `
// The short policy inspects up to two units and a spell per turn.
// Cycle the hand by step to avoid permanently starving cheap situational cards.
// No cards from the opponent's hand or draw pile are read.
function shortlist(g,hand) {
 const z=arc(g),units=[],spells=[]
 for(let k=0;k<hand.length;k++){
  const i=hand[(k+g.step)%hand.length]
  if(isSpell(i)){
    if(z.options(1,i).length)spells.push(i)
  }else units.push(i)
 }
 const out=units.slice(0,1)
 if(units.length>1){
  const rest=units.slice(1)
  out.push(rest.reduce((a,b)=>reserveValue(a,hand)>=reserveValue(b,hand)?a:b))
 }
 if(spells.length)out.push(spells[0])
 return out
}
function candidates(g,z,i){
 const ids=z.options(1,i)
 if(!ids.length)return []
 if(i===173)return [ids.length===1?[ids[0],ids[0]]:[ids[0],ids[0],ids.find(v=>v!==ids[0])??ids[0]]]
 if(ids.length===1)return ids
 const side=z.friend(i)?1:0
 function weight(x){
  const st=z.st(side,x),lane=z.pos(side,x),hp=profiles[x][1]-st.d
  switch(i){
   case 174:case 47:case 4:return g.boards[0].filter(v=>z.pos(0,v)===lane).length
   case 175:case 74:return 4*(st.d>0)-Number(!!st.shield)
   case 177:return 5*!!(st.shield||st.ward)-2*!!st.strip+hp
   case 178:case 67:return -10*!!st.mute+hp
   case 179:return 2*(lane===2)+!!st.fragile
   case 180:return (profiles[x][1]<=5?6:0)+hp
   case 181:return st.d
   case 182:return -hp
   case 183:return profiles[x][1]
   default:return 3*!!st.fragile-3*!!st.shield+hp
  }
 }
 const first=ids.reduce((a,b)=>weight(a)>=weight(b)?a:b)
 const other=ids[g.step%ids.length]
 return first===other?[first]:[first,other]
}
`
  + '\nexport {table,seat,startHands,magicBot,links,lockHand,reserveValue,buildRaven};'
const loadBot=text=>import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))
const bot=await loadBot(src)
function mirror(g){
 for(let key of ['boards','hands','stocks','stats','pass','drawn','swaps','spent','prep'])g[key]?.reverse()
 for(let key of ['held','states','dead','discard','casts52'])g.magic[key].reverse()
 ;[g.a,g.b,g.wa,g.wb]=[g.b,g.a,g.wb,g.wa]
 for(let r of g.rounds)[r.left,r.right,r.a,r.b]=[r.right,r.left,r.b,r.a]
}

export function duel(a,b,seed,opener,fast){
 const engine=bot
 reset(seed)
 const g=engine.table({seq:0,games:[]},{me:1,deck:a},null)
 engine.seat(g,{me:-1,deck:b})
 g.b=-1;g.level='raven';g.opener=g.starter=g.turn=opener;g.prep=[false,false]
 g.played=[[],[]];g.fast=fast
 let opening
 g.events=[]
 assert(g.magic.supply1===true&&g.magic.balance613===true)
 for(let k=0;!g.done;k++){
  assert(k<64)
  if(g.prep){
   engine.startHands(g)
   if(g.prep){
    const hand=g.hands[0]
    const value=i=>i===183&&!g.magic.discard[0].length?2:engine.reserveValue(i,hand)
    const weak=hand.filter(i=>value(i)<=4).sort((a,b)=>value(a)-value(b))
    engine.lockHand(g,0,weak.slice(0,g.swaps[0]))
   }
   if(!opening)opening=g.hands.map(h=>h.join('.')).join('/')
  }
  if(g.turn===1){mirror(g);engine.magicBot(g);mirror(g)}
  else engine.magicBot(g)
 }
 assert(g.rounds.length>=2&&g.rounds.length<=3)
 assert(g.rounds.every(r=>Number.isFinite(r.a+r.b)))
 assert(g.played.every((h,s)=>new Set(h).size===h.length&&h.length===g.stats[s].cards))
 return {win:Math.sign(g.wa-g.wb),rounds:g.rounds.length,played:g.played,opening,events:g.events}
}
export const ravenDeck=()=>bot.buildRaven()
