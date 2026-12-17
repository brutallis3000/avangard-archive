// Self-contained report based on the recorded matches. No remote data or fonts.
import {readFileSync,writeFileSync} from 'node:fs'
const file=name=>readFileSync(new URL(name,import.meta.url))
const data=JSON.parse(file(process.argv[3]||'miller-targets.json'))
const bg='data:image/webp;base64,'+file('miller.webp').toString('base64')
const html=String(file('miller-book.html.in')).replace('@@ART@@',()=>bg).replace('@@DATA@@',()=>JSON.stringify(data).replaceAll('<','\\u003c'))
writeFileSync(process.argv[2],html)
