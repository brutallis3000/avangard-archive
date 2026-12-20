import * as R from '../supabase/functions/grimoire-41/rules.mjs'
import * as P from '../supabase/functions/grimoire-pve/rules.mjs'
import {step} from '../supabase/functions/grimoire-pve/engine.mjs'
import {buildRaven} from '../supabase/functions/grimoire-41/game.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const script=fs.readFileSync('cards/grimoire-047.js','utf8')
const W=Function(script.split('\n')[1]+'\n'+script.slice(script.indexOf('const divines='),script.indexOf('// Close a settled round'))+'\nreturn {arc,checkDeck,profiles,cost:supplyCost}')()
for(const m of [R,P,W]){
 let game=(a,b=[],patch=true)=>m.arc({magic:{...R.modernMagic(),balance047:patch},boards:[a,b],pass:[false,false],rounds:[],step:0,hands:[[],[]],stocks:[[],[]]})
 assert.equal(m.cost(109),10)
 assert.equal(m.profiles[109][0],'Единый строй')
 for(let i of [133,134]){
 assert.equal(game([i]).power(0,i),7);assert.equal(game([i],[],false).power(0,i),6)}
 let z=game([109,133,111,137,134])
 for(let [i,p] of [[109,10],[133,9],[111,9],[137,7],[134,7]])assert.equal(z.power(0,i),p)
 z.st(0,109).mute=true;assert.equal(z.power(0,111),7)
 z=game([109,133,134],[],false);assert.equal(z.power(0,109),12)
 z=game([133,137]);assert.equal(z.st(0,133).shield||0,0)
 z=game([133,112]);z.apply(0,137,null,true);assert.equal(z.st(0,133).shield,2);assert.equal(z.st(0,112).shield||0,0)
 z=game([133]);z.st(0,133).shield=4;z.apply(0,137,null,true);assert.equal(z.st(0,133).shield,4)
 z=game([133],[],false);z.apply(0,137,null,true);assert.equal(z.st(0,133).shield||0,0)
 z=game([70]);assert.equal(z.power(0,70),10);z.apply(1,1,null,true);assert.equal(z.power(0,70),9);assert.equal(z.power(1,1),4);z.apply(1,3,null,true);assert.equal(z.power(0,70),8)
 assert.equal(game([70],[],false).power(0,70),8);assert.equal(game([],[70]).power(1,70),10)
}
for(let i=0;i<4;i++){let x=[104,133,134,137,56,51,41,84,40,184,144,128,131,156,141,83,19,179,60,27];let g=step({bag:x,state:null},{act:'start',x,stage:i});assert(g.magic.balance047)}
for(let level of ['raven','hard','flock'])for(let god of R.divines)for(let k=0;k<4;k++){
 let a=buildRaven(level,god,true);assert(R.checkDeck(a,undefined,level==='flock'?135:100).valid)}
console.log('PASS browser, PvP, PvE, prior duels, 4 acts, 168 Raven builds')
