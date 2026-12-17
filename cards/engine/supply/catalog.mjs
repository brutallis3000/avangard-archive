import {readFileSync as read, writeFileSync} from 'node:fs'
const root=new URL('../',import.meta.url).href
const r=await import(root+'rules.mjs'), {examples}=await import(root+'supply/examples.mjs'),{costs}=await import(root+'supply/prices.mjs')
const notes=JSON.parse(read(new URL(root+'supply/notes.json')))
const img=x=>'data:image/webp;base64,'+read(new URL('../'+x+'.webp',root)).toString('base64')
const imgDeck=[118,109,30,114].map(n=>img('paintings/v1/'+n))
const rows=[r.ordinaryIds,r.rareIds,r.epics,r.legendary,r.divines,r.spellIds,[0]].flatMap((ids,group)=>ids.map(i=>({i,group,name:r.cards[i][0],type:r.cards[i][1],skill:r.profiles[i][0],power:r.profiles[i][1],lane:r.profiles[i][3],text:r.profiles[i][4],why:notes[i],price:costs[i]})))
let html=read(new URL('catalog.html.in',import.meta.url),'utf8').replace('@@DATA@@',()=>JSON.stringify({rows,examples})).replace('@@BANNER@@',img('citadel-snow')).replace('@@CREST@@',read(new URL('../../standalone/book.svg',root),'utf8')).replace('@@ART@@',JSON.stringify(imgDeck))
writeFileSync(process.argv[2]||'Mardita-OS.html',html,{flag:'wx'})
