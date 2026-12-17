import fs from 'node:fs'
import assert from 'node:assert/strict'
import {arc,ordinaryIds} from './rules.mjs'
let src=fs.readFileSync(new URL('./game.mjs',import.meta.url),'utf8').replace("'./rules.mjs'",JSON.stringify(new URL('./rules.mjs',import.meta.url).href))
const {magicBot,table,seat,startHands,lockHand,move}=await import('data:text/javascript;base64,'+Buffer.from(src+'\nexport {magicBot,table,seat,startHands,lockHand,move}').toString('base64'))
const player=me=>({me,deck:ordinaryIds.slice(0,20)})
function setup(level,first=1){
 const g=table({seq:0,games:[]},player(1),level)
 if(!level){seat(g,player(2));g.b=2;startHands(g);lockHand(g,1,[])}
 g.opener=g.turn=g.starter=first
 lockHand(g,0,[])
 assert.equal(arc(g).score(first-1),0)
 move(g,'pass')
 assert.equal(g.rounds.length,0)
 assert.equal(g.hands[first-1].length,10)
 assert.notEqual(g.turn,first)
 return g
}
for(const first of [1,2])for(const answer of [false,true]){
 const g=setup(null,first)
 if(answer)move(g,'play',g.hands[2-first][0])
 move(g,'pass')
 assert.equal(g.wa,Number(!answer||first===2))
 assert.equal(g.wb,Number(!answer||first===1));if(!answer)assert.deepEqual(g.rounds[0],{a:0,b:0,left:[],right:[],shared:true})
 assert.deepEqual(g.hands.map(h=>h.length),[10,10])
 console.log(first,answer,g.rounds[0],g.drawn.map(x=>x.length))
}
for(const level of ['easy','veteran','raven']){
 const result={}
 for(let j=0;j<Number(process.env.N||5);j++){
  const g=setup(level)
  for(let n=0;!g.rounds.length&&n<12;n++)magicBot(g)
  const {a,b,right}=g.rounds[0]
  assert.equal(a,0);assert(b>0)
  assert.deepEqual(g.hands.map(h=>h.length),[10,10]);const key=[g.wa,g.wb,right.length,g.stocks[1].length].join(',')
  result[key]=(result[key]||0)+1
 }
 console.log(level,result)
}
for(const side of [0,1]){
 const g=table({seq:0,games:[]},player(1),null)
 seat(g,player(2));g.b=2;g.opener=side+1
 const enemy=1-side
 g.boards[enemy]=[3,4,85]
 const z=arc(g)
 z.st(enemy,3).d=2
 assert.deepEqual(z.options(side,61),[3,4])
 assert.throws(()=>z.apply(side,61,85))
 assert.throws(()=>z.apply(side,61,null))
 assert.equal(z.initiative(side),0)
 const copy=structuredClone(g)
 arc(copy).apply(side,61,3,true)
 z.apply(side,61,3)
 assert.deepEqual(g.boards,copy.boards)
 assert.deepEqual(g.boards[side],[61,3])
 assert.deepEqual(g.boards[enemy],[4,85])
 assert.equal(z.st(side,3).d,0)
 assert.equal(z.initiative(side),1)
 z.apply(side,9,null)
 assert.equal(z.initiative(side),1)
 g.rounds.push({})
 assert.equal(arc(g).initiative(side),0)
 const prior=table({seq:0,games:[]},player(1),null)
 prior.opener=1;prior.b=2;prior.boards[1]=[3]
 delete prior.magic.balance614
 assert.equal(arc(prior).initiative(0),1)
 arc(prior).apply(0,61,null)
 assert.deepEqual(prior.boards[0],[61,3])
}
