import {step,visible} from '../supabase/functions/grimoire-pve/engine.mjs'
import * as combat from './combat.mjs'
import {profiles,ordinaryIds,divines,allIds} from '../cards/engine/rules.mjs'
import assert from 'node:assert/strict'
import vm from 'node:vm'
import fs from 'node:fs'
const bag=[0,...allIds]
const ctx=vm.createContext({collection:{bag},combat,structuredClone})
const run=code=>vm.runInContext(code,ctx)
for(const name of ['rules','battle'])run(fs.readFileSync(new URL(name+'.js',import.meta.url),'utf8'))
assert.equal(run('first'),185)
for(let i=0;i<185;i++){
 assert.deepEqual(Array.from(run('profiles['+i+']')),profiles[i])
}
function begin(cards,stage=0){
 const x=[...new Set([...cards,...ordinaryIds])].slice(0,20)
 return step({bag},{act:'start',x,stage})
}
function play(i,enemies,target,legacy=false){
 const state=begin([i],1)
 if(legacy)delete state.magic
 state.hands[0]=[i,1]
 state.boards=[[],enemies]
 return step({bag,state},{act:'play',x:i,target})
}
assert.equal(play(74,[185],185).magic.states[1][185].d,2)
assert.equal(play(74,[185],'skipDamage').magic.states[1][185].d,0)
assert.throws(()=>play(74,[185],0))
assert.deepEqual(play(74,[]).boards[0],[74])
assert.equal(play(67,[185],185).magic.states[1][185].mute,true)
assert.equal(play(89,[185],185).magic.states[1][185].strip,true)
assert.deepEqual(play(61,[186]).boards[0],[61,186])
assert.deepEqual(play(61,[192]).boards[0],[61])
assert.deepEqual(play(61,[186],null,true).boards[0],[61])
assert.deepEqual(play(59,[185,186]).boards[1],[185])
assert.equal(play(108,[185,186]).magic.fx.hits.length,2)
assert.equal(play(108,[185,186],'skipDamage').magic.fx.hits.length,0)
let games=0,turns=0
for(const god of divines)for(let stage=0;stage<4;stage++){
 let state=begin([god,61,134,136,140,74,4,6,22,47,27],stage)
 assert(state.hands[0].includes(god))
 for(let i=0;!state.done;i++){
  assert(i<100)
  const shown=visible({state}).state
  assert(shown.stocks.flat().every(x=>x===null))
  assert(shown.hands[1].every(x=>x===null))
  assert.deepEqual(shown.stock,state.stocks[0].slice().sort((a,b)=>a-b))
  for(const id of state.hands[1])assert(!Object.hasOwn(shown.magic.states[1],id))
  ctx.shown=structuredClone(shown)
  run('g=shown')
  const expected=Array.from(run('score(g).totals'))
  assert.deepEqual(expected,visible({state}).state.totals)
  assert(expected.every(Number.isFinite))
  const x=state.turn>=10?null:state.hands[0][0]??null
  ctx.id=x
  const target=x===null?null:run('campaign(g).options(0,id)[0]??null')
  const body=state.choice?{act:'retreat',x:false}:state.pause?{act:'next'}:state.side?{act:'bot'}:{act:'play',x,target}
  const n=state.rounds.length
  state=step({bag,state},body)
  // The final card or gate decision can change the total on the closing move.
  if(state.rounds.length>n&&state.turn===shown.turn&&body.act!=='retreat')assert.deepEqual(state.rounds.at(-1),expected)
  turns++
 }
 games++
}
console.log({games,turns})
const dual=fs.readFileSync(new URL('../cards/grimoire.js',import.meta.url),'utf8')
for(const [key,expected] of [['profiles',profiles],['cards',combat.cards]]){
 const row=dual.split('\n').find(s=>s.startsWith('const '+key+'='))
 assert.deepEqual(JSON.parse(row.slice(row.indexOf('=')+1).replace(/;$/,'')),expected)
}
for(const i of [173,174,175,176,177,179,180,181,182,183,184]){
 const state=begin([i],2)
 state.boards=[[1],[185,186]]
 state.hands[0]=[i,4]
 state.magic.states[0][1]={d:1,plus:0}
 state.magic.discard[0]=[3]
 const target=i===173?[185,185,186]:i===183?3:i>=180&&i<=182?1:185
 const r=step({bag,state},{act:'play',x:i,target})
 assert(!r.boards[0].includes(i))
 assert.deepEqual(r.spent,[i])
 assert.equal(r.magic.casts52[0],1)
 if(i===179)assert.equal(r.magic.states[1][185].lane,2)
 if(i===183)assert(r.boards[0].includes(3))
}
assert.throws(()=>play(178,[185],185))
assert.throws(()=>begin([173,174,175,176,177]))
assert.throws(()=>step({bag:ordinaryIds},{act:'start',stage:0,x:[173,...ordinaryIds.slice(0,19)]}))
const old=begin([],1)
delete old.catalogue;delete old.magic
old.boards=[[1],[173]];old.archive=[{left:[174],right:[176]}];old.burn={173:2}
old.hands[1]=[175];old.stocks[1]=[194]
const translated=visible({state:old}).state
assert.deepEqual(translated.boards[1],[185])
assert.equal(translated.burn[185],2)
assert.deepEqual(combat.upgrade(old).stocks[1],[206])
assert.deepEqual(combat.upgrade(combat.upgrade(old)),combat.upgrade(old))
assert.deepEqual(old.boards[1],[173])
// Exercise complete runs with four casts in the deck, including no-target turns.
for(let stage=0;stage<4;stage++){
 let state=begin([173,179,180,183,108,134,74],stage)
 for(let n=0;!state.done;n++){
  assert(n<100)
  ctx.shown=structuredClone(visible({state}).state)
  run('g=shown')
  const expected=Array.from(run('score(g).totals'))
  assert.deepEqual(expected,visible({state}).state.totals)
  const input=run(`(()=>{
   if(g.choice)return {act:'retreat',x:false}
   if(g.pause)return {act:'next'}
   if(g.side)return {act:'bot'}
   const z=campaign(g)
   for(const x of g.hands[0]){
    const target=x===173?z.volleys(0)[0]:z.options(0,x)[0]
    if(isSpell(x)&&target==null)continue
    return {act:'play',x,target}
   }
   return {act:'play',x:null}
  })()`)
  const before=state.rounds.length
  state=step({bag,state},structuredClone(input))
  if(state.rounds.length>before&&state.turn===ctx.shown.turn&&input.act!=='retreat')assert.deepEqual(state.rounds.at(-1),expected)
 }
}
console.log('Full spell decks, catalogue parity, old saves and targeting passed')
