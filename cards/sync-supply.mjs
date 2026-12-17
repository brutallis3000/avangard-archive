// Grimoire also runs as a plain script in the archive and in guest mode.
// Copy only the catalogue, rule book and duel routines. The guest account,
// market, rewards and authentication code intentionally stay client-specific.
import { readFileSync, writeFileSync } from 'node:fs'
import { Script } from 'node:vm'
const path = name => new URL(name, import.meta.url)
const read = name => readFileSync(path(name), 'utf8')
function offset(text, pattern) {
  const pos = text.indexOf(pattern)
  if (pos < 0 || pos !== text.lastIndexOf(pattern)) throw Error('Проверь границу блока ' + pattern)
  return pos
}
function extract(text, start, end) {
  const a = offset(text, start), b = offset(text, end)
  if (b <= a) throw Error('Блоки поменялись местами')
  return text.slice(a,b)
}
function update(text, start, end, value) {
  const previous = extract(text, start, end)
  return text.replace(previous, () => value)
}

const client = read('grimoire.js')
const engine = read('engine/game.mjs')
const rules = read('engine/rules.mjs')
const catalogue = extract(rules, 'const cards=[[', 'const divines=')
let logic = extract(rules, 'const divines=', '\nexport {').trimEnd()
// The UI needs the identity of the protector, the simulation needs a boolean.
if (!logic.includes('const protector=')) {
  const test = /const rowProtected=\(a,r\)=>a\.some\((v=>!statusOf\(a,v\)[^\n]+)\)/
  if(!test.test(logic)) throw Error('Проверь определение защиты ряда')
  logic = logic.replace(test, 'const protector=(a,r)=>a.find($1)\nconst rowProtected=(a,r)=>protector(a,r)!=null')
    .replace('return {options,apply,score,', 'return {protector,options,apply,score,')
}
if(!/return \{[^}]*\bprotector\b/.test(logic)) throw Error('arc не возвращает защитника ряда')
let output = update(client,'const cards=[[',"const section=document.querySelector('#tab-cards')",catalogue)
output = update(output, 'const divines=', 'let choice=null;', logic+'\n\n')
output = update(output, '\nconst links={1:[9]', '\nfunction finish(w,g,',
  extract(engine,'\nconst links={1:[9]', '\nfunction finish(w,g,'))
output = update(output, '\nconst DECK_SIZE=20', '\nconst base={bag:',
  extract(engine,'\nconst DECK_SIZE=20','\nexport function run(w,id,act,b='))
output = update(output, '\nfunction project(g,p,w)', '\nfunction run(w,id,act,b=',
  extract(engine,'\nfunction project(g,p,w)', '\nconst DECK_SIZE=20')
    .replace('opponent:rival?display(rival):null,',''))
output = update(output, "\n case 'selectDeck':", "\n case 'offer':",
  extract(engine, "\n case 'selectDeck':", "\n case 'listLot':").replace("if(act==='deck')deckMarks(p,d);",''))
new Script(output, {filename: 'grimoire.js'})
if(output!==client) {
  if(process.argv.includes('--check')) throw Error('Обнови клиент командой node cards/sync-supply.mjs')
  writeFileSync(path('grimoire.js'),output)
}
