import {step,visible,recordPaths,needsRefresh} from './engine.mjs'
import assert from 'node:assert/strict'
import {formations,previousFormations} from '../../../pve/combat.mjs'
const deck=[0,12,14,21,36,31,80,103,96,78,1,68,27,39,53,77,3,144,43,42]
assert.throws(()=>step({bag:[]},{act:'start',stage:0,x:deck}))
for(let k=0;k<4;k++){
 let s={bag:deck}
 let g=s.state=step(s,{act:'start',x:deck,stage:k})
 assert.throws(()=>step(s,{act:'win'}))
 let n=0
 while(!g.done){
  assert(++n<90)
  assert(visible(s).state.hands[1].every(v=>v===null))
  const b=g.choice?{act:'retreat',x:false}:g.pause?{act:'next'}:g.side?{act:'bot'}:{act:'play',x:g.hands[0][0]??null}
  s=JSON.parse(JSON.stringify(s))
  s.state=g=step(s,b)
 }
 console.log(k,g.done,n)
 assert.throws(()=>step(s,{act:'play',x:null}))
}

// Miller exchanges cards without creating duplicates or losing his boss.
for(let k=0;k<4;k++){
 const state=step({bag:deck},{act:'start',x:deck,stage:k})
 const enemy=[...state.hands[1],...state.stocks[1]]
 assert.equal(new Set(enemy).size,20)
 assert.equal(state.hands[1].length,10)
 if(k>=2)assert(state.hands[1].includes(204+k-2))
}
// After taking round one, avoid spending the last cards on a losing second round.
const battle=step({bag:deck},{act:'start',x:deck,stage:3})
Object.assign(battle,{side:1,wins:[0,1],hands:[[12,14,21],[194,195]],boards:[[0],[]]})
assert.equal(step({state:battle},{act:'bot'}).pass[1],true)
// A lethal spell takes precedence over banking cards or accepting a pass.
Object.assign(battle,{side:1,pass:[true,false],gate:2})
assert.equal(step({state:battle},{act:'bot'}).done,'loss')
assert.equal(battle.gate,0)

// Compare scores against the legacy campaign for identical boards.
function totals(k,left,right,balance=2,pressure=false){
 const state=step({bag:deck},{act:'start',x:deck,stage:k})
 delete state.magic.supply1
 delete state.pressureVersion
 Object.assign(state,{balance,pressure,boards:[left,right],pass:[false,true],support:0})
 return step({state},{act:'play',x:null}).rounds[0]
}
function change(k,a,b=[]){
 return totals(k,a,b)[0]-totals(k,a,b,1)[0]
}
assert.equal(change(0,[28]),-3)
assert.equal(change(0,[28,29]),0)
assert.equal(change(1,[21,39],[189]),0)
assert.equal(change(1,[21,39],[189,190]),-3)
assert.equal(change(2,[125,143]),-6)
assert.equal(change(3,[0,15,39],[194]),0)
assert.equal(change(3,[0,15,39],[205]),-8)
assert.equal(change(3,[0,15,39,85],[205]),0)
assert.equal(change(3,[28,29],[205]),3)
assert.equal(totals(3,[0,15,39],[205])[1],totals(3,[0,15,39],[205],1)[1]-3)

