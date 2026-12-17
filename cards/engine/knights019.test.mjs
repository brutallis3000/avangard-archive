import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arc,cost,profiles,knightProfile019} from './rules.mjs'
import {newMagic} from '../../pve/combat.mjs'
const board=(own,enemy=[],modern=true,side=0)=>{
 const game={magic:newMagic(),boards:side?[enemy,own]:[own,enemy],pass:[false,false],rounds:[],a:1,b:2,opener:0}
 if(!modern)delete game.magic.knights019
 return arc(game)
}
test('Мэритан: сила и аура ограничена двумя рыцарями, старые матчи без изменений',()=>{
 for(const side of [0,1]){
  const own=[109,110,111,112]
  const before=board(own,[],false,side),after=board(own,[],true,side)
  assert.equal(after.power(side,109)-before.power(side,109),1)
  assert.deepEqual([110,111,112].map(i=>after.power(side,i)-before.power(side,i)),[0,1,0])
 }
 assert.equal(cost(109),8);assert.equal(cost(111),7);assert.equal(cost(112),8)
 assert.equal(knightProfile019(109,profiles[109],false)[1],8)
})
test('Румаль и Бернард: новые правила только в новом матче',()=>{
 assert.equal(board([138]).power(0,138)-board([138],[],false).power(0,138),1)
 const en=[110,140]
 assert.equal(board([134],en).power(0,134)-board([134],en,false).power(0,134),1)
})
