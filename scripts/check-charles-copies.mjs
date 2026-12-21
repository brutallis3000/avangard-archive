import * as R from '../supabase/functions/grimoire-41/rules.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const script=fs.readFileSync('cards/grimoire-047.js','utf8')
const W=Function(script.split('\n')[1]+'\n'+script.slice(script.indexOf('const divines='),script.indexOf('function carryRating('))+'\nreturn {arc,carryOver}')()
const game=(a=[],b=[56])=>({magic:R.modernMagic(),boards:[a,b],pass:[false,false],rounds:[],step:0,hands:[[56],[]],stocks:[[],[]]})
for(const engine of [R,W]){
 const {arc,carryOver}=engine
 for(const pile of ['hands','stocks','dead','discard']){
  const g=game()
  g.hands[0]=[]
  ;(g[pile]||g.magic[pile])[0]=[56]
  const z=arc(g)
  assert.deepEqual(z.options(0,61),[56])
  z.apply(0,61,56)
  assert.deepEqual((g[pile]||g.magic[pile])[0],[56])
  assert.deepEqual(g.boards,[[61,-1056],[]])
  if(pile==='dead'||pile==='discard'){
   assert.deepEqual(z.options(0,183),[56])
   z.apply(0,183,56)
   assert.deepEqual(g.boards[0],[61,-1056,56])
  }
 }
 const prior=game()
 delete prior.magic.copies048
 assert.deepEqual(arc(prior).options(0,61),[])
 const blocked=game([56],[56,55,120,405,7])
 const bz=arc(blocked)
 assert.deepEqual(bz.options(0,61),[])
 assert.throws(()=>bz.apply(0,61,56))
 const limit=game([],[7])
 arc(limit).st(1,7).d=R.profiles[7][1]-5
 assert.deepEqual(arc(limit).options(0,61),[7])
 // Match 449, first round, immediately before Charles.
 const match=game([141,70,55,138,136,74],[120,405,406,75,55,141,130,409,410,85,56])
 const m=arc(match)
 m.st(1,75).d=3;m.st(1,406).d=2
 assert.deepEqual(m.options(0,61),[56])
 m.apply(0,61,56)
 m.apply(1,3,null)
 m.apply(0,56,null)
 assert.equal(match.boards[0].filter(x=>[56,-1056].includes(x)).length,2)
 const g=game(),z=arc(g)
 z.st(1,56).d=2
 z.apply(0,61,56)
 const copy=-1056
 assert.equal(z.st(0,copy).d,0)
 z.apply(0,56,null)
 g.hands[0]=[]
 assert.equal(z.power(0,56),5)
 assert.equal(z.power(0,copy),5)
 z.apply(0,180,copy)
 assert.equal(z.st(0,copy).shield,4)
 assert.ok(!z.st(0,56).shield)
 z.apply(1,174,56)
 assert.equal(z.st(0,56).d,2)
 assert.equal(z.st(0,copy).d,0)
 assert.equal(z.st(0,copy).shield,2)
 z.apply(0,181,56)
 assert.equal(z.st(0,56).d,0)
 assert.ok(z.st(0,56).spellBoost)
 assert.ok(!z.st(0,copy).spellBoost)
 z.apply(1,59,56)
 assert.deepEqual(g.magic.dead[0],[56])
 assert.ok(g.boards[0].includes(copy))
 z.apply(0,183,56)
 assert.equal(z.st(0,copy).shield,2)
 assert.ok(g.boards[0].includes(56))
 g.rounds.push({left:g.boards[0].slice(),right:[]})
 g.boards=carryOver(g)
 assert.deepEqual(g.boards[0],[copy])
 assert.ok(g.magic.discard[0].includes(56))
 const restored=arc(JSON.parse(JSON.stringify(g)))
 assert.ok(restored.options(0,183).includes(56))
 const back=game(),b=arc(back)
 b.apply(0,61,56)
 b.apply(1,61,copy)
 assert.deepEqual(back.boards,[[61],[61,56]])
 for(const id of R.ordinaryIds){
  const g=game([],[id]),z=arc(g)
  z.st(1,id).d=Math.max(0,z.power(1,id)-4)
  assert.ok(z.options(0,61).includes(id),String(id))
  z.apply(0,61,id)
  const twin=-1000-id
  assert.equal(z.pos(0,twin),R.row(id))
  for(const extra of [[],[2,7,9,10,40,41,51,56,70,78,94,100,118],[1,3,4,5,6,14,16,28,30,44,55,67,86,92,95,130]]){
   const rest=extra.filter(v=>v!==id)
   const baseline=game([61,id,...rest],[6,7,40,41,70])
   const mirrored=game([61,twin,...rest],[6,7,40,41,70])
   const values=h=>h.boards.map((board,s)=>board.map(x=>arc(h).power(s,x)))
   assert.deepEqual(values(mirrored),values(baseline),'passive '+id)
  }
 }
 console.log('PASS',engine===R?'server':'client',R.ordinaryIds.length,'ordinary cards')
}
// Exercise actual hand removal, move log, state serialization and AI search.
const folder='supabase/functions/grimoire-41/'
const gameSource=fs.readFileSync(folder+'game.mjs','utf8').replace("'./rules.mjs'",JSON.stringify(new URL('../'+folder+'rules.mjs',import.meta.url).href))
const {move,stats,magicBot}=await import('data:text/javascript;base64,'+Buffer.from(gameSource+'\nexport {move,stats,magicBot}').toString('base64'))
for(const side of [0,1]){
 const g=game([],[])
 g.hands[side]=[61,56,180,181]
 g.hands[1-side]=[3,174,175,59]
 g.boards[1-side]=[56]
 Object.assign(g,{a:1,b:2,turn:side+1,stats:g.hands.map(stats),swaps:[0,0],level:null,tactical:true,wa:0,wb:0})
 move(g,'play',61,56)
 assert.equal(g.moves[0][6].notes.includes('noRecruit'),false)
 assert.ok(g.hands[side].includes(56))
 move(g,'play',3,null)
 move(g,'play',56,null)
 assert.ok(g.moves[2][5].some(([s,id])=>s===side&&id===56))
 const t=JSON.parse(JSON.stringify(g))
 if(!side)for(const level of ['flock','raven','veteran']){
  const sim=structuredClone(t);sim.level=level;magicBot(sim)
  assert.ok(sim.step>t.step)
 }
 move(t,'play',174,-1056)
 assert.equal(t.magic.states[side][56].d,2)
 assert.equal(t.magic.states[side][-1056].d,2)
 move(t,'play',180,56)
 move(t,'play',175,-1056)
 assert.ok(t.magic.dead[side].includes(-1056))
 assert.deepEqual(t.boards[side],[61,56])
 assert.equal(t.magic.states[side][56].shield,4)
}
console.log('PASS both seats, moves, round trip and bot decisions')
const tile=Function(script.split('\n')[1]+'\n'+script.slice(script.indexOf('const divines='),script.indexOf('// Close a settled round'))+
 '\nconst mode="Дуэль",bot=null,s={},esc=String,chosenFinish=()=>0;\n'+
 script.slice(script.indexOf('function card(i,foreign'),script.indexOf('const grid=(ids'))+'\nreturn tile')()
