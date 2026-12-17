import {readFileSync as read, writeFileSync} from 'node:fs'
import {examples} from './samples.mjs'
import {revised} from './proposed.mjs'
import {costs} from '../prices.mjs'
import assert from 'node:assert/strict'
import * as r from './baseline/rules.mjs'
const root=new URL('../../',import.meta.url)
const notes=JSON.parse(read(new URL('../notes.json',import.meta.url)))
const data=JSON.parse(read(new URL('evidence.json',import.meta.url)))
const img=x=>'data:image/webp;base64,'+read(new URL('../'+x+'.webp',root)).toString('base64')
const imgDeck=[118,109,30,114].map(n=>img('paintings/v1/'+n))
const rows=[r.ordinaryIds,r.rareIds,r.epics,r.legendary,r.divines,r.spellIds,[0]].flatMap((ids,group)=>ids.map(i=>({i,group,name:r.cards[i][0],type:r.cards[i][1],skill:r.profiles[i][0],power:r.profiles[i][1],lane:r.profiles[i][3],text:r.profiles[i][4],why:notes[i],price:revised[i]})))
for(const row of rows){
 assert.equal(revised[row.i],data.model[row.i][2])
 assert.equal(costs[row.i],data.model[row.i][3])
}
for(const deck of Object.values(examples)){
 assert.equal(new Set(deck).size,20);assert.equal(deck.length,20)
 assert.equal(deck.reduce((n,i)=>n+revised[i],0),100)
 assert(deck.filter(r.divine).length<=1&&deck.filter(r.isSpell).length<=4)
}
let html=read(new URL('report.html.in',import.meta.url),'utf8')
  .replace('@@DATA@@',()=>JSON.stringify({rows,examples}))
  .replace('@@EVIDENCE@@',()=>JSON.stringify(data))
  .replace('@@BANNER@@',img('citadel-snow'))
  .replace('@@CREST@@',read(new URL('../../standalone/book.svg',root),'utf8'))
  .replace('@@ART@@',JSON.stringify(imgDeck))
assert(!html.includes('@@'))
writeFileSync(process.argv[2]||'Mardita-OS-100k.html',html,{flag:'wx'})
