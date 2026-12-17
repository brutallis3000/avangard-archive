import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,cast,remove,patchRules} from './shield-hooks.mjs'
const source=readFileSync(new URL('./baseline/rules.mjs',import.meta.url),'utf8')
globalThis.shieldStudy={cast,remove}
const {arc,profiles}=await import('data:text/javascript;base64,'+Buffer.from(patchRules(source)).toString('base64'))
function table(board,method='light'){
 return {a:1,b:-1,step:0,rounds:[],boards:[board,[]],pass:[false,false],method,audit:{},
 magic:{balance53:true,diplomacy54:true,pantheon55:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]}}
}
const play=(g,side,id,target)=>{arc(g).apply(side,id,target);g.step++}
function close(g){
 const [left,right]=g.boards
 g.rounds.push({left,right})
 g.boards=advance(g,i=>profiles[i][1])
 g.magic.casts52=[0,0]
}
test('shield event is distinct from row protection, works on allies and itself, never retroactive',()=>{
 const g=table([7,58,118,101])
 const before=arc(g).score(0)
 assert.equal(arc(g).st(0,7).shieldBoost,undefined)
 assert(!arc(g).options(0,180).includes(118))
 play(g,0,180,58)
 assert.equal(arc(g).score(0)-before,6)
 assert.equal(arc(g).st(0,58).shield,4)
 close(g)
 assert.deepEqual(g.boards[0],[58])
 assert.equal(arc(g).score(0),4)
 assert.deepEqual(g.magic.discard[0],[7,118,101])
 assert.deepEqual(g.rounds[0].left,[7,58,118,101])
 assert.equal(arc(g).st(0,58).shield,undefined)
 assert(!arc(g).options(0,183).includes(58))
 close(g)
 assert.deepEqual(g.boards[0],[])
 assert.equal(g.magic.discard[0].filter(i=>i===58).length,1)
 const late=table([7])
 play(late,0,180,7);play(late,0,58)
 assert.equal(arc(late).power(0,58),4)
 close(late)
 assert.deepEqual(late.boards[0],[])
})
test('partial protection suffices, lost shields and dispels cancel passage',()=>{
 for(const [id,target,keep] of [[176,58,true],[175,58,false],[177,58,false],[173,[58,58],false]]){
   const g=table([58]);play(g,0,180,58);play(g,1,id,target)
   if(id===177)assert.equal(arc(g).power(0,58),4)
   close(g)
   assert.deepEqual(g.boards[0],keep?[58]:[])
 }
})
test('uses base power, keeps wounds and permanent silence, clears shield and temporary effects',()=>{
 const g=table([6,7])
 play(g,1,176,6);play(g,1,178,6);play(g,0,180,6)
 assert.equal(arc(g).st(0,6).d,2)
 close(g)
 assert.deepEqual(g.boards[0],[6])
 assert.deepEqual(arc(g).st(0,6),{d:2,plus:0,mute:true})
 assert.equal(arc(g).score(0),2)
 const e=table([25],'intact')
 play(e,0,180,25);close(e)
 assert.equal(arc(e).score(0),10)
})
test('no repeat of entry skills, no transfer after control change, death or resurrection',()=>{
 const g=table([61,58],'intact')
 g.boards[1]=[6]
 play(g,0,180,61);close(g)
 assert.deepEqual(g.boards,[[61],[]])
 assert.deepEqual(g.magic.discard[1],[6])
 const t=table([6]);play(t,0,180,6);play(t,1,61)
 assert(!t.boards[0].includes(6))
 close(t);assert.deepEqual(t.boards,[[],[]])
 const d=table([6],'carry');play(d,0,180,6);play(d,1,175,6);play(d,1,184,6)
 assert(d.magic.dead[0].includes(6))
 play(d,0,183,6);close(d)
 assert.deepEqual(d.boards,[[],[]])
})
test('no reward from disabled defenders, no free refresh, identical handling for either seat and personal card',()=>{
 const g=table([7,58,101])
 play(g,1,178,7);play(g,1,177,101);play(g,0,180,58)
 assert.equal(arc(g).st(0,7).shieldBoost,undefined)
 assert.equal(arc(g).st(0,101).shieldBoost,undefined)
 const t=table([],'intact')
 t.boards[1]=[0];play(t,1,180,0);close(t)
 assert.deepEqual(t.boards,[[],[0]])
 const r=table([7],'current');play(r,0,180,7);close(r);assert.deepEqual(r.boards,[[],[]])
})
test('Valentin and Eliar each gain two on Memoria, even if Lightning then breaks her shield',()=>{
 for(const bolt of [false,true]){
   const g=table([7,58,6])
   const before=arc(g).score(0)
   play(g,0,180,6)
   assert.equal(arc(g).score(0)-before,4)
   if(bolt){
     play(g,1,175,6)
     assert.equal(arc(g).score(0)-before,3)
     assert.equal(arc(g).st(0,6).d,1)
   }
   close(g)
   assert.deepEqual(g.boards[0],bolt?[]:[6])
   assert.equal(arc(g).score(0),bolt?0:4)
 }
})
