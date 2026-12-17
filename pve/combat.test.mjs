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
 const x=[...new Set([...cards,...ordinaryIds.slice().sort((i,j)=>combat.cost(i)-combat.cost(j))])].slice(0,20)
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
assert.deepEqual(play(61,[186],186).boards[0],[61,186])
assert.deepEqual(play(61,[185,189],189).boards,[[61,189],[185]])
assert.throws(()=>play(61,[185,186],192))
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

// New PVE effects use the same validated server path as normal actions.
function cast(i,left,right,target,supply=true,extra={}){
 const state=begin([i],2)
 if(!supply)delete state.magic.supply1
 state.boards=[left,right]
 state.hands[0]=[i,1]
 state.magic.states[1]=extra
 return step({bag,state},{act:'play',x:i,target})
}
for(const ally of [72,78]){
 const state=cast(178,[ally],[192],192)
 assert.equal(state.magic.held[1][192],true)
 assert.equal(state.magic.states[1][192].d,4)
 assert.throws(()=>cast(178,[ally],[192],192,false))
 assert.throws(()=>cast(178,[ally],[204],204))
}
assert.throws(()=>cast(178,[],[192],192))
for(const id of [68,71,81,93,102])for(const boss of [204,205]){
 const lane=id===68?2:id===81?1:0
 const state=cast(id,[],[boss],null,true,{[boss]:{d:1,plus:0,lane}})
 assert.equal(state.magic.fx.hits.length,0)
 assert.equal(state.magic.fx.shift,undefined)
}
for(const [id,moved,from] of [[68,186,2],[93,187,0]]){
 const state=cast(id,[],[204,moved,192],null)
 assert.deepEqual(state.magic.fx.shift,[moved,from,1])
 assert.equal(state.magic.states[1][moved].lane,1)
 assert(state.log.some(x=>x.startsWith('Перемещение')))
 assert.equal(cast(id,[],[moved],null,false).magic.states[1][moved]?.lane,undefined)
 ctx.shown=structuredClone(visible({state}).state)
 assert.deepEqual(Array.from(run('g=shown;score(g).totals')),ctx.shown.totals)
}
assert.deepEqual(cast(81,[],[185,190,193]).magic.fx.hits.map(x=>x[0]),[185,190])
assert.equal(cast(102,[2],[192]).magic.states[1][192].d,2)
assert.equal(cast(71,[],[192],null,true,{192:{d:1,plus:0}}).magic.states[1][192].d,3)

for(const supply of [true,false])for(const shielded of [1,185]){
 const state=cast(180,[shielded,2],[204],shielded,supply)
 state.side=0;state.pass=[false,true]
 const next=step({bag,state},{act:'play',x:null})
 assert.deepEqual(next.boards,[supply?[shielded]:[],[]])
 assert.equal(next.magic.discard[0].includes(shielded),!supply)
 assert(next.magic.discard[0].includes(2))
 assert(next.magic.discard[1].includes(204))
 assert.deepEqual(next.magic.casts52,[0,0])
 if(supply)assert.equal(next.magic.states[0][shielded].shield,undefined)
}
const expensive=bag.filter(i=>!combat.divine(i)&&!combat.isSpell(i)).sort((a,b)=>combat.cost(b)-combat.cost(a)).slice(0,20)
assert(combat.checkDeck(expensive).spent>100)
assert.throws(()=>step({bag},{act:'start',x:expensive,stage:2}))
console.log('Boss targeting, Miller objects, fixed pressure, carryover and supply limits OK')
{
 const state=begin([93],2)
 state.boards=[[],[187,185]]
 state.hands[0]=[93,1]
 ctx.shown=structuredClone(visible({state}).state)
 const predicted=Array.from(run('g=shown;previewCampaignMove(structuredClone(g),93,null)'))
 assert.equal(run('g===shown&&g.boards[0].length===0'),true)
 const next=step({bag,state},{act:'play',x:93})
 assert.deepEqual(predicted,visible({state:next}).state.totals)
}
for(const budget of [85,86]){
 const roster=[...ordinaryIds].sort((a,b)=>combat.cost(a)-combat.cost(b)).slice(0,20)
 let bill=combat.checkDeck(roster).spent
 while(bill<budget){
  const k=roster.findIndex(id=>ordinaryIds.some(x=>!roster.includes(x)&&combat.cost(x)===combat.cost(id)+1))
  assert(k>=0)
  roster[k]=ordinaryIds.find(x=>!roster.includes(x)&&combat.cost(x)===combat.cost(roster[k])+1)
  bill=combat.checkDeck(roster).spent
 }
 ctx.roster=roster
 const base=roster.reduce((s,i)=>s+profiles[i][1],0)
 for(let stage=0;stage<4;stage++){
  const normal=Number(stage>=1&&base<100)+Math.min([1,2,2,3][stage],Math.max(0,Math.ceil((103-base)*.5)))
  const state=step({bag},{act:'start',x:roster,stage})
  assert.equal(state.support,normal+Number(stage<2&&budget<=85))
  ctx.stage=stage
  assert.equal(run('supportFor(stage,roster)'),state.support)
  for(const n of [2,3]){
   state.boards=[roster.slice(0,n),[]]
   ctx.shown=structuredClone(visible({state}).state)
   assert.equal(run('g=shown;score(g).support'),n===3?state.support:0)
   assert.deepEqual(Array.from(run('score(g).totals')),ctx.shown.totals)
  }
 }
}
console.log('Campaign forecast and 85/86 OS threshold OK')

