import test from 'node:test'
import assert from 'node:assert/strict'
import {run} from './game.mjs'
import {allIds,ordinaryIds,checkDeck,arc,divine,isSpell,row} from './rules.mjs'

const now=Date.parse('2026-12-17T14:00:00Z')
const normal=ordinaryIds.slice(0,20)
const over=[25,30,50,59,60,61,12,19,31,52,62,98,2,4,6,11,14,18,20,22]
const full=[100,...over.slice(1)]
function account(me,deck=normal,bag=deck){
 return {me,rev:0,coins:40,dust:10,day:'2026-12-17',week:'2026-12-14',log:[],receipts:[],weekly:0,deck:deck.slice(),bag:bag.slice(),foils:[],packs:1,loginPacks:0,wins:0}
}
function fixture(a=account(1),b=account(2)){
 const world={players:[a,b],games:[],offers:[],seq:0}
 function call(me,action='read',input={}){
  // Persist only successful operations, as av41_sync does on commit.
  const snapshot=structuredClone(world)
  const out=run(snapshot,me,action,{rev:snapshot.players.find(p=>p.me===me).rev,...input},now)
  Object.assign(world,JSON.parse(JSON.stringify(snapshot)))
  return out
 }
 function lock(){
  const g=world.games[0]
  for(const [i,id] of [g.a,g.b].entries())if(g.prep&&!g.prep[i])call(id,'lockHand',{x:[],y:g.id,step:g.step})
 }
 function move(x,target){
  const g=world.games[0]
  return call(g.turn,x==null?'pass':'play',{x,y:g.id,step:g.step,target})
 }
 call(1);call(2)
 return {call,world,lock,move}
}
test('Переход со стартовых 16 карт сохраняет Хронику в альбоме и исправляет активный слот',()=>{
 const old=[34,...normal.slice(0,15)]
 const {call}=fixture(account(1,old))
 const p=call(1)
 assert.equal(p.bag.length,21)
 assert(p.bag.includes(34)&&!p.deck.includes(34))
 assert(checkDeck(p.deck,p.bag).valid)
 assert.deepEqual(p.deck,p.slots[0].cards)
 assert.deepEqual(call(1).bag,p.bag)
 assert(call(1,'train',{x:'easy'}).battle.magic.supply1)
})
test('Старую колоду не переписываем. Все новые входы и слоты требуют 20 разных карт из альбома и 100 ОС',()=>{
 const bag=[0,34,...allIds.filter(i=>i!==13)]
 const player=account(1,over,bag)
 player.slots=[{name:'Дорого',cards:over},null,null,null,null]
 player.foils=[25]
 player.log=[{id:80,level:'raven',result:0,rounds:[]}]
 player.honors={pvp:1}
 const {call,world}=fixture(player)
 const first=call(1)
 assert.equal(checkDeck(over).spent,101)
 assert.equal(checkDeck(full).spent,100)
 assert.deepEqual(first.deck,over)
 assert.deepEqual(first.slots[0].cards,over)
 for(const op of ['host','train','queue','challenge','selectDeck'])assert.throws(()=>call(1,op,{x:'easy',slot:0}),/1 ОС/)
 assert.equal(world.games.length,0)
 const opening=call(2,'host').battle
 assert.throws(()=>call(1,'join',{x:opening.id}),/1 ОС/)
 call(2,'leave',{y:opening.id})
 const save=deck=>call(1,'deck',{slot:1,name:'Вторая',deck})
 for(const d of [full.slice(1),[...full,1],[full[1],...full.slice(1)],[34,...full.slice(1)],
   [13,...full.slice(1)],['100',...full.slice(1)],[999,...full.slice(1)],
   [104,105,...full.slice(2)],[173,174,175,176,177,...full.slice(5)],over])assert.throws(()=>save(d))
 const second=save(full)
 assert.deepEqual(second.deck,full)
 assert.deepEqual(second.slots[0],first.slots[0])
 assert.deepEqual(second.bag,first.bag)
 assert.deepEqual(second.gilt,first.gilt)
 assert.deepEqual(world.players[0].log,player.log)
 assert.throws(()=>call(1,'selectDeck',{slot:0}),/1 ОС/)
 call(1,'queue')
 const {pair}=call(2,'queue').search
 call(1,'ready',{x:pair})
 const {battle}=call(2,'ready',{x:pair})
 assert.equal(battle.magic.supply1,true)
 assert.equal(battle.foeSize,10)
 assert(!battle.hands&&!battle.stocks)
})
function open(a,b,legacy=false){
 const f=fixture(account(1,a),account(2,b))
 const game=f.call(1,'host').battle
 if(legacy)delete f.world.games[0].magic.supply1
 f.call(2,'join',{x:game.id})
 const g=f.world.games[0]
 g.opener=g.turn=g.starter=1
 g.hands=[a.slice(0,10),b.slice(0,10)]
 g.stocks=[a.slice(10),b.slice(10)]
 f.lock()
 return f
}
for(const legacy of [false,true])test(legacy?'Старая партия доигрывается без переноса и повторной проверки колоды':'Щит переносит карту, сохраняет историю, не блокирует замену и не переносит второй раз',()=>{
 const {move,call,world,lock}=open([1,180,173,...normal.slice(3)],[2,3,...normal.filter(i=>![2,3].includes(i))],legacy)
 if(legacy)world.players[0].deck=over.slice()
 move(1);move(2);move(180,1);move(3)
 assert.throws(()=>move(173,[2,2,2]),/двух стрел/)
 move();move()
 const b=call(1).battle
 assert.deepEqual(b.rounds[0].left,[1])
 assert.deepEqual(b.boards[0],legacy?[]:[1])
 assert.equal(b.magic.discard[0].includes(1),legacy)
 assert.equal(b.swaps,1)
 assert.equal(b.preparing,true)
 const changed=call(1,'lockHand',{x:[b.hand[0]],y:b.id,step:b.step}).battle
 assert.equal(changed.locked,true)
 assert.equal(changed.swaps,0)
 assert(!changed.hand.includes(b.hand[0]))
 lock()
 move();move()
 const next=call(1).battle
 if(next){
  assert.deepEqual(next.boards,[[],[]])
  assert.deepEqual(next.magic.discard[0],[1])
  lock();move();move()
 }
 assert.equal(world.games.length,0)
 assert.equal(world.players[0].log.length,1)
 assert.deepEqual(world.players[0].log[0].rounds[0].left,[1])
 if(legacy)assert.deepEqual(call(1).deck,over)
})
test('Журнал хранит фактическое перемещение и урон. Размещение не повторяет выход карты',()=>{
 for(const [unit,lane] of [[68,2],[93,0]]){
  const target=normal.find(i=>row(i)===lane)
  const first=[1,unit,...normal.slice(2)]
  const second=[target,...normal.filter(i=>i!==target)]
  const {move}=open(first,second)
  move(1);move(target)
  const {battle}=move(unit)
  const effect=battle.moves.at(-1).at(-1)
  assert.deepEqual(effect.shift,[target,lane,1])
  assert.equal(arc(battle).pos(1,target),1)
  assert.deepEqual(battle.boards[1],[target])
  assert.equal(effect.hits.length,Number(unit===68))
 }
})
for(const [level,coins] of [[null,30],['raven',10],['veteran',5],['easy',0]])test('Начисление за полноценную победу · '+(level||'PvP'),()=>{
 const {call,world,move}=fixture()
 if(level)call(1,'train',{x:level})
 else call(2,'join',{x:call(1,'host').battle.id})
 const g=world.games[0]
 if(level){
  const ids=g.stats[1].initial
  assert(checkDeck(ids).valid)
  assert.equal(ids.filter(divine).length,Number(level==='raven'))
  if(level==='raven')assert(ids.filter(isSpell).length<=4)
  else assert.equal(ids.filter(isSpell).length,level==='easy'?1:3)
 }
 delete g.prep
 Object.assign(g,{wa:1,wb:0,rounds:[{a:20,b:5,left:[2],right:[3]}],turn:1,pass:[false,true],boards:[[1,4],[]]})
 g.stats.forEach(s=>s.cards=4)
 move()
 const history=world.players[0].log
 assert.equal(history.length,1)
 assert.equal(history[0].credited,true)
 assert.equal(history[0].victoryCoins,coins)
 const p=call(1)
 assert.equal(call(1).coins,p.coins)
})