// Compare new and previously saved encounters on the same board.
function pressure(k,left,n){
 const right=[185,186,187,188,189,190].slice(0,n)
 const old=totals(k,left,right,2,false)
 const current=totals(k,left,right,2,true)
 assert.equal(current[0],old[0])
 return current[1]-old[1]
}
for(const k of [0,1,2,3]){
 const n=[2,3,6,5][k]
 assert.equal(pressure(k,[0,15,39],1),0)
 assert.equal(pressure(k,[28],n-1),0)
 assert.equal(pressure(k,[28],n),k===0?2:1)
 assert.equal(pressure(k,[0,15,39,85],n),4)
 assert.equal(pressure(k,[15],2),k===0?3:1)
 // The caller cannot select a cheaper ruleset on start. A stored game
 // retains its version across serialization, projections, and a round change.
 const initial=step({bag:deck},{act:'start',x:deck,stage:k,pressureVersion:1})
 assert.equal(initial.pressureVersion,2)
 const enemy=initial.hands[1].concat(initial.stocks[1])
 for(const legacy of [false,true]){
  const state=structuredClone(initial)
  if(legacy)delete state.pressureVersion
  const thresholds=(legacy?previousFormations:formations)[k]
  for(let count=0;count<=20;count++)for(const left of [[28],[0,15,39,85]]){
   state.boards=[left,enemy.slice(0,count)]
   const {totals:live,pressureVersion}=visible({state}).state
   assert.equal(pressureVersion,legacy?undefined:2)
   const baseline=visible({state:{...state,pressure:false}}).state.totals
   const expected=thresholds.filter(limit=>count>=limit).length
   if(legacy)assert.equal(expected,k<2?Math.min(3,Math.floor(count/2)):Number(count>=4))
   assert.deepEqual(live,[baseline[0],baseline[1]+expected])
  }
  state.boards=[[28],enemy.slice(0,4)]
  state.pass=[false,true]
  const lastScore=visible({state}).state.totals
  const round=step({state:JSON.parse(JSON.stringify(state))},{act:'play',x:null,pressureVersion:2})
  assert.deepEqual(round.rounds[0],lastScore)
  assert.equal(round.pressureVersion,legacy?undefined:2)
 }
}

{
 const range=(start,n)=>Array.from({length:n},(_,i)=>start+i)
 const original=range(0,20), similar=range(4,20)
 const book={variety:2,decks:[original.join(','),similar.join(',')]}
 recordPaths(book)
 assert.equal(book.variety,1)
 recordPaths(book,[...original].reverse())
 assert.equal(book.variety,1)
 recordPaths(book,range(5,20))
 assert.equal(book.variety,2)
 // Only the second historical deck is compatible with all three below.
 const alt={variety:2,decks:[original.join(','),similar.join(',')]}
 Object.assign(book,alt)
 for(const n of [0,1,2])recordPaths(book,[...original.filter(i=>i<4||i<4+n*4||i>=8+n*4),...range(30+n*4,4)])
 assert.equal(book.variety,4)
 assert.equal(book.decks.length,4)
 const earned=structuredClone(book)
 recordPaths(book,original)
 assert.deepEqual(book,earned)
}

import {readFileSync} from 'node:fs'
const adventureSource=readFileSync(new URL('./engine.mjs',import.meta.url),'utf8')
const record=Function('recordPaths','row','legendary','divine',adventureSource.slice(adventureSource.indexOf('function recordAdventure('))+';return recordAdventure')(recordPaths,i=>i%3,[],()=>false)
const honors={}
for(const k of [0,0,1,2,3]){
 const fight={honors,k,done:'win',changes:0,wins:[2,0],rounds:[[12,10],[15,11]],archive:[{left:[0]},{left:[1]}],gate:20,hands:[[1,2,3]]}
 record(fight,deck)
}
for(const key of ['ashNoSwap','doctorHuman','marshalSpare','perfectGate'])assert.equal(honors[key],1)
assert.equal(honors.plainActs,4);assert.equal(honors.pureActs,4)
assert.equal(adventureSource.includes('case 129:total+=3*(lanes===3)'),true)
console.log('Campaign challenges and Catacombs OK')

for(const act of ['read','start','play','swap','bot','next','retreat']){
 const current={state:{magic:{supply1:true,balance613:true,balance614:true},pressureVersion:2}}
 const previous={state:{magic:{supply1:true}}}
 assert.equal(needsRefresh(current,{act,supply1:true,pressureVersion:2}),true)
 for(const body of [{act},{act,supply1:true},{act,supply1:true,pressureVersion:1},{act,supply1:true,pressureVersion:'2'},{act,pressureVersion:2}]){
  assert.equal(needsRefresh(current,body),true)
  assert.equal(needsRefresh(previous,body),act==='start'||!body.supply1)
  for(const state of [null,{},{magic:{}}])assert.equal(needsRefresh({state},body),act==='start')
 }
 for(const snapshot of [current,previous,{state:null},{state:{}}]){
  assert.equal(needsRefresh(snapshot,{act,supply1:true,balance613:true,balance614:true,aura617:true,knights019:true,pressureVersion:2}),false)
 }
}
console.log('Campaign pressure v2, previous scores and cached clients OK')
