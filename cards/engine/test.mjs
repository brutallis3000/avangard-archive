import {run} from './game.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ids=[85,611,939]
const deck=[6,7,3,44,20,34,8,38,12,11,121,125,130,79,4,13,92,97,45,96]
const today='2026-12-16',now=Date.parse(today+'T12:00Z')
let w={players:ids.map(me=>({me,rev:0,coins:0,dust:0,day:today,week:'2026-12-14',log:[],receipts:[],weekly:2,ravenPaid:true,deck,bag:[...deck,me===85?6:7],foils:[6],packs:1,loginPacks:0,wins:4})),seq:38,offers:[],games:[]}
function call(id,op='read',args={}){
 const next=structuredClone(w)
 const out=run(next,id,op,{rev:next.players.find(p=>p.me===id).rev,...args},now)
 w=JSON.parse(JSON.stringify(next))
 return out
}
for(const id of ids){
 const p=call(id)
 assert.equal(p.packs,1);assert.equal(p.weekly,2);assert(p.ravenPaid)
 assert.equal(p.dailies.length,4);assert.equal(p.tasks.length,4)
 assert.deepEqual(p.slots[0].cards,deck)
 assert.throws(()=>call(id,'loginPack'))
}
assert.throws(()=>call(85,'offer',{x:6,y:7}),/аукцион/)
w.players[2].coins=10
call(85,'listLot',{x:6,y:10})
call(939,'purchaseLot',{x:39,y:10})
assert.equal(call(939).bag.at(-1),6)
assert.equal(call(85).hall.paid[61],5)
assert.equal(call(85).coins,9+5) // sale after commission plus first PvP achievement
for(const slot of [0,1,2,3,4])call(611,'deck',{slot,deck,name:'Состав '+slot})
assert.equal(call(611,'selectDeck',{slot:2}).activeSlot,2)
assert.throws(()=>call(611,'selectDeck',{slot:5}))
for(let n=0;n<12;n++){
 const start=call(85,'host').battle
 assert.equal(call(939).lobby[0].id,start.id)
 call(611,'join',{x:start.id})
 assert.equal(call(939).battle,null)
 let steps=0
 while(w.games.length){
  const who=w.games[0].turn, b=call(who).battle
  assert(!b.hands&&!b.stocks&&!b.legacy)
  if(!b.boards.flat().length&&b.rounds.length)assert.equal(b.hand.length,3)
  call(who,b.swaps?'swap':'play',{step:b.step,x:b.hand[0],y:b.id})
  assert(++steps<44)
 }
 assert(call(85).recent[0].credited)
}
assert.equal(call(611).tasks[1].n,12)
for(const x of ['easy','raven','veteran']){
 let b=call(939,'train',{x}).battle
 while(!b.done)b=call(939,'play',{x:b.hand[0],step:b.step,y:b.id}).battle
 assert.equal(call(939).battle,null)
}
const js=readFileSync(new URL('../grimoire.js',import.meta.url),'utf8')
const extract=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)))
const simulate=Function(extract('const DECK_SIZE=','const base=')+extract('const cards=','const section=')+extract('const divines=','const urlParams=')+extract('const spec=','let choice=null')+extract('function pick(a)','let smith=')+extract('function makeGuest','paint();rpc().then')+';return [guestRun,makeGuest()]')()
const [guest,world]=simulate
const profile=guest(world,1,'read')
assert.equal(profile.coins,0);assert.equal(profile.packs,1)
assert.equal(guest(world,1,'train',{x:'raven',rev:profile.rev}).battle.hand.length,10)
console.log('Guest, migrated accounts, slots, auction, repeated PvP, rewards and bots OK')

import {strength,sum,deploy,profiles} from './rules.mjs'
assert.equal(strength(110,[110],[]),11)
assert.equal(strength(110,[110,7],[]),8)
assert.equal(sum([110,109],[]),22)
assert.equal(strength(111,[111],[58,85]),8)
assert.equal(strength(111,[111],[7]),7)
assert.equal(sum([58],[111]),4)
assert.equal(sum([16],[111]),5)
assert.equal(strength(112,[112],[]),7)
assert.equal(strength(112,[112],[137]),10)
assert.equal(strength(112,[112],[105]),10)
assert.equal(strength(112,[112],[137,105]),10)
assert.equal(sum([55,16,14],[])-sum([16,14],[]),10)
assert.equal(sum([75,7,19],[])-sum([7,19],[]),10)
assert.deepEqual(deploy(61,[],[19,110],[],'right'),[[61,19],[110]])
assert.deepEqual(deploy(61,[],[110],[],'right'),[[61],[110]])
for(const fn of [strength,sum,deploy])assert(js.includes(fn.toString()))
assert(js.includes(JSON.stringify(profiles)))
const engine=readFileSync(new URL('./game.mjs',import.meta.url),'utf8')
assert(js.includes(engine.slice(engine.indexOf('function botMargin'),engine.indexOf('function finish'))))
for(const level of ['veteran','raven']){
 call(939,'train',{x:level})
 const g=w.games.find(g=>g.a===939)
 g.hands[0]=[105,14,16,17,18];g.hands[1]=[6,8,11,12,13]
 g.boards[0]=[7]
 call(939,'play',{x:105,y:g.id,step:g.step})
 assert.equal(w.games[0].boards[1].length,1)
 call(939,'leave',{y:g.id,step:w.games[0].step})
}
console.log('Balance 4.4, row protection, stacked effects, guest parity and bot deficit OK')

