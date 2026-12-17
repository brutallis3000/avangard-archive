import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arc,cost,profiles} from './rules.mjs'
import {newMagic} from '../../pve/combat.mjs'
import {needsRefresh} from '../../supabase/functions/grimoire-pve/engine.mjs'
function scores(own,flag=true,side=0,enemy=[]){
 const boards=side?[enemy.slice(),own.slice()]:[own.slice(),enemy.slice()]
 const game={magic:newMagic(),boards,pass:[false,false],rounds:[],a:1,b:2,opener:0}
 if(!flag)delete game.magic.aura617
 return {game,z:arc(game)}
}
for(const [id,allies] of [[55,[8,44,12,16,20]],[75,[18,33,45,54,57]]]){
 test('Лимит ауры '+id+' на обеих сторонах и в старом матче',()=>{
  assert.equal(cost(id),7);assert.equal(profiles[id][1],6)
  for(const side of [0,1])for(let n=0;n<=allies.length;n++){
   const own=allies.slice(0,n)
   const {z}=scores([...own,id],true,side),{game,z:muted}=scores([...own,id],true,side)
   game.magic.states[side][id]={d:0,plus:0,mute:true}
   assert.equal(z.score(side)-muted.score(side),2*Math.min(n,2))
   const old=scores([...own,id],false,side),oldMuted=scores([...own,id],false,side)
   oldMuted.game.magic.states[side][id]={d:0,plus:0,mute:true}
   assert.equal(old.z.score(side)-oldMuted.z.score(side),2*n)
  }
 })
}
test('Краггард и +2 двум первым, после ухода цели бонус переходит дальше',()=>{
 const {game,z}=scores([141,8,44,55])
 assert.deepEqual([141,8,44,55].map(i=>z.power(0,i)),[10,8,5,6])
 game.boards[0].splice(1,1)
 assert.deepEqual([141,44,55].map(i=>z.power(0,i)),[10,7,6])
 const fresh=scores([55,8,44,12,16])
 assert.deepEqual([8,44,12,16].map(i=>fresh.z.power(0,i)),[8,7,4,6])
})
test('Новая версия обязательна для новых боёв Хроник',()=>{
 const old={state:{magic:{supply1:true,balance613:true,balance614:true},pressureVersion:2}}
 const fresh={state:{magic:newMagic(),pressureVersion:2}}
 const body={act:'read',supply1:true,balance613:true,balance614:true,pressureVersion:2}
 assert.equal(needsRefresh(old,body),false);assert.equal(needsRefresh(fresh,body),true)
 assert.equal(needsRefresh(old,{...body,act:'start'}),true)
 assert.equal(needsRefresh(fresh,{...body,aura617:true,knights019:true}),false)
})
