// Run from the repository root. Optional BASE_DIR points to a separate checkout
// of the previous release, to test the same valid 100-point rosters there.
import {readFileSync,appendFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {scenario} from '../cards/engine/supply/lab/spell-decks.mjs'
import {checkDeck,ordinaryIds,rareIds} from '../cards/engine/rules.mjs'
const [path,first='0',count='24',stride='1']=process.argv.slice(2)
writeFileSync(path,'',{flag:'wx'})
const root=resolve(process.env.BASE_DIR||'.')
let src=readFileSync(resolve(root,'supabase/functions/grimoire-pve/engine.mjs'),'utf8')
  .replace("'../../../pve/combat.mjs'",JSON.stringify(pathToFileURL(resolve(root,'pve/combat.mjs')).href))
if(process.env.BASE_DIR)src=src.replace('&&!capError(deck)','') // pre-OS rarity cap only
const expose='\nexport {campaign,score,profiles,isSpell,divine};'
const {step,visible,campaign,score,profiles,isSpell,divine}=await import('data:text/javascript;base64,'+Buffer.from(src+expose).toString('base64'))
function rng(seed){
 let x=seed>>>0
 return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)+.5)/4294967296}
}
const worth=i=>divine(i)?13:isSpell(i)?5:profiles[i][1]
function move(g,skill,rnd){
 if(g.choice)return {act:'retreat',x:!!skill&&g.gate>=15&&g.totals[0]<=g.totals[1]}
 if(g.pause)return {act:'next'}
 if(g.side)return {act:'bot'}
 const hand=g.hands[0],pass={act:'play',x:null},gap=hand.length-g.hands[1].length
 const [a,b]=g.totals,lead=a-b,critical=g.wins[1]>=1
 const cost=i=>i===183&&!g.magic.discard[0].length?1:worth(i)
 if(g.swaps&&skill&&g.stocks[0].length){
  const c=hand.slice().sort((i,j)=>cost(i)-cost(j))[0]
  if(c!=null&&cost(c)<=4)return {act:'swap',x:c}
 }
 if(!hand.length||g.pass[1]&&lead>0)return pass
 const z=campaign(g),options=[]
 for(const i of hand){
  let targets=i===173?z.volleys(0):z.options(0,i)
  if(!targets.length&&!isSpell(i))targets=[null]
  if(i===173)targets=targets.filter(t=>!(t.length===3&&t[0]===t[1]&&t[1]===t[2])).slice(0,12)
  if(!skill&&targets.length>1)targets=[targets[Math.floor(rnd()*targets.length)]]
  for(const target of targets){
   const f={...g,boards:g.boards.map(x=>x.slice()),magic:structuredClone(g.magic)}
   campaign(f).play(i,target,true)
   const [l,r]=score(f).totals
   const margin=l-r
   const future=skill&&(i===61&&z.diplomacyTargets(0).length?4:i===180&&g.rounds.length<2&&profiles[target][1]<=5?3:0)
   options.push({x:i,target,margin,u:margin+future+(skill?.4:5)*rnd()})
  }
 }
 if(!options.length)return pass
 options.sort((x,y)=>y.u-x.u)
 const best=options[0]
 if(!critical&&!g.pass[1]){
  if(lead>=(skill?7:12)&&gap<=0||lead< -(skill?11:15)&&gap<=0&&best.margin<=0)return pass
  if(skill&&g.wins[0]&&gap<0&&lead<0)return pass
  if(skill&&hand.length<7&&lead>0&&gap<=0)return pass
 }
 if(g.pass[1]){
  const win=options.filter(x=>x.margin>0).sort((a,b)=>a.margin-b.margin)[0]
  if(win&&skill)return {act:'play',x:win.x,target:win.target}
  if(!critical&&lead< -10&&gap<=0&&best.margin<=0)return pass
 }
 return {act:'play',x:best.x,target:best.target}
}
for(let k=+first;k<+count;k+=+stride){
 const sample=scenario(8310+k)
 const type=k%6===4?'units':k%6===5?'starter':'magic'
 let deck=type==='units'?sample.body:sample.deck
 if(type==='starter'){
  const rnd=rng(Math.imul(79047+k,2246822519))
  do {
   const pool=ordinaryIds.slice()
   deck=[0,rareIds[Math.floor(rnd()*rareIds.length)]]
   while(deck.length<20)deck.push(pool.splice(Math.floor(rnd()*pool.length),1)[0])
  } while(!checkDeck(deck).valid)
 }
 const n=deck.filter(isSpell).length,style=type==='starter'?null:sample.style
 assert(checkDeck(deck).valid)
 const games=[]
 for(const skill of [0,1])for(let stage=0;stage<4;stage++){
  if(process.env.ACT&&stage+1!==Number(process.env.ACT))continue
  const rand=rng(Math.imul(65539+k,261594719))
  Math.random=rng(Math.imul(68511+k*4+stage,313599991))
  let state=step({bag:deck},{act:'start',x:deck,stage})
  for(let turn=0;!state.done;turn++){
   assert(turn<110)
   const shown=structuredClone(visible({state}).state)
   assert(shown.hands[1].every(x=>x===null))
   const action=move(shown,skill,rand)
   try {state=step({state},action)} catch(e) {throw new Error([k,skill,stage,JSON.stringify(action),e.message].join(" "))}
  }
  games.push({stage,skill,w:state.done,gate:state.gate,t:state.turn,rounds:state.rounds,casts:state.spent?.length||0})
 }
 appendFileSync(path,JSON.stringify({k,type,n,style,os:checkDeck(deck).spent,deck,games})+'\n')
}