for(const id of R.ordinaryIds){
 const original=tile(id,'info'),other=tile(-1000-id,'info')
 assert.ok(original.includes('data-x="'+id+'"'))
 assert.ok(other.includes('data-x="'+(-1000-id)+'"'))
 assert.ok(other.includes('переманена'))
 assert.equal(other.match(/<img src="([^"]+)/)?.[1],original.match(/<img src="([^"]+)/)?.[1])
}
console.log('PASS client render, distinct targets and artwork')
for(const engine of [R,W]){
 const g=game(),z=engine.arc(g)
 z.apply(0,61,56)
 z.apply(0,56,null)
 g.hands[0]=[]
 z.apply(1,59,56)
 z.apply(1,175,-1056)
 assert.deepEqual(new Set(z.options(0,183)),new Set([56,-1056]))
 z.apply(0,183,-1056)
 assert.deepEqual(g.magic.dead[0],[56])
 z.apply(0,24,56)
 assert.ok(g.boards[0].includes(56)&&g.boards[0].includes(-1056))
 const h=game([],[6]),m=engine.arc(h)
 m.apply(0,61,6)
 m.apply(0,6,null)
 m.apply(1,179,-1006)
 assert.equal(m.pos(0,-1006),1)
 assert.equal(m.pos(0,6),0)
 assert.equal(m.st(0,6).d,0)
 m.apply(1,178,6)
 assert.ok(!m.st(0,-1006).mute)
 assert.ok(m.st(0,6).mute)
}
console.log('PASS double death, separate resurrections, movement and silence')