test('HTTP-обработчик отделяет новые матчи от 5.5, включая последний ход, до записи и в телеметрии',async t=>{
 // No live DB or authentication requests. Use the actual handler with a
 // read-only snapshot and capture exactly what would be committed.
 const {world}=open(normal,normal)
 const g=world.games[0]
 Object.assign(g,{wa:1,wb:0,rounds:[{a:20,b:5,left:[2],right:[3]}],turn:1,pass:[false,true],boards:[[1,4],[]]})
 g.stats.forEach(s=>s.cards=4)
 const committed=[]
 const deno=globalThis.Deno
 let handler
 globalThis.Deno={env:{get:()=> 'https://test.invalid'},serve:fn=>{handler=fn}}
 t.after(()=>{if(deno===undefined)delete globalThis.Deno;else globalThis.Deno=deno})
 t.mock.method(globalThis,'fetch',async(url,opts)=>{
  if(url.endsWith('/auth/v1/user'))return Response.json({id:'local',is_anonymous:false})
  assert(url.endsWith('/rest/v1/rpc/av41_sync'))
  const {cmd,args}=JSON.parse(opts.body)
  if(cmd==='commit'){committed.push(args);return Response.json({ok:true})}
  assert.equal(cmd,'read')
  return Response.json({world,meta:{me:1},version:9,now})
 })
 await import('./index.ts')
 const send=async(act,supply1)=>{
  const payload={catalogVersion:159,balanceVersion:'5.0',knights52:true,balance53:true,diplomacy54:true,pantheon55:true,
   supply1,balance613:supply1,balance614:supply1,y:g.id,step:g.step,rev:world.players[0].rev}
  const req=new Request('https://test.invalid/game',{method:'POST',headers:{authorization:'Bearer local'},body:JSON.stringify({act,payload})})
  return (await handler(req)).json()
 }
 for(const op of ['read','deck','queue','pass'])assert.match((await send(op)).error,/снабжения/)
 assert.equal(committed.length,0)
 assert.equal((await send('pass',true)).battle,null)
 assert.equal(committed.length,1)
 assert.equal(committed[0].arena.duelTelemetry.balanceVersion,'6.1.4')
 assert.equal(committed[0].arena.duelTelemetry.after,null)
 assert.equal(committed[0].arena.duelTelemetry.result.winner,0)
 delete g.magic.supply1
 delete g.magic.balance613;delete g.magic.balance614
 assert.equal((await send('pass')).battle,null)
 assert.equal(committed.length,2)
 assert.equal(committed[1].arena.duelTelemetry.balanceVersion,'5.5')
})

test('Показ ответа Ворона не раскрывает руку и не сохраняется в партии',()=>{
 const {call,world,lock}=fixture()
 call(1,'train',{x:'raven'})
 lock()
 const g=world.games[0]
 const card=g.hands[0].find(i=>!isSpell(i)&&!arc(g).options(0,i).length)
 const result=call(1,'play',{x:card,y:g.id,step:g.step,playback:true})
 const first=result.frames[0]
 assert.equal(first.step,g.step+1)
 assert.equal(first.turn,-1)
 assert.equal(first.moves.at(-1)[3],card)
 assert(first.step<result.battle.step)
 assert.deepEqual(first.boards[1],g.boards[1])
 for(const frame of result.frames){
  assert(!frame.hands&&!frame.stocks&&!frame.stats&&!frame.foe)
  assert.equal(frame.hand.length,9)
 }
 assert(!world.games[0].frames)
 assert(!call(1).frames)
})
