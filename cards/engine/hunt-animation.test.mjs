import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
const context={setInterval:()=>0,document:{addEventListener(){}}}
const victim=runInNewContext(readFileSync(new URL('../field.js',import.meta.url),'utf8')+'\nGrimoireField.huntVictim',context)
const old={id:1,step:4,round:0,boards:[[],[29,7]],dead:[[],[]],cards:new Map([['1:29',{}],['1:7',{}]])}
const live={id:1,step:5,rounds:[],boards:[[59],[7]],magic:{recent:[{i:59,s:0,step:5}],dead:[[],[29]]}}
assert.equal(victim(old,live).id,29)
assert.equal(victim(old,{...live,id:2}),null)
assert.equal(victim(old,{...live,rounds:[{}]}),null)
assert.equal(victim(old,{...live,step:4}),null)
assert.equal(victim(old,{...live,boards:[[59],[29,7]]}),null)
assert.equal(victim(old,{...live,step:6,boards:[[59],[]],magic:{...live.magic,dead:[[],[29,7]]}}),null)
assert.equal(victim(old,{...live,played:59,magic:{...live.magic,fx:{i:59,s:0,step:6}}},true).id,29)
assert.equal(victim(old,{...live,played:7,magic:{...live.magic,fx:{i:59,s:0,step:6}}},true),null)
console.log('Execution detection: PvP/Raven, campaign, no prey, duplicate refresh, other match, round change, ambiguous deaths OK')
