import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const source=readFileSync(new URL('../cards/grimoire-050.js',import.meta.url),'utf8')
function block(start,end){
 const pos=source.indexOf(start),stop=source.indexOf(end,pos+1)
 assert(pos>=0&&stop>pos,start)
 return source.slice(pos,stop)
}
const line=start=>block(start,'\n')
const code=[
 line('const cards=[['),block('const divines=[','function useClassic('),
 line('const printedId='),line('const rowAuraIds='),block('const summonDescriptions=','function forecastHtml('),
 block('function matches(i){','function finder(')
].join('\n')
runInNewContext(code+'\n'+String.raw`
const ids=[0,...allIds]
const card=i=>cards[i],godTalent=i=>talents[i],normalizeCard=s=>s.toLowerCase(),supplyMatches=()=>true
let mode,tier='',deckLane='',deckGroup='',queries={}
const expected=ids.map(i=>[i,originalCardDescription(null,i)])
assert.equal(ids.length,198)
for(const [i,t] of expected){
 assert(t && t.length>0)
 const result=battleDesc(null,i)
 assert.deepEqual(result.match(/\d+/g),t.match(/\d+/g))
 assert(actionNames(i).length,String(i))
 assert(!/к силе|щит на \d|Вылечи|от снижения силы|может оттеснить/.test(result),result)
}
for(mode of ['Колода','Альбом']){
 queries[mode]=''
 assert.equal(selectedAction[mode],'')
 for(const [key,list] of Object.entries(actionGroups)){
 selectedAction[mode]=key
 assert(actionMenu().includes('selected>'+key+'</option>'))
 assert.deepEqual(ids.filter(matches),list)
 queries[mode]=cards[list[0]][0]
 assert(ids.filter(matches).includes(list[0]))
 queries[mode]=''
 }
 selectedAction[mode]=''
 assert.equal(ids.filter(matches).length,198)
}
console.log("Descriptions normalized:",expected.filter(([i,t])=>battleDesc(null,i)!==t).length)
`,{assert,console})
