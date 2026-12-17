import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { allIds,checkDeck,cost,divines,rareIds,legacyDescription,profiles } from './engine/rules.mjs'

// Exercise the actual plain-script guest code without any browser credentials.
const src=readFileSync(new URL('grimoire.js',import.meta.url),'utf8')
function part(from,to){
 const start=src.indexOf(from),end=src.indexOf(to,start)
 assert.ok(start>=0&&end>start,'Нужен блок '+from)
 return src.slice(start,end)
}
const api=new Function([
 part('const cards=[[','const section='),
 part('const DECK_SIZE=20','const base={bag:'),
 part('const divines=','let choice=null;'),
 part('const patrons={','function patronTip('),
 part('function completeDraft(','let repairSlot='),
 part('function battleDesc(','function forecastHtml('),
 part('function shieldCarry(','function battlefield('),
 part('function makeGuest(','paint();rpc().then('),
 'return {arc,makeGuest,guestRun,completeDraft,patronDeck,battleDesc,shieldCarry,supplyCost,useClassic}'
].join('\n'))()

test('Клиент и сервер используют одни цены и правила',()=>{
 execFileSync(process.execPath,[fileURLToPath(new URL('sync-supply.mjs',import.meta.url)),'--check'])
 for(const id of [0,...allIds]){
  assert.equal(api.supplyCost(id),cost(id))
  const magic={casts52:[0,0],balance53:true,diplomacy54:true,pantheon55:true}
  assert.equal(api.battleDesc({magic},id),legacyDescription(id))
  assert.equal(api.battleDesc({magic:{...magic,supply1:true}},id),legacyDescription(id,true))
  assert.equal(api.battleDesc({magic:{...magic,supply1:true,balance613:true,balance614:true}},id),profiles[id][4])
 }
 api.useClassic(true)
 try {
  assert.equal(api.battleDesc({magic:{casts52:[0,0]}},68),legacyDescription(68))
 } finally {api.useClassic(false)}
})
test('Черновик можно исправить без записи в сохранённую колоду',()=>{
 const owned=[0,...allIds]
 const saved=owned.slice().sort((a,b)=>cost(b)-cost(a)).slice(0,20)
 const before=saved.slice()
 assert.ok(!checkDeck(saved).valid)
 const next=api.completeDraft(saved,owned)
 assert.deepEqual(saved,before)
 assert.ok(checkDeck(next,owned).valid)
 const rare=rareIds.slice().sort((a,b)=>cost(a)-cost(b)).slice(0,6)
 const stack=api.completeDraft(rare,owned)
 assert.deepEqual(stack.slice(0,6),rare)
 assert.ok(checkDeck(stack,owned).valid)
 for(const god of divines){
  const deck=api.patronDeck(god,owned)
  assert.ok(checkDeck(deck,owned).valid)
  assert.equal(deck[0],god)
 }
})
test('Подсказка переноса под щитом не изменяет текущую дуэль',()=>{
 const g={rounds:[],boards:[[7,4],[]],magic:{supply1:true,states:[{7:{shieldRound:1,shield:4,d:0},4:{shieldRound:1,shield:4,d:0}},{}],held:[{},{}],dead:[[],[]],discard:[[],[]]}}
 const before=structuredClone(g)
 assert.equal(api.shieldCarry(g,0),4)
 assert.deepEqual(g,before)
 g.magic.states[0][4].shield=0
 assert.equal(api.shieldCarry(g,0),null)
})
test('Гость собирает колоду и завершает тренировку на каждом уровне',()=>{
 for(const level of ['easy','veteran','raven']){
  const world=api.makeGuest()
  const send=(act,payload={})=>api.guestRun(world,1,act,{rev:world.players[0].rev,supply1:true,...payload},1800000000000)
  const {deck,bag}=send('read')
  assert.ok(checkDeck(deck,bag).valid)
  send('deck',{slot:1,name:'Проверка',deck})
  let {battle:g}=send('train',{x:level})
  assert.equal(g.magic.supply1,true)
  for(let n=0;!g.done&&n<60;n++){
   const action=g.preparing?'lockHand':g.hand.length?'play':'pass'
   const x=g.preparing?[]:g.hand[0],target=action==='play'?api.arc(g).options(0,x)[0]:undefined
   g=send(action,{x,y:g.id,step:g.step,target}).battle
  }
  assert.ok(g.done)
  assert.ok(g.rounds.length>=2)
  assert.equal(world.games.length,0)
 }
})

test('Эффекты на карте отделяют защиту ряда от щита и не показывают истёкшие бонусы',()=>{
 const field=Function(readFileSync(new URL('field.js',import.meta.url),'utf8')+';return GrimoireField')()
 const state={shield:3,d:2,fragile:true,shieldBoost:2,boostRound:1,spellBoost:4,spellRound:2}
 const html=field.effects(state,{guard:85,name:id=>'Источник '+id,round:2,carry:true,pve:true})
 assert.match(html,/Источник 85/)
 assert.match(html,/Прямой урон/)
 assert.match(html,/пожара/)
 for(const label of ['Щит · 3','Урон · −2','Хрупкость','Бонус магии · +4','Защита ряда','Переход в следующий раунд']){
  assert(html.includes('<summary>'+label+'</summary>'))
 }
 assert(!html.includes('Бонус щита'))
 assert.equal(field.effects({},{}),'')
 assert(!field.effects({shield:2}).includes('Защита ряда'))
 const loss=field.effects({},{losses:[[5,1]],name:()=> 'Ривер'})
 assert.match(loss,/Ослабление · −1/)
 assert.match(loss,/Ривер/)
})
