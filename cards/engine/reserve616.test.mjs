import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyDuelTurn,reserveBot} from './game.mjs'
import {cost,profiles,ordinaryIds,allIds} from './rules.mjs'
import {newMagic} from '../../pve/combat.mjs'
import {step,visible} from '../../supabase/functions/grimoire-pve/engine.mjs'
const stats=()=>({cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0})
const table=(side=0)=>({id:1,step:0,a:1,b:2,turn:side+1,opener:1,starter:1,wa:0,wb:0,boards:[[],[]],rounds:[],pass:[false,false],hands:side?[[3,4],[60,1,2]]:[[60,1,2],[3,4]],stocks:side?[[5,6],[9,10]]:[[9,10],[5,6]],swaps:[0,0],stats:[stats(),stats()],magic:newMagic(),tactical:true})
test('Маршал: 10 силы, 9 ОС, обмен 1:1, одна игра за ход, обе стороны',()=>{
 assert.equal(cost(60),9);assert.equal(profiles[60][1],10)
 for(const side of [0,1]){
  const g=table(side),enemyHand=g.hands[1-side].slice(),enemyStock=g.stocks[1-side].slice()
  applyDuelTurn(g,'play',60,[1,9])
  assert.deepEqual(g.boards[side],[60]);assert.deepEqual(g.hands[side],[9,2]);assert.deepEqual(g.stocks[side],[1,10])
  assert.deepEqual(g.hands[1-side],enemyHand);assert.deepEqual(g.stocks[1-side],enemyStock)
  assert.equal(g.step,1);assert.equal(g.turn,2-side);assert.equal(g.stats[side].changed,true)
 }
})
test('Можно пропустить замену, в том числе если резерв пуст или Хольтер последний',()=>{
 for(const situation of ['normal','empty','last']){
  const g=table();if(situation==='empty')g.stocks[0]=[];if(situation==='last')g.hands[0]=[60]
  const hand=g.hands[0].filter(x=>x!==60),stock=g.stocks[0].slice()
  applyDuelTurn(g,'play',60,null)
  assert.deepEqual(g.hands[0],hand);assert.deepEqual(g.stocks[0],stock);assert.equal(g.stats[0].changed,undefined)
 }
})
test('Нельзя поменять самого маршала, чужие/посторонние карты, подменить старый бой',()=>{
 for(const pair of [[60,9],[3,9],[1,5],[1,1],[1,9,10],['1',9]]){
  const g=table();assert.throws(()=>applyDuelTurn(g,'play',60,pair))
  assert.deepEqual(g.hands[0],[60,1,2]);assert.deepEqual(g.stocks[0],[9,10]);assert.equal(g.step,0)
 }
 const old=table();delete old.magic.reserve616
 assert.throws(()=>applyDuelTurn(old,'play',60,[1,9]))
 const g=table(1);const plan=reserveBot(g,60,null)
 if(plan){assert(g.hands[1].includes(plan[0]));assert(g.stocks[1].includes(plan[1]));applyDuelTurn(g,'play',60,plan)}
})
test('Миллер: та же атомарная замена, отказ, проверка чужого резерва и сокрытие руки',()=>{
 const bag=[0,...allIds],deck=[...new Set([60,...ordinaryIds.slice().sort((i,j)=>cost(i)-cost(j))])].slice(0,20)
 function start(){let state=step({bag},{act:'start',x:deck,stage:1});state.hands[0]=[60,1,2];state.stocks[0]=[9,10];return state}
 let state=start()
 state=step({bag,state},{act:'play',x:60,target:[1,9]})
 assert.deepEqual(state.hands[0],[9,2]);assert.deepEqual(state.stocks[0],[1,10]);assert.equal(state.changes,1)
 assert.equal(visible({state}).state.peek.length,2)
 assert(visible({state}).state.hands[1].every(x=>x===null))
 state=start();state=step({bag,state},{act:'play',x:60})
 assert.deepEqual(state.hands[0],[1,2]);assert.deepEqual(state.stocks[0],[9,10]);assert.equal(state.changes,0)
 state=start();assert.throws(()=>step({bag,state},{act:'play',x:60,target:[1,42]}))
})
