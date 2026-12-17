import fs from 'node:fs'
import assert from 'node:assert/strict'
import {arc,capError} from './rules.mjs'
let src=fs.readFileSync(new URL('./game.mjs',import.meta.url),'utf8').replace("'./rules.mjs'",JSON.stringify(new URL('./rules.mjs',import.meta.url).href))
const {magicBot,stats,table,buildRaven,lockHand,robot}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {magicBot,stats,table,buildRaven,lockHand,robot}').toString('base64'))
function position(hand,left=[],right=[],enemy=[1,2,3],wa=1,wb=1){
 return {a:1,b:-1,turn:-1,opener:1,step:2,tactical:true,level:'raven',wa,wb,rounds:wa||wb?[{left:[],right:[]}]:[],pass:[false,false],stats:[stats(enemy),stats(hand)],boards:[left,right],hands:[enemy,hand],swaps:[0,0],magic:{held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]}}
}
for(const [i,j] of [[8,38],[40,41],[83,84],[92,94],[3,44]]){
 const g=position([i,42],[1],[j])
 magicBot(g)
 assert(g.boards[1].includes(i),'link '+i)
}
const g=position([175],[38,3],[1])
magicBot(g)
assert.deepEqual(g.magic.fx.deaths,[[0,38]])
const lose=position([8,38,3,44],[114,119,8,38],[],[2,3,4,5,6],0,0)
magicBot(lose);assert(lose.pass[1])
const handA=position([40,41,175,144],[38,3],[],[101,4,3])
const handB=structuredClone(handA);handB.hands[0]=[175,184,59]
for(const b of [handA,handB])magicBot(b)
assert.deepEqual(handA.magic.fx,handB.magic.fx)
const patterns=new Set()
for(let n=0;n<150;n++){
 const d=buildRaven();patterns.add(d.slice(0,4).join());assert(!capError(d)&&new Set(d).size===20)
}
assert(patterns.size>=10)
for(let level of ['easy','veteran','raven']){
 for(let k=0;k<8;k++){
 const match=table({seq:0,games:[]},{me:1,deck:buildRaven()},level)
 lockHand(match,0,[]);robot(match)
 assert(match.turn===1||match.done||match.prep)
 }
}
console.log('OK',patterns.size)
// Both targets have five power. Prefer denying a future link over a spent trigger.
for(const left of [[27,38],[38,27]]){
 const duel=position([175],left,[])
 magicBot(duel)
 assert.deepEqual(duel.magic.fx.deaths,[[0,38]])
}
// Kill the damaged partner and remove the other card's bonus.
const broken=position([175],[27,8,38],[])
broken.magic.states[0][38]={d:3,plus:0}
const score=arc(broken).score(0)
magicBot(broken)
assert.equal(score-arc(broken).score(0),8)
// An efficient win after a pass should keep the pair for next round.
const save=position([8,38,27],[4],[],[2,3,4],0,0)
save.opener=-1;save.pass[0]=true
magicBot(save)
assert.deepEqual(save.hands[1],[8,38])
