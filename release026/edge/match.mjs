import * as R from './rules.mjs'
import {applyDuelTurn,lockHand,ravenTurn,buildRaven,reserveBot} from './game.mjs'
export {R,applyDuelTurn,lockHand,ravenTurn,reserveBot}
export const summonIds=[26,67,95,119,120,122,125,130,148]
const core=[26,67,95,122,125,130,148,1,9,10,56,79,82,87,99,103,174,175,177,180]
export const gods=R.divines
const shuffle=a=>{a=[...a];for(let j=a.length-1;j>0;j--){let k=Math.floor(Math.random()*(j+1));[a[j],a[k]]=[a[k],a[j]]}return a}
export function playerDeck(god){
 const d=[god,...core.filter(i=>i!==god).slice(0,19)]
 if(!R.checkDeck(d).valid)throw Error('Нелегальная тестовая колода')
 return d
}
const stats=d=>({initial:d.slice(),cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0,plain:false})
const flags=()=>({gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,rows013:true,knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]})
export function match(god=120,foe=119,stress=true){
 const a=playerDeck(god),b=buildRaven('raven',foe), aa=stress?a:shuffle(a), bb=shuffle(b)
 if(!bb.slice(0,10).includes(foe)){let i=bb.indexOf(foe);[bb[0],bb[i]]=[bb[i],bb[0]]}
 if(!aa.slice(0,10).includes(god)){let i=aa.indexOf(god);[aa[0],aa[i]]=[aa[i],aa[0]]}
 const g={id:1,magic:{...flags(),gods026:true,summon025:true,summonTest:[summonIds,summonIds],ratAura:true,formationTest:2,auraTest:4,tokenPowerTest:2},tactical:true,starter:1,opener:1,drawn:[aa.slice(0,10),bb.slice(0,10)],a:1,b:-1,level:'raven',boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:1,step:0,hands:[aa.slice(0,10),bb.slice(0,10)],stocks:[aa.slice(10),bb.slice(10)],swaps:[0,0],stats:[stats(a),stats(b)]}
 return g
}
export function advance(g){
 let n=0
 while(!g.done){
  if(g.prep){for(let s of [0,1])if(g.prep&&!g.prep[s])lockHand(g,s,[]);continue}
  if(g.turn===g.a)break
  if(++n>30)throw Error('Ворон не завершил ход')
  ravenTurn(g)
 }
}
export function play(g,id,target){if(g.done||g.turn!==g.a)throw Error('Не твой ход');applyDuelTurn(g,'play',id,reserveBot(g,id,target));advance(g)}
export function pass(g){if(g.done||g.turn!==g.a)throw Error('Не твой ход');applyDuelTurn(g,'pass');advance(g)}
