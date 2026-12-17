import {readFileSync,readdirSync} from 'node:fs'
import {cards,cost,checkDeck,ordinaryIds,rareIds,epics,legendary,divines,spellIds} from '../rules.mjs'
import {styles} from '../supply/lab/decks.mjs'
import assert from 'node:assert/strict'
const [main,extra,audit]=process.argv.slice(2)
const load=d=>readdirSync(d).filter(f=>f.endsWith('.ndjson')).flatMap(f=>readFileSync(d+'/'+f,'utf8').trim().split('\n').map(l=>JSON.parse(l))).sort((a,b)=>a[0]-b[0])
const groups={}
function put(k,v){
 const a=groups[k]??={n:0,w:0,d:0,l:0}
 a.n++;a[['l','d','w'][v+1]]++
}
const rows=load(main),checks=load(audit)
assert.equal(checks.length,80)
for(const row of checks)assert.deepEqual(row,rows[row[0]])
for(const [set,n] of [[rows,50000],[load(extra),1000]]){
 assert.equal(set.length,n)
 for(const [idx,r] of set.entries()){
  const [i,seed,deep,s,t,a,b,x,y]=r
  assert(i===idx&&checkDeck(a).valid&&checkDeck(b).valid)
  for(const [v,sign] of [[x,1],[y,-1]]){
   assert([-1,0,1].includes(v))
   if(s==='raven'){
    put('Ворон',v);put('Магия '+checkDeck(a).spells,v);continue
   }
   put('Первый ход',v*sign);put(deep?'Полный':'Быстрый',v*sign)
   put(styles[s][0],v);put(styles[t][0],-v)
   for(const id of new Set([...a,...b])){
    const side=Number(a.includes(id))-Number(b.includes(id))
    if(side)put('#'+id+' '+cards[id][0],v*side)
   }
  }
 }
}
for(const a of Object.values(groups))a.score=+((a.w+.5*a.d)*100/a.n).toFixed(2)
const prices={}
for(const [k,ids] of Object.entries({ordinaryIds,rareIds,epics,legendary,divines,spellIds})){
 prices[k]={}
 for(const i of ids)prices[k][cost(i)]=(prices[k][cost(i)]||0)+1
}
console.log(JSON.stringify({groups,prices},null,2))
