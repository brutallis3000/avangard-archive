import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {allIds,checkDeck} from '../../cards/engine/rules.mjs'
import {previewClient} from './profile.mjs'
const createStore=()=>{
 const items=new Map()
 return {getItem:k=>items.get(k)??null,setItem:(k,v)=>items.set(k,v),removeItem:k=>items.delete(k)}
}
const duel='grimoire-41',story='grimoire-pve'
async function invoke(user,fn,act='read',payload={}){
 const body=fn===duel?{act,payload}:{act,...payload,supply1:true}
 const {data}=await user.functions.invoke(fn,{body})
 assert.equal(data.error,undefined)
 return data
}
test('Профиль изолирован. У него доступны новая пятёрка и колода на 100 ОС',async()=>{
 const store=createStore(),alice=previewClient(store),bob=previewClient(createStore())
 store.setItem('different-game','saved')
 const data=await invoke(alice,duel)
 assert.deepEqual(data.bag,[0,...allIds])
 const {valid,spent,spells,gods}=checkDeck(data.deck,data.bag)
 assert.deepEqual([valid,spent,spells,gods],[true,100,3,1])
 for(const id of [68,71,81,93,102])assert(data.deck.includes(id))
 const deck=data.deck.toReversed()
 await invoke(alice,duel,'deck',{rev:data.rev,slot:1,name:'Вторая колода',deck})
 assert.deepEqual((await invoke(previewClient(store),story)).deck,deck)
 assert.deepEqual((await invoke(bob,story)).deck,data.deck)
 alice.reset()
 assert.equal((await invoke(alice,duel)).activeSlot,0)
 assert.equal(store.getItem('different-game'),'saved')
})
test('Каждый уровень бота сохраняет замену карт и продолжает партию после перезагрузки',async()=>{
 for(const level of ['easy','veteran','raven']){
  const store=createStore(),user=previewClient(store)
  const {rev}=await invoke(user,duel)
  const first=await invoke(user,duel,'train',{x:level,rev})
  const {id,step}=first.battle
  assert(first.battle.magic.supply1)
  await invoke(user,duel,'lockHand',{x:[],y:id,step,rev:first.rev})
  const after=await invoke(previewClient(store),duel)
  assert.equal(after.battle.level,level)
  assert.equal(after.battle.id,id)
  assert(!after.battle.preparing)
 }
})
test('Миллер доступен во всех актах. Повторный ход не меняет прогресс',async()=>{
 const store=createStore(),user=previewClient(store)
 const {deck}=await invoke(user,duel)
 let previous=await invoke(user,story)
 for(let stage=0;stage<4;stage++){
  const start={x:deck,stage,step:previous.step}
  const out=await invoke(user,story,'start',start)
  assert(out.state.magic.supply1)
  assert(out.state.hands[1].every(v=>v===null))
  assert.equal(out.state.k,stage)
  assert.equal(out.step,start.step+1)
  const stale=await invoke(previewClient(store),story,'start',start)
  assert(stale.stale)
  assert.equal(stale.step,out.step)
  assert.deepEqual(stale.state.hands[0],out.state.hands[0])
  previous=out
 }
})
test('Локальные суммы совпадают с таблицей наград Миллера',()=>{
 const missions=readFileSync(new URL('../../pve/battle.js',import.meta.url),'utf8').split('\n').slice(1,5)
 const amounts=missions.map(row=>row.match(/',(\d+),(\d+),(\d+),/).slice(2).map(Number))
 const profile=readFileSync(new URL('profile.mjs',import.meta.url),'utf8')
 assert(profile.includes('const payments='+JSON.stringify(amounts)))
})
