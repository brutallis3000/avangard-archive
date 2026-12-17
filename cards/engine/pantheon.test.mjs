import {arc,profiles,divines,divine,ordinaryIds,capError} from './rules.mjs'
import {run} from './game.mjs'
import assert from 'node:assert/strict'
assert.equal(profiles[107][3],1)
assert.equal(profiles[114][3],2)
for(const s of [0,1]){
 const e=1-s
 function state(ours,theirs=[],rounds=[]){
  let g={a:1,b:2,opener:0,magic:{pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]},step:1,pass:[false,false],rounds,boards:[[],[]]}
  g.boards[s]=ours;g.boards[e]=theirs
  return [g,arc(g)]
 }
 let [g,z]=state([8],[],[{left:[72,38,21],right:[72,38,21]}])
 z.apply(s,24);assert.equal(z.power(s,38),12);assert.equal(g.magic.fx.returned,38)
 function buff(id,board,expected,init=()=>{}){
  let [g,z]=state(board.slice())
  init(g,z)
  const before=board.map(i=>z.power(s,i))
  z.apply(s,id)
  assert.deepEqual(board.map((i,k)=>z.power(s,i)-before[k]),expected,'god '+id)
  assert.equal(z.power(s,id),profiles[id][1])
 }
 buff(104,[72,8,2],[3,3,3])
 buff(104,[72,8],[1,1])
 buff(105,[8,2],[4,4])
 buff(106,[86,101,29,28],[2,3,3,0])
 buff(114,[4,16,6,7],[3,3,3,0])
 buff(114,[72,8,2],[3,3,0],g=>g.magic.casts52[s]=2)
 buff(108,[74,22,47],[2,2,0])
 ;[g,z]=state([],[72,8,88,7,104])
 z.st(e,7).d=1;z.st(e,8).shield=2;z.apply(s,108)
 assert.deepEqual(g.magic.fx.hits.map(a=>a[0]),[7,72,8]);assert.equal(z.st(e,7).d,4);assert.equal(z.st(e,8).d,0)
 ;[g,z]=state([],[72]);z.apply(s,108,'skipDamage');assert.equal(z.st(e,72).d,0)
 buff(113,[74,4,22,47,72],[3,3,3,0,0])
 buff(107,[8,72,7,2,3],[4,2,2,2,2])
 buff(115,[40,41,43,14],[3,3,2,0])
 buff(116,[72,8,2],[6,5,0],(g,z)=>{z.st(s,72).d=4;z.st(s,8).d=2})
 ;[g,z]=state([8],[88]);z.apply(s,117);assert.equal(z.power(e,88),3)
 ;[g,z]=state([8],[88,58]);z.apply(s,117);assert.equal(z.power(e,88),6)
 buff(118,[51,72,6],[4,2,2])
 ;[g,z]=state([78],[8,43]);z.apply(s,119);assert.equal(z.power(e,8),3);assert.equal(z.power(e,43),4)
 buff(120,[72,6,7],[3,3,3])
}
for(const id of divines)for(let k=0;k<12;k++){
 const deck=[id,...ordinaryIds.slice(0,19)]
 assert.ok(deck.slice(1).every(i=>ordinaryIds.includes(i)))
 assert.ok(!capError(deck));assert.equal(new Set(deck).size,20)
 const w={players:[1,2].map(me=>({me,deck:deck.slice(),bag:deck.slice(),rev:0,foils:[],log:[],receipts:[],packs:0,coins:0,dust:0,wins:0})),seq:0,games:[],offers:[]}
 const act=(i,a,b)=>run(w,i,a,{rev:w.players[i-1].rev,...b})
 act(1,'read');act(2,'read');act(1,'host');act(2,'join',{x:1})
 const g=w.games[0]
 for(let j=0;j<2;j++){
  assert.equal(g.hands[j].length,10);assert.equal(g.stocks[j].length,10)
  assert.ok(g.hands[j].includes(id));assert.equal(new Set([...g.hands[j],...g.stocks[j]]).size,20)
  act(j+1,'lockHand',{x:[id],y:1,step:g.step})
  assert.ok(!g.hands[j].includes(id)&&g.stocks[j].includes(id))
 }
}
console.log('14 gods, both sides, 336 opening hands and swaps OK')
