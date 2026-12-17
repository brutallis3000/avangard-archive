import {readFileSync,writeFileSync} from 'node:fs'
import {cards,profiles,spellIds} from './baseline/rules.mjs'
import {revised} from './index.mjs'
import {text} from './spell-text.mjs'
import {support} from './spell-decks.mjs'
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8')
const result=JSON.parse(read('./spell-results.json'))
const art='data:image/webp;base64,'+readFileSync(new URL('../../../spells.webp',import.meta.url)).toString('base64')
const catalogue=spellIds.map(id=>{
 const [group,description,setup,...steps]=text[id]
 const {points,games}=result.solo[id]
 return {id,name:cards[id][0],cost:revised[id],old:profiles[id][4],group,description,
  allies:support[id].map(i=>i===67?'Доктор Фулько Миллер':cards[i][0]),example:{setup,steps},
  stats:{games,before:points.old,after:points.new}}
})
const html=read('./spell-book.html.in').replace('{{ART}}',()=>art)
 .replace('{{SPELLS}}',()=>JSON.stringify(catalogue).replaceAll('<','\\u003c'))
writeFileSync(process.argv[2],html)
