import {readFileSync,writeFileSync} from 'node:fs'
import {cards} from '../../rules.mjs'
const read=path=>readFileSync(new URL(path,import.meta.url))
const image=relative=>'data:image/'+(relative.endsWith('webp')?'webp':'jpeg')+';base64,'+read('../../../../'+relative.replace(/^\//,'')).toString('base64')
const report=JSON.parse(read(process.argv[3]||'rc-results.json'))
const pve=JSON.parse(read('../../../../pve/miller-results.json'))
for(const c of report.units)c.art=image(cards[c.id][2])
const html=String(read('rc-book.html.in')).replace('@@ART@@',()=>image('pve/fulko-1.webp'))
 .replace('@@RESULTS@@',()=>JSON.stringify({report,pve}).replaceAll('<','\\u003c'))
writeFileSync(process.argv[2],html)
