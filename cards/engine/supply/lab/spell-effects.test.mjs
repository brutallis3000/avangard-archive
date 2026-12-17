import {test} from 'node:test'
import assert from 'node:assert/strict'
import {position,arc,fresh,view,lockHand,move,spellIds} from './spell-engine.mjs'
import {text} from './spell-text.mjs'
import {examples} from './samples.mjs'
function cast(g,id,target,side=0){
 const preview=structuredClone(g)
 arc(preview).apply(side,id,target,true)
 arc(g).apply(side,id,target)
 assert.deepEqual(g,preview)
 g.step++
 return g.magic.fx
}
const st=(g,i,s=0)=>arc(g).st(s,i)
const bonus=(g,i,s=0)=>st(g,i,s).spellBoost||0
test('173–175 target patterns, damage that gets through shields, wound requirement',()=>{
 const g=position([4,36],[1,6,7])
 cast(g,173,[1,6,7]);assert.equal(bonus(g,4),2);assert.equal(bonus(g,36),0)
 const h=position([4],[1,6,7]);st(h,7,1).shield=1
 cast(h,173,[1,6,7]);assert.equal(st(h,7,1).d,0);assert.equal(bonus(h,4),1)
 const f=position([13,160],[1,6,7])
 cast(f,174,6);assert.equal(bonus(f,13),2);assert.equal(bonus(f,160),0)
 assert.deepEqual(f.boards[1].map(i=>st(f,i,1).d),[2,2,2])
 const p=position([13],[1,6,7,118]);st(p,6,1).shield=2
 cast(p,174,1);assert.equal(bonus(p,13),0)
 const l=position([74],[60]);st(l,60,1).d=1
 cast(l,175,60);assert.equal(arc(l).power(1,60),3);assert.equal(bonus(l,74),1)
})
test('176 triggers once when a hit penetrates, even after an absorbed hit',()=>{
 const g=position([159],[50,53])
 cast(g,176,50);assert.equal(st(g,50,1).d,3)
 st(g,50,1).shield=2
 cast(g,174,50);assert(st(g,50,1).fragile);assert.equal(bonus(g,159),0)
 cast(g,4,50);assert.equal(st(g,50,1).d,7);assert.equal(bonus(g,159),2)
 assert.equal(st(g,50,1).fragile,false)
})
test('177 dispels, steals once and only actual power or protection',()=>{
 const g=position([1,89],[60]);st(g,60,1).shield=4;st(g,60,1).ward=true
 cast(g,177,60);assert.equal(st(g,60,1).d,1);assert.equal(bonus(g,89),3)
 assert(!st(g,60,1).ward&&!st(g,60,1).shield&&!bonus(g,1))
 const h=position([3],[60]);cast(h,177,60);assert.equal(bonus(h,3),0)
 const k=position([3],[60]);st(k,60,1).plus=1;cast(k,177,60);assert.equal(bonus(k,3),1)
})
test('178 NPCs require active inquisitor, no divine target, hold survives resurrection',()=>{
 const g=position([78],[85,118]);assert(!arc(g).options(0,178).includes(118))
 st(g,78).mute=true;assert(!arc(g).options(0,178).includes(85))
 st(g,78).mute=false;cast(g,178,85);assert.equal(st(g,85,1).d,4)
 assert(g.magic.held[1][85]);assert.equal(bonus(g,78),2)
 const h=position([],[6]);cast(h,178,6);cast(h,183,6,1);assert(st(h,6,1).mute)
})
test('179 real movement or stronghold impact, never both',()=>{
 const g=position([111],[7]);cast(g,179,7)
 assert.equal(arc(g).pos(1,7),1);assert.equal(st(g,7,1).d,3);assert.equal(bonus(g,111),2)
 const h=position([140],[50]);cast(h,179,50)
 assert.equal(st(h,50,1).d,5);assert.equal(bonus(h,140),0)
})
test('181 first healer and Ichthys require actual healing, external bonus works on a muted ally',()=>{
 const g=position([6,60,10,29,116],[])
 st(g,6).d=2;st(g,60).d=3
 cast(g,181,6)
 assert.equal(st(g,60).d,1);assert.equal(st(g,6).d,0)
 assert.deepEqual([6,10,29].map(i=>bonus(g,i)),[4,2,0])
 const h=position([6,10],[]);st(h,6).mute=true
 cast(h,181,6);assert.equal(bonus(h,6),4);assert(!bonus(h,10))
 st(h,6).strip=true;assert(!arc(h).options(0,181).includes(6))
})
test('182 immediate buff, one save, then 183 clears statuses without replaying entry',()=>{
 const g=position([91,6],[60]);st(g,6).d=3
 cast(g,182,6);assert.equal(arc(g).power(0,6),5);assert(!bonus(g,91))
 cast(g,175,6,1);assert.equal(arc(g).power(0,6),1);assert(!st(g,6).ward);assert.equal(bonus(g,91),3)
 cast(g,176,6,1);assert(g.magic.dead[0].includes(6))
 cast(g,183,6);assert.equal(arc(g).power(0,6),3);assert.equal(bonus(g,91),5)
 assert.equal(st(g,60,1).d,0);assert(!st(g,6).fragile)
 const h=position([91],[]);h.magic.discard[0].push(6)
 cast(h,183,6);assert.equal(arc(h).power(0,6),3);assert.equal(bonus(h,91),0)
 const r=position([],[]);r.rounds.push({left:[6],right:[]});st(r,6).ward=true
 cast(r,24,null);assert(!st(r,6).ward)
})
test('184 counts actual damage, heal target cannot overwrite attack log',()=>{
 const g=position([74,6],[60]);st(g,6).d=2
 const fx=cast(g,184,60)
 assert.equal(st(g,6).d,0);assert.equal(bonus(g,74),2);assert.equal(fx.healed,6)
 assert.equal(fx.v,60);assert(!fx.mended)
 const h=position([74],[60]);cast(h,184,60);assert.equal(bonus(h,74),1)
 const p=position([74],[60]);st(p,60,1).shield=4;cast(p,184,60);assert.equal(bonus(p,74),0)
})
test('real game transitions: 180 carry, no replay, swaps for both players, spell bonus ends',()=>{
 const [a,b]=Object.values(examples),g=fresh(a,b)
 lockHand(g,0,[]);lockHand(g,1,[])
 g.boards=[[7,58,6],[]];g.hands=[[180,1],[9]]
 move(g,'play',180,6);move(g,'pass');move(g,'pass')
 assert.deepEqual(g.boards,[[6],[]]);assert.equal(arc(g).score(0),4)
 assert.deepEqual([view(g,0).swaps,view(g,1).swaps],[1,1])
 for(const i of [0,1])lockHand(g,i,[g.hands[i][0]])
 const h=position([4],[1,6,7]);cast(h,173,[1,6,7]);assert.equal(arc(h).power(0,4),6)
 h.rounds.push({});assert.equal(arc(h).power(0,4),4)
})
test('all 12 have descriptions and examples, forecasts match real play from both sides',()=>{
 for(const id of spellIds)for(const side of [0,1]){
   assert(text[id].length>=5)
   const g=position([1,6,7,10,78,58],[1,6,7,10,78,58])
   g.magic.dead[side]=[60];st(g,1,side).d=2
   cast(g,id,id===173?[1,6,7]:arc(g).options(side,id)[0],side)
   assert.equal(g.magic.fx.i,id)
 }
})