// Both the pre-battle panel and the in-match journal must describe the
// thresholds used by this particular fight, including saves made before RC2.
{
 const source=name=>fs.readFileSync(new URL(name+'.js',import.meta.url),'utf8')
 run(source('effects'))
 const ui=source('ui')
 run(ui.slice(ui.indexOf('function supportText('),ui.indexOf('function actNav(')))
 run(ui.slice(ui.indexOf('function journal('),ui.indexOf('function action(')))
 ctx.roman=['I','II','III','IV']
 ctx.popup=html=>ctx.html=html
 ctx.data={deck:[]}
 assert.match(run('formationText([])'),/натиск не действует/)
 assert.equal(run('formationText([5,2,2,3])'),'Противник получает +2 за 2 карты, +3 за 3–4 карты, +4 за 5 и более карт на своей стороне поля.')
 assert.match(run('formationText([6])'),/\+1 за 6 и более карт/)
 for(let stage=0;stage<4;stage++){
  const initial=begin([],stage)
  ctx.stage=stage
  const story=run('riskPanel(stage,[])')
  assert(story.includes(run('formationText(combat.formations[stage])')))
  for(const version of [1,2]){
   const state=structuredClone(initial)
   if(version===1)delete state.pressureVersion
   const enemy=state.hands[1].concat(state.stocks[1])
   const thresholds=(version===2?combat.formations:combat.previousFormations)[stage]
   ctx.thresholds=thresholds
   for(let count=0;count<=20;count++){
    state.boards=[[0,15,39],enemy.slice(0,count)]
    ctx.shown=structuredClone(visible({state}).state)
    const points=thresholds.filter(limit=>count>=limit).length
    assert.equal(run('g=shown;pressureBonus(g)'),points)
    assert.deepEqual(Array.from(run('score(g).totals')),ctx.shown.totals)
    const field=run('complication(g)')
    assert.equal(field.includes('Натиск +'+points),!!thresholds.length)
   }
   run('journal()')
   assert(ctx.html.includes(run('formationText(thresholds)')))
   assert(!ctx.html.includes('undefined'))
  }
 }
 const requests=[]
 const connect=source('connect')
 const request=vm.runInNewContext(connect.slice(connect.indexOf('function campaignRequest('),connect.indexOf('function importDecks('))+';campaignRequest',{invoke:(fn,body)=>requests.push([fn,body])})
 for(const act of ['read','start','play','bot'])request({act,step:12})
 for(const [fn,body] of requests){
  assert.equal(fn,'grimoire-pve')
  assert.equal(body.supply1,true)
  assert.equal(body.pressureVersion,2)
  assert.equal(body.step,12)
 }
 assert.equal(requests.length,4)
}
console.log('Campaign pressure descriptions, client handshake and score parity OK')

// A pass leaves Miller free to finish the gate, even with a lead on points.
{
 const state=begin([1],3)
 Object.assign(state,{gate:4,side:1,pass:[true,false],boards:[[],[192]],turn:1})
 state.hands[1]=[194,195,189]
 ctx.shown=structuredClone(state)
 assert.equal(run('g=shown;decide(g)'),194)
 const next=step({bag,state},{act:'bot'})
 assert.equal(next.gate,2)
 const end=step({bag,state:next},{act:'bot'})
 assert.equal(end.gate,0)
 assert.equal(end.done,'loss')
}
{
 const state=begin([1],3)
 Object.assign(state,{gate:4,side:1,pass:[false,false],boards:[[],[]],turn:3,wins:[1,0]})
 state.hands[1]=[192,194,195]
 const next=step({bag,state},{act:'bot'})
 assert.equal(next.gate,2)
}
{
 const state=begin([1],1)
 Object.assign(state,{side:1,pass:[true,false],boards:[[],[]],wins:[0,1],archive:[{left:[1],right:[192]}],rounds:[[2,7]]})
 const end=step({bag,state},{act:'bot'})
 assert.equal(end.done,'loss')
 assert.deepEqual(end.rounds.at(-1),[0,0])
}
