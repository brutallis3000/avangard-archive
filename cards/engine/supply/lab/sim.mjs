// Historical experiments run only on the archived engine in ./baseline.
// Keep actual damage, deaths, spell targets, scoring, swaps and passing.
import {readFileSync} from 'node:fs'
import {divine,isSpell} from './baseline/rules.mjs'
import {costs as base} from '../prices.mjs'
import assert from 'node:assert/strict'
import {instrument} from './magic-hooks.mjs'
let state
function reset(n){state=n>>>0}
function rng(){
  let t=state=(state+0x6d2b79f5)>>>0
  t=Math.imul(t^t>>>15,t|1)
  t^=t+Math.imul(t^t>>>7,t|61)
  return ((t^t>>>14)>>>0)/4294967296
}
Math.random=rng
// Install shims in this worker only. No writes to the actual game files.
let prices=base,ordered
export function useCosts(data){
  prices=data
  ordered=Object.keys(data).map(Number).sort((a,b)=>prices[a]-prices[b])
}
useCosts(base)
globalThis.simCap=ids=>{
  let d=0,s=0,sum=0
  for(const i of ids){sum+=prices[i];if(divine(i))d++;if(isSpell(i))s++}
  if(ids.length>20||sum>100||d>1||s>4)return 'cap'
  if(ids.length===20)return ''
  let n=ids.length
  for(const i of ordered){
    if(ids.includes(i))continue
    if(divine(i)&&++d>1||isSpell(i)&&++s>4)continue
    sum+=prices[i];if(sum>100)return 'cap'
    if(++n===20)return ''
  }
  return 'cap'
}
// On the last death sweep settle has already computed every surviving power.
// Reuse that sum only for the preview just completed, never for a later state.
const rules=readFileSync(new URL('./baseline/rules.mjs',import.meta.url),'utf8')
  .replace('for(;;){let gone=[],saved=false','for(;;){let gone=[],saved=false,totals=[initiative(0),initiative(1)]')
  .replace('for(let i of B(s))if(!power(s,i)){','for(let i of B(s)){const hp=power(s,i); totals[s]+=hp; if(!hp){')
  .replace('if(!gone.length&&!saved)return','}if(!gone.length&&!saved){duel.lastMargin=totals[1]-totals[0];return}')
const shield=process.env.SHIELD_TRIAL==='1'?await import('./shield-hooks.mjs'):null
const spells=process.env.SPELL_TRIAL==='1'?await import('./spell-effects.mjs'):null
if(spells&&!shield)throw Error('SPELL_TRIAL requires SHIELD_TRIAL')
const adapted=shield?shield.patchRules(rules):rules
const url='data:text/javascript;base64,'+Buffer.from(spells?spells.patchRules(adapted):adapted).toString('base64')
const src=readFileSync(new URL('./baseline/game.mjs',import.meta.url),'utf8')
  .replace(/const rand=n=>.*/, 'const rand=n=>Math.floor(Math.random()*n)')
  .replace("'./rules.mjs'",JSON.stringify(url))
  .replace('deploy,capError,pick','deploy,pick')
  // Diplomatic transfer can result in the same ally ID twice. The stock
  // enumerator indexes positions, but the live validator limits two hits per ID.
  .replace('const sim=arc(next)',`if(i===173&&v.length===3&&v[0]===v[1]&&v[1]===v[2]){
       if(!g.invalidVolley)console.error("filtered volley",globalThis.gameIndex,g.opener,JSON.stringify(state.boards),JSON.stringify(v))
       g.invalidVolley=true;continue
     }
     const sim=arc(next)`)
  .replace('const margin=sim.score(1)-sim.score(0),gain=', 'const margin=next.lastMargin,gain=')
  .replace('Object.fromEntries(Object.entries(m).map(([k,o])=>[k,{...o}]))','cloneStatuses(m)')
  .replace('function ravenTurn(g){', 'function cloneStatuses(m){const o={};for(const k in m)o[k]={...m[k]};return o} function ravenTurn(g){')
  .replace(/^( +)startHands\(g\)$/gm,' g.prep=[false,false]')
  .replace(' const before=fieldValues(g)','')
  .replace(/^ recordMove\(g,side,k,i,target,before\)$/m,'')
  .replace(' track(g);if(!h.length)',' if(!h.length)')
  .replace('h.splice(h.indexOf(i),1);v.cards++','g.played[g.turn===1?0:1].push(i);h.splice(h.indexOf(i),1);v.cards++')
  .replace('let cheapest=Infinity,winning',`if(g.fast) {
    if(passed&&!danger&&spare<=0&&lead< -8&&!moves.some(m=>m.margin===0))return pass()
    const best=short[0]
    if(passed&&danger&&lead===0&&best.margin<=0&&hand.length===1)return pass()
    if(!danger&&!passed&&best.score<=0&&lead>0)return pass()
    return play(best)
  }
  let cheapest=Infinity,winning`)
  + '\nconst capError=globalThis.simCap; export {table,seat,startHands,magicBot,links,lockHand,reserveValue};'
const loadBot=text=>import('data:text/javascript;base64,'+Buffer.from(text).toString('base64'))
const bot=await loadBot(src)
const trial=shield?await loadBot(spells?spells.patchGame(shield.patchGame(src)):shield.patchGame(src)):process.env.MAGIC_TRIAL==='1'?await loadBot(instrument(src)):null
export const links=bot.links
function mirror(g){
 for(let key of ['boards','hands','stocks','stats','pass','drawn','swaps','spent','prep'])g[key]?.reverse()
 for(let key of ['held','states','dead','discard','casts52'])g.magic[key].reverse()
 ;[g.a,g.b,g.wa,g.wb]=[g.b,g.a,g.wb,g.wa]
 for(let r of g.rounds)[r.left,r.right,r.a,r.b]=[r.right,r.left,r.b,r.a]
}
export function duel(a,b,seed,opener,fast,method=null){
 const engine=method?trial:bot
 reset(seed)
 const g=engine.table({seq:0,games:[]},{me:1,deck:a},null)
 engine.seat(g,{me:-1,deck:b})
 g.b=-1;g.level='raven';g.opener=g.starter=g.turn=opener;g.prep=[false,false]
 g.played=[[],[]];g.fast=fast
 let opening
 if(method){
  let x=seed^0xad1d643b
  g.bonusRnd=n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return Math.floor((x>>>0)/4294967296*n)}
  g.audit={events:[],draws:[],extra:[],passes:[],swaps:[]};g.method=method
 }
 for(let k=0;!g.done;k++){
  assert(k<64)
  if(g.prep){
   engine.startHands(g)
   if(g.prep){
    const hand=g.hands[0]
    const value=i=>method==='mulligan'&&g.rounds.length===0&&[177,178,180,181,182].includes(i)?1:i===183&&!g.magic.discard[0].length?2:engine.reserveValue(i,hand)
    const weak=hand.filter(i=>value(i)<=4).sort((a,b)=>value(a)-value(b))
    if(method)g.audit.swaps.push(weak.slice(0,g.swaps[0]))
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
 if(method) return {win:Math.sign(g.wa-g.wb),rounds:g.rounds.length,...g.audit,left:g.hands[0].slice(),opening}
 return {win:Math.sign(g.wa-g.wb),rounds:g.rounds.length,played:g.played,opening}
}