import {allIds,ordinaryIds,cards,spec} from './rules.mjs'
import {pack} from './game.mjs'
assert.equal(allIds.length,159)
assert.equal(spec.length,173)
assert.equal(profiles.length,173)
assert(js.includes(JSON.stringify(cards)))
assert.deepEqual(cards.slice(158,161).map(c=>c[0]),['Эрик Грейсвинд','Ривер Рейнфолл','Люцериэль «Пламя Небес»'])
assert.equal(cards[5][0],'Ривер Марксон')
assert.equal(strength(158,[158,160,142],[]),8)
assert.equal(strength(159,[159,5],[]),6)
assert.equal(strength(16,[16],[159]),5)
assert.equal(strength(16,[16,58],[159]),6)
assert.equal(strength(160,[160,6,4],[]),9)
assert.equal(strength(95,[95,160],[]),9)
w.players[0].dust=120
for(const x of [158,159,160]){
 assert(ordinaryIds.includes(x))
 assert(call(85,'create',{x}).bag.includes(x))
}
assert.equal(call(85).dust,0)
const expanded=[158,159,160,...deck.slice(3)]
call(85,'deck',{slot:0,deck:expanded,name:'Три героя'})
assert.deepEqual(call(85).deck,expanded)
for(let i=0;i<30;i++)assert(pack({bag:[],foils:[]},'lands').prize.some(x=>x>=141&&x<=157))
console.log('159 cards, crafting, deck, groups and original location guarantee OK')

// Album filtering uses independent dimensions. The personal standard is always gilded.
const albumTest=Function(
 "const mode='Альбом',s={bag:[0,5,5,110,105],gilt:[5,110]},faces=[],face=0,bot=null,esc=String,heroArt=()=>[];"+
 extract('const cards=','const section=')+extract('const divines=','const urlParams=')+extract('const spec=','let choice=null')+
 "const count=i=>s.bag.filter(v=>v===i).length;"+extract('function card(i,foreign','function show(html)')+
 extract('const normalizeCard=','function refreshCards()')+extract('const albumState=','function deckAction(')+
 ';return {albumState,albumResults,albumControls,resetAlbum,queries,finder,tile}')()
const {albumState:f,albumResults:results,resetAlbum:clear}=albumTest
assert.equal(results().length,160)
for(const group of new Set(cards.map(c=>c[1]).filter(x=>x!=="Хроника")))assert(albumTest.albumControls().includes('data-x="'+group+'"'))
f.gold=true
assert.deepEqual(results(),[0,5,110])
f.rarities.add('Обычная');assert.deepEqual(results(),[5])
f.rarities.add('Эпическая');assert.deepEqual(results(),[5,110])
f.group='Рыцари Ясного Взора';assert.deepEqual(results(),[110])
clear();f.group='Рыцари Ясного Взора'
assert.deepEqual(results().sort((a,b)=>a-b),[109,110,111,112,133,134,135,136,137,138,139,140])
for(const i of results())assert(albumTest.tile(i).includes('Рыцари Ясного Взора'))
assert(!albumTest.albumControls().includes('data-x="Орден"'))
clear();f.owned='Повторы';assert.deepEqual(results(),[5])
clear();f.rarities.add('Легендарная');assert(!results().includes(105))
clear();f.rarities.add('Легендарный бог');assert(results().includes(105))
clear();f.owned='Не собраны';f.lane='➶ Дозор';albumTest.queries['Альбом']='Рейнфолл'
assert.deepEqual(results(),[159])
const sourceIds=[42,87,95,110,119,121,123,129,131,143,149,151]
const missionIds=sourceIds.map((_,i)=>161+i)
for(const i of sourceIds)assert(albumTest.tile(i).includes(i<100?cards[i][2]:'./cards/paintings/v1/'+i+'.webp'))
assert.equal(cards[42][1],'Павшие')
assert.equal(cards[161][1],'Боссы')
clear();albumTest.queries['Альбом']='';f.group='Хроника'
assert.deepEqual(results().sort((a,b)=>a-b),[])
assert.equal(strength(161,[161],[]),6)
assert.equal(strength(161,[161],[42,110,109,112]),9)
assert.equal(strength(165,[165,42],[119]),7)
assert.equal(new Set(cards.map(c=>c[0])).size,cards.length)
w.players[0].dust=100
for(const x of missionIds.slice(1))assert.throws(()=>call(85,"create",{x}));for(const x of [161])assert(call(85,'create',{x}).bag.includes(x))
assert.equal(call(85).dust,0)
assert.deepEqual(allIds.filter(i=>albumTest.tile(i).includes('/paintings/missions/')),[161])
for(const i of missionIds){
 for(const action of ['zoom','close','play'])assert(albumTest.tile(i,action).includes('./cards/paintings/missions/'+sourceIds[i-161]+'.webp'))
}
assert(albumTest.tile(110).includes(' foil '))
assert(albumTest.tile(5).includes(' foil '))
assert(!albumTest.tile(159).includes(' foil '))
console.log('Collection filters, foil edition, personal banner and rarity separation OK')

