import {run} from './game.mjs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
function setup(){
 const p={me:1,deck:Array.from({length:20},(_,i)=>i+1),bag:[],foils:[],packs:2,coins:5000,dust:17,wins:0,rev:0,receipts:[],log:[]}
 p.bag=p.deck.slice()
 const w={players:[p],games:[],offers:[],seq:0}
 run(w,1,'read')
 return {p,w}
}
test('Пять платных наборов, повтор запроса и нехватка монет',()=>{
 for(const [x,price] of [200,400,1200,2000,800].entries()){
 const {p,w}=setup(),b={x,rev:p.rev},before=p.coins,d=p.dust
 const r=run(w,1,'buy',b)
 assert.equal(r.packDust,30);assert.equal(r.dust,d+30);assert.equal(r.coins,before-price)
 assert.equal(new Set(r.prize).size,5)
 assert.throws(()=>run(w,1,'buy',b));p.coins=0
 assert.throws(()=>run(w,1,'buy',{x,rev:p.rev}));assert.equal(p.dust,d+30)
 }
})
test('Бесплатные открытия без бонуса',()=>{
 for(const act of ['loginPack','pack','landsPack','spellPack']){
 const {p,w}=setup(),d=p.dust
 const r=run(w,1,act,{rev:p.rev})
 assert.equal(r.dust,d);assert.equal(r.packDust,undefined)
 }
})
