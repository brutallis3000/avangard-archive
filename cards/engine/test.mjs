import {run} from './game.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const ids=[85,611,939]
const deck=[6,7,3,44,20,34,8,38,12,11,121,125,130,79,4,13]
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
assert.equal(call(85).coins,9)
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
  if(!b.boards.flat().length&&b.rounds.length)assert(b.hand.length>=3&&b.hand.length<=10)
  const x=b.hand.find(i=>playable(i,b.boards[who===b.a?0:1]))
  call(who,b.swaps?'swap':x==null?'pass':'play',{step:b.step,x:b.swaps?b.hand[0]:x,y:b.id})
  assert(++steps<44)
 }
 assert(call(85).recent[0].credited)
}
assert.equal(call(611).tasks[1].n,12)
for(const x of ['easy','raven','veteran']){
 let b=call(939,'train',{x}).battle
 while(!b.done){const x=b.hand.find(i=>playable(i,b.boards[0]));b=call(939,x==null?'pass':'play',{x,step:b.step,y:b.id}).battle}
 assert.equal(call(939).battle,null)
}
const js=readFileSync(new URL('../grimoire.js',import.meta.url),'utf8')
const extract=(a,b)=>js.slice(js.indexOf(a),js.indexOf(b,js.indexOf(a)))
const simulate=Function(extract('const cards=','const section=')+extract('const divines=','const urlParams=')+extract('const spec=','let choice=null')+extract('function pick(a)','let smith=')+extract('function makeGuest','paint();rpc().then')+';return [guestRun,makeGuest()]')()
const [guest,world]=simulate
const profile=guest(world,1,'read')
assert.equal(profile.coins,0);assert.equal(profile.packs,1)
assert.equal(guest(world,1,'train',{x:'raven',rev:profile.rev}).battle.hand.length,10)
console.log('Guest, migrated accounts, slots, auction, repeated PvP, rewards and bots OK')

import {strength,sum,deploy,profiles,playable,storyLinks,storyPreview,isStory,rareIds,divine,row} from './rules.mjs'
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
assert.equal(allIds.length,200)
assert.equal(spec.length,201)
assert.equal(profiles.length,201)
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
console.log('200 cards, crafting, deck, groups and original location guarantee OK')

// Album filtering uses independent dimensions. The personal standard is always gilded.
const albumTest=Function(
 "const mode='Альбом',s={bag:[0,5,5,110,105],gilt:[5,110]},faces=[],face=0,bot=null,esc=String,heroArt=()=>[];"+
 extract('const cards=','const section=')+extract('const divines=','const urlParams=')+extract('const spec=','let choice=null')+
 "const count=i=>s.bag.filter(v=>v===i).length;"+extract('function card(i,foreign','function show(html)')+
 extract('const normalizeCard=','function refreshCards()')+extract('const albumState=','function deckAction(')+
 ';return {albumState,albumResults,albumControls,resetAlbum,queries,finder,tile}')()
const {albumState:f,albumResults:results,resetAlbum:clear}=albumTest
assert.equal(results().length,201)
for(const group of new Set(cards.map(c=>c[1])))assert(albumTest.albumControls().includes('data-x="'+group+'"'))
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
const sourceIds=[42,87,95,110,119,121,123,129,131,143,149,151,...Array.from({length:28},(_,i)=>173+i)]
const missionIds=sourceIds.map((_,i)=>161+i)
for(const i of sourceIds.slice(0,12))assert(albumTest.tile(i).includes(i<100?cards[i][2]:'./cards/paintings/v1/'+i+'.webp'))
assert.equal(cards[42][1],'Павшие')
assert.equal(cards[161][1],'Боссы')
clear();albumTest.queries['Альбом']='';f.group='Хроника'
assert.deepEqual(results().sort((a,b)=>a-b),[34,35,...missionIds.slice(1)])
assert.equal(strength(161,[161],[]),6)
assert.equal(strength(161,[161],[42,110,109,112]),9)
assert.equal(strength(165,[165,42],[119]),0)
assert.equal(new Set(cards.map(c=>c[0])).size,cards.length)
w.players[0].dust=2380
for(const x of missionIds)assert(call(85,'create',{x}).bag.includes(x))
assert.equal(call(85).dust,0)
assert.deepEqual(allIds.filter(i=>albumTest.tile(i).includes('/paintings/missions/')),missionIds)
for(const i of missionIds){
 for(const action of ['zoom','close','play'])assert(albumTest.tile(i,action).includes('./cards/paintings/missions/'+sourceIds[i-161]+'.webp'))
}
assert(albumTest.tile(110).includes(' foil '))
assert(albumTest.tile(5).includes(' foil '))
assert(!albumTest.tile(159).includes(' foil '))
console.log('Collection filters, foil edition, personal banner and rarity separation OK')

