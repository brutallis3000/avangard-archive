import {test} from 'node:test'
import assert from 'node:assert/strict'
import {buildRaven,run,finish} from './game.mjs'
import {checkDeck,divines,divine,isSpell} from './rules.mjs'
test('Все 14 богов, оба режима, легальные уникальные колоды и бог в стартовой руке',()=>{
 for(const level of ['raven','flock'])for(const id of divines)for(let k=0;k<8;k++){
  const d=buildRaven(level,id),cap=level==='flock'?120:100
  assert.equal(d.length,20);assert.equal(new Set(d).size,20);assert.equal(d.filter(divine).length,1);assert.ok(d.slice(0,10).includes(id))
  assert.ok(d.filter(isSpell).length<=4);assert.ok(checkDeck(d,undefined,cap).valid)
  if(level==='flock'&&checkDeck(d,undefined,120).spent>100)assert.ok(!checkDeck(d).valid)
 }
})
function setup(){
 const d=buildRaven('raven'),p={me:1,deck:d,bag:d.slice(),foils:[],packs:0,coins:100,dust:0,wins:0,rev:0,receipts:[],log:[]},w={players:[p],games:[],offers:[],seq:0}
 const now=Date.parse('2026-12-18T12:00:00+03:00')
 run(w,1,'read',{},now);p.dailies=[];p.tasks=[]
 return {p,w,now}
}
function outcome(p,w,now,{win=true,conceded=0,short=false}={}){
 run(w,1,'read',{},now);p.dailies=[];p.tasks=[]
 const prior={packs:p.packs,coins:p.coins}
 const d=buildRaven('flock'),stats=initial=>({initial,cards:short?1:6,heroes:0,links:0,lands:0,margin:0,fallen:0,support:0,combo:0,used:[]})
 const g={id:++w.seq,a:1,b:-1,level:'flock',raven010:true,magic:{balance613:true},wa:win?2:0,wb:win?0:2,rounds:[{a:win?15:5,b:win?5:15,left:[],right:[]},{a:win?15:5,b:win?5:15,left:[],right:[]}],stats:[stats(p.deck),stats(d)],hands:[[],[]],day:p.day};w.games.push(g)
 finish(w,g,now,conceded)
 return {packs:p.packs-prior.packs,coins:p.coins-prior.coins,paid:g.flockPrize,entry:p.log[0]}
}
test('Недельная награда: 2 набора за первую победу / 20 монет за последующие, повтор, сдача, короткая победа, новая неделя',()=>{
 const {p,w,now}=setup()
 for(const options of [{win:false},{conceded:1},{short:true}]){
  const r=outcome(p,w,now,options);assert.equal(r.packs,0);assert.equal(r.coins,0);assert.equal(r.paid,false)
 }
 const first=outcome(p,w,now);assert.equal(first.packs,2);assert.equal(first.coins,0);assert.equal(first.paid,true);assert.equal(first.entry.victoryCoins,0);assert.equal(p.receipts[0].n,2);assert.equal(p.receipts[0].unit,'packs')
 const again=outcome(p,w,now);assert.equal(again.packs,0);assert.equal(again.coins,20);assert.equal(again.paid,false);assert.equal(again.entry.victoryCoins,20);assert.equal(p.receipts[0].n,20);assert.equal(p.receipts[0].unit,'coins')
 const next=outcome(p,w,Date.parse('2026-12-21T00:01:00+03:00'));assert.equal(next.packs,2);assert.equal(next.coins,0);assert.equal(next.paid,true);assert.equal(next.entry.victoryCoins,0)
})
test('Четвёртая сложность доступна через сервер, колода игрока ограничена 100 ОС',()=>{
 const {p,w,now}=setup()
 const r=run(w,1,'train',{x:'flock',rev:p.rev},now)
 assert.equal(r.battle.level,'flock')
 assert.equal(w.games[0].stats[1].initial.length,20)
 assert.ok(checkDeck(w.games[0].stats[1].initial,undefined,120).valid)
 assert.equal(r.battle.foeSize,10)
 assert.equal(r.battle.foe,undefined) // no hidden cards in response
})
test('Ворон не повторяет двух последних покровителей в том же режиме',()=>{
 const {p,w,now}=setup(),recent=divines.slice(0,2)
 p.log=recent.map((ravenGod,i)=>({id:900+i,level:'raven',ravenGod,credited:false,result:0}))
 run(w,1,'train',{x:'raven',rev:p.rev},now)
 assert.ok(!recent.includes(w.games[0].stats[1].initial.find(divine)))
})