w.games=[];w.queue=[]
const leader=w.players[1]
leader.honors={current:10,victims:[85,939],series:10}
leader.completedActs=[0,1,2,3]
assert.equal(call(611).hall.progress.length,150)
assert.throws(()=>call(611,'dress',{x:[2,1,1,true]}))
assert.equal(call(611,'dress',{x:[3,-1,-1,false]}).regalia[0],3)
let token=call(85,'challenge',{x:611}).hall.invites[0].token
assert.throws(()=>call(85,'accept',{x:token}))
assert.throws(()=>call(939,'accept',{x:token}))
assert.equal(call(611,'refuse',{x:token}).hall.self.n,10)
token=call(939,'challenge',{x:611}).hall.invites[0].token
call(611,'accept',{x:token})
const rival=call(939).battle.opponent
assert.equal(rival.skin[0],3)
assert(!rival.deck&&!rival.hand&&!rival.honors)
assert.throws(()=>call(611,'accept',{x:token}))
function checkBounty(){
 const g=w.games[0]
 g.wa=1;g.wb=0;g.turn=939;g.pass=[false,true];g.boards=[[0,1,2],[]];g.stats.forEach(t=>t.cards=4);g.rounds=[{a:20,b:5}]
 const p=w.players[2]
 p.tasks=[];p.dailies=[];p.weekly=5
 const old=[p.packs,p.dust]
 const out=call(939,'pass',{y:g.id,step:g.step})
 return [out.packs-old[0],out.dust-old[1]]
}
assert.deepEqual(checkBounty(),[1,50])
assert.equal(call(611).hall.self.n,0)
w.players[1].honors={current:10,victims:[85,939]}
call(611,'join',{x:call(939,'host').battle.id})
assert.deepEqual(checkBounty(),[0,0])
console.log('Honors, access, challenges, hidden hands and bounty cooldown OK')

// One receipt per achievement, including restored profiles and concurrent snapshots.
{
 const old={me:17,rev:0,coins:20,wins:1,bag:deck,deck,foils:[],log:[],receipts:[],packs:0,dust:0}
 const world={players:[old],games:[],offers:[],seq:0}
 const other=structuredClone(world)
 assert.equal(run(world,17,'read',{},now).coins,25)
 assert.equal(run(other,17,'read',{},now).coins,25)
 assert.equal(run(world,17,'read',{},now).coins,25)
 assert.equal(run(JSON.parse(JSON.stringify(world)),17,'read',{},now).coins,25)
 old.chronicle={perfectGate:1}
 assert.equal(run(world,17,'read',{},now).coins,45)
 assert.equal(run(world,17,'read',{},now).hall.paid[124],20)
 assert.equal(run(world,17,'read',{},now).hall.progress[99],1)
 assert.equal(strength(129,[129],[]),6)
 assert.equal(strength(129,[129,122,50],[]),9)
 assert.equal(strength(129,[129,122,31],[]),10)
 assert.equal(strength(144,[144,83],[]),profiles[144][1]+2)
 const link=Function('cards','allIds','esc','btn',extract('const refs=new Map','let trail=[]')+';return linked')(cards,allIds,x=>x,(a,t,i)=>'['+i+']')
 for(const name of ['Маргретта Марино','Маргретте Марино','Маргретту Марино','Леди Маргретта Марино'])assert.equal(link(name,144),'[83]')
 assert(link(cards[144][3],144).includes('[83]'))
 assert(link(profiles[144][4],144).includes('[83]'))
}
console.log('Retroactive rewards, idempotency, campaign sync, Catacombs and Marino OK')

const priceList=JSON.parse('['+readFileSync(new URL('./game.mjs',import.meta.url),'utf8').match(/const honorPrices=\[([\d,]+),\.\.\./)[1]+']')
assert.equal(priceList.length,100)
assert.equal(priceList.reduce((a,b)=>a+b),1270)
const listText=src=>src.slice(src.indexOf(' const more=['),src.indexOf(' const levels=[[3,'))
assert.equal(listText(js),listText(readFileSync(new URL('./game.mjs',import.meta.url),'utf8')))

import {settleBoard} from './rules.mjs'
assert(js.includes(settleBoard.toString()))
const foes=[27,80,70], allies=[19,18]
assert.equal(strength(19,allies,foes),0)
assert(strength(18,allies,foes)>0)
assert.deepEqual(deploy(70,[27,80],allies,[],'left'),[foes,[]])
assert.deepEqual(deploy(70,[27,80],allies,[],'left',true),[foes,[]])
assert.deepEqual(settleBoard(allies,foes),[[],foes])
assert.deepEqual(allies,[19,18])
assert.deepEqual(settleBoard([6,85],foes),[[6,85],foes])
assert.deepEqual(settleBoard(foes,foes),[[80,70],[80,70]])