const stories=allIds.filter(isStory)
assert.equal(stories.length,41)
const eligible=[0,...allIds].filter(i=>!isStory(i)&&!divine(i))
const partners=JSON.parse(extract('const storyPartners=','const isStory=').slice('const storyPartners='.length))
let tested=0
for(const i of stories){
 assert.equal(cards[i][1],'Хроника')
 assert.equal(profiles[i][1],0)
 assert.equal(playable(i,[]),false)
 assert.equal(playable(i,[105]),false)
 assert.equal(storyLinks([i,2]).length,0)
 assert.equal(albumTest.tile(i).includes('+'+(5+Number(rareIds.includes(i)))),true)
 assert(eligible.includes(partners[i]))
 for(const u of eligible){
  const pair=[u,i],expected=5+Number(rareIds.includes(i))+(u===partners[i]?3:row(i)===row(u)?2:0)
  assert.deepEqual(storyPreview(i,[u]),{event:i,target:u,bonus:expected})
  assert.equal(strength(i,pair,[]),0)
  assert.equal(sum(pair,[])-sum([u],[]),expected+(i===34&&u===20?2:0))
  assert.equal(sum(pair,[]),[0,1,2].reduce((tot,r)=>tot+sum(pair,[],r),0))
  assert(!playable(i===34?35:34,pair))
  tested++
 }
 for(const other of stories)if(other!==i){
  const board=[partners[i],105,i,other]
  assert.equal(storyLinks(board).length,1)
  assert.equal(storyLinks(board)[0].target,partners[i])
  assert.equal(strength(105,board,[]),profiles[105][1])
  assert.equal(storyLinks([1,2,i,other]).length,2)
  assert.equal(new Set(storyLinks([1,2,i,other]).map(l=>l.target)).size,2)
  tested++
 }
}
assert.deepEqual(deploy(59,[],[1,173],[],'right')[1],[173])
assert.equal(storyLinks([173,1]).length,0)
assert.equal(storyLinks([1,2,173])[0].target===1||storyLinks([1,2,173])[0].target===2,true)
assert.equal(storyLinks([1,173])[0].target,1)
assert.deepEqual(deploy(24,[],[],[{left:[173]}],'left')[0],[24])
assert.deepEqual(deploy(61,[],[173],[],'left'),[[61],[173]])
clear();albumTest.queries['Альбом']='Погребённые заживо';assert.equal(results().length,5)
for(let n=0;n<200;n++)for(const type of ['login','lands',1,2,3,4]){
 const {prize}=pack({bag:[],foils:[]},type)
 assert.equal(new Set(prize).size,5)
 assert(prize.every(x=>allIds.includes(x)))
 if(type==='lands')assert(prize.some(x=>x>=141&&x<=157))
}
console.log(tested,'story matchups, removal, resurrection, search and 1200 packs OK')

const duel=call(85,'host').battle
call(611,'join',{x:duel.id})
const playing=w.games.find(g=>g.id===duel.id)
playing.turn=85;playing.hands=[[173,122,174,3],[2,4,5]]
const playStep=(id,act,x)=>call(id,act,{x,step:w.games.find(g=>g.id===duel.id).step,y:duel.id})
assert.throws(()=>playStep(85,'play',173),/Сначала сыграй/)
playStep(85,'play',122)
playStep(611,'pass')
let active=playStep(85,'play',173).battle
assert.equal(storyLinks(active.boards[0])[0].bonus,8)
assert.throws(()=>playStep(85,'play',174),/Сначала сыграй/)
active=playStep(85,'pass').battle
assert.equal(active.rounds.length,1)
assert.deepEqual(active.boards,[[],[]])
assert(!playable(174,active.boards[0]))
console.log('Server-side play, target validation, pass and round reset OK')

{const prev=call(85);const opened=call(85,'chroniclePack');assert.equal(opened.bag.length,prev.bag.length+5);assert.equal(opened.packs,prev.packs);assert.equal(opened.coins,prev.coins);assert.equal(opened.chronicleGiftAvailable,false);assert.throws(()=>call(85,'chroniclePack'));for(let i=0;i<10000;i++){let {prize}=pack({bag:[],foils:[]},'chronicle');assert.equal(new Set(prize).size,5);assert(prize.some(x=>cards[x][1]==='Хроника'))}console.log('10000 gift packs OK')}