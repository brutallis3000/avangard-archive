import {divine,isSpell,spellIds,divines,allIds} from '../../rules.mjs'
import {links} from './sim.mjs'
import assert from 'node:assert/strict'
export const styles=[
 ['Защита Калгора',118,85,131,144,155,83,84,7,6,127,10,101,58],
 ['Постройки Дургарна',106,100,2,66,86,30,50,103,99,142,101,28,102,98,31],
 ['Слабые союзники',113,1,87,99,12,18,22,74,89,6,29,51,58,14,47,19],
 ['Пары Ютара',107,39,96,12,127,124,3,44,40,41,134,135],
 ['Одиночки Вольмина',105,93,62,17,110,123,36,19,68,11,5,157],
 ['Маги Стрегонара',114,4,16,36,80,31,133,174,138,176,160,13,129],
 ['Урон Геррала',108,4,6,22,74,134,176,174,27,47,14,140,184,136],
 ['Павшие Эрулата',115,40,41,95,128,130,14,12,21,39,15,8,38,32,160,22],
 ['Лечение Ихтис',116,7,32,64,96,95,112,6,55,110,75,0,124],
 ['Дозор Мьеграза',117,55,126,159,5,14,79,141,82,111,58,56],
 ['Мор Шибайлы',119,43,78,122,156,70,73,42,67,89,80,5],
 ['Оплот Кригели',120,26,10,56,103,65,154,53,102,101,29,100,2],
 ['Возвращение Джейры',24,91,121,3,44,12,14,183,40,41,21,38,19,11,128],
 ['Три ряда Кегадора',104,0,25,90,63,129,23,45,65,103,135,81],
 ['Ясный Взор',null,109,110,134,135,139,140,176,133,111,112,136,137,138],
 ['Контроль без бога',null,59,61,67,89,177,70,43,78,111,14,126,159,178],
 ['Смешанные с богом',-1],['Смешанные без бога',null],
 ['Связки с богом',-1],['Связки без бога',null]
]
export function random(seed){
 let x=seed>>>0
 return n=>{
  x^=x<<13;x^=x>>>17;x^=x<<5
  return Math.floor((x>>>0)/4294967296*n)
 }
}
export function split(idx){
 const cycle=Math.floor(idx/styles.length), i=idx%styles.length
 const j=(i+1+(cycle*7)%19)%20
 return [i,j]
}
export function build(style,seed,cost){
 const rnd=random(seed), pick=a=>a[rnd(a.length)]
 const [,god,...core]=styles[style],deck=[],used=new Set()
 const pool=[0,...allIds].filter(i=>!divine(i)&&!isSpell(i))
 const cheap=pool.slice().sort((a,b)=>cost[a]-cost[b])
 const target=100-rnd(4)
 let amount=0,spells=0
 function reserve(x){
   let n=19-deck.length,sum=0
   if(!n)return 0
   for(const i of cheap)if(i!==x&&!used.has(i)){
    sum+=cost[i];if(!--n)break
   }
   return sum
 }
 function fits(x){return !used.has(x)&&!(isSpell(x)&&spells===4)&&amount+cost[x]+reserve(x)<=100}
 function add(x){deck.push(x);amount+=cost[x];used.add(x);if(isSpell(x))spells++}
 if(god!==null)add(god<0?pick(divines):god)
 if(core.length){
  // Vary even signature pieces to separate the value of the combo from one ID.
  if(rnd(4)!==0)add(core.shift())
  const n=3+rnd(5)
  for(let k=0;k<n&&core.length;k++){
   const x=core.splice(rnd(core.length),1)[0]
   if(fits(x))add(x)
  }
 }
 const quota=style===5?4:rnd(5)
 const spellsLeft=spellIds.filter(x=>!used.has(x))
 while(spells<quota&&spellsLeft.length){
  const x=spellsLeft.splice(rnd(spellsLeft.length),1)[0]
  if(fits(x))add(x)
 }
 while(deck.length<20){
  const slots=20-deck.length
  const candidates=pool.filter(x=>!used.has(x))
  const linked=deck.flatMap(i=>links[i]||[]).filter(x=>candidates.includes(x))
  let x
  if(slots>2&&linked.length&&rnd(100)<(style>=18?70:style>=16?0:24)){
   const v=pick(linked)
   if(fits(v))x=v
  }
  if(x===undefined){
   const average=(target-amount)/slots
   const goal=slots===1?100-amount:average+(rnd(11)-5)*Math.min(.78,slots/4)
   const start=rnd(candidates.length)
   let best=Infinity
   for(let j=0;j<candidates.length;j++){
    const v=candidates[(start+j)%candidates.length]
    const score=Math.abs(cost[v]-goal)+(slots===1?0:rnd(300)/100)
    if(score<best&&fits(v)){x=v;best=score}
   }
  }
  assert(x!==undefined)
  add(x)
 }
 assert.equal(used.size,20);assert(!globalThis.simCap(deck))
 return deck
}
