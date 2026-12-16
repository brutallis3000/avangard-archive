import assert from 'node:assert/strict'
import {cards,profiles,rareIds,ordinaryIds,strength,row,capError} from './rules.mjs'
import {awardFulko} from './game.mjs'
assert.match(cards[67][0],/Фулько/)
assert(rareIds.includes(67)&&!ordinaryIds.includes(67))
assert(capError([55,65,75,95,121,67]))
assert.equal(strength(67,[67],[]),6)
for(const i of [28,30,31,97,98,99,100,102,103,1,2,3,4,5,6,8,9,11,12,13,15,16,17]){
 const delta=i>=28?3:row(i)===1?1:0
 assert.equal(strength(i,[i],[67]),Math.max(0,strength(i,[i],[])-delta),'id '+i)
 assert.equal(strength(i,[i,85],[67]),strength(i,[i,85],[]))
}
for(const bag of [[],[67]]){
 const p={bag:[...bag],foils:[],coins:0,dust:0}
 assert(awardFulko(p))
 assert(!awardFulko(JSON.parse(JSON.stringify(p))))
 assert.deepEqual(p.bag,[...bag,67])
 assert.deepEqual(p.foils,[67])
 assert.equal(p.coins,300)
 assert.equal(p.dust,200)
}
console.log('Fulko tests passed')
