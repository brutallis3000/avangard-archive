// Shared Grimoire catalogue and abilities. Campaign-only units follow the entire catalogue.
export {legacyDescription} from './rules-legacy040.mjs'
import {arc,profiles,divine,carryOver as legacyCarryOver} from './rules-legacy040.mjs'
import {arc as sharedArc,modernMagic,carryOver as sharedCarryOver,cards as sharedCards,profiles as sharedProfiles,isToken,tokenIds,summonSpecs} from "../cards/engine/rules-062.mjs"
export {isToken,tokenIds,summonSpecs}
export {pre047,cardProfile024,cardProfile023,cardProfile018,cardProfile017,knightProfile019,reservePlan,reserveCommit,divines,divine,allIds,epics,order,legendary,rareIds,ordinaryIds,capError,isSpell,cost,checkDeck} from "../cards/engine/rules-062.mjs"
export const legacyUnits=profiles
export const units=sharedProfiles.slice(0,profiles.length),cards=sharedCards.slice(0,profiles.length)
export const summonCards=sharedCards,summonProfiles=sharedProfiles
export const newSpellIds=Array.from({length:10},(_,i)=>230+i)
export function carryOver(game,powers){return (game.magic?.unified041?sharedCarryOver:legacyCarryOver)(game,powers)}
// Old campaigns stored Miller at 173..194. Only translate card fields, never scores.
export function upgrade(state){
 if(!state||state.catalogue===profiles.length)return state
 const offset=state.catalogue??173
 const id=x=>Number.isInteger(x)&&x>=offset?x+profiles.length-offset:x
 const groups=a=>a.map(side=>side.map(id))
 const burn=Object.fromEntries(Object.entries(state.burn||{}).map(([k,v])=>[id(+k),v]))
 const remap=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[id(+k),v]))
 const magic=state.magic
 const patch=magic?{magic:{...magic,states:magic.states.map(remap),held:magic.held.map(remap),
  discard:groups(magic.discard),dead:groups(magic.dead),recent:[],fx:null}}:{}
 return {...state,...patch,catalogue:profiles.length,burn,boards:groups(state.boards),hands:groups(state.hands),
  stocks:groups(state.stocks),played:id(state.played),last:id(state.last),
  archive:state.archive.map(r=>({...r,left:r.left.map(id),right:r.right.map(id)}))}
}
export function opening(stock){
 const i=stock.findIndex(divine)
 if(i>=10){
  const j=Math.floor(Math.random()*10)
  ;[stock[i],stock[j]]=[stock[j],stock[i]]
 }
}
export function newMagic(){
 return {...modernMagic(),fulko040:true,unified041:true}
}
function duel(game,boards,context){
 const state={boards,rounds:game.archive,pass:game.pass,magic:game.magic,step:game.turn,a:0,b:1,hands:game.hands,stocks:game.stocks}
 const z=(game.magic.unified041?sharedArc:arc)(state,context)
 return {...z,play(i,target,preview=false,side=0){
  if(!Number.isInteger(i)||i<0||!(i<units.length||newSpellIds.includes(i)&&game.magic?.spellTrial===2||side===1&&game.magic.unified041&&context.story?.includes(i)))throw Error('Недоступная карта')
  z.apply(side,i,target,preview)
  if(!side&&game.magic.supply1&&i===61&&state.magic.fx?.v!=null){
   // A recruit joins our side at its printed position, free of enemy displacement.
   const old=state.magic.states[1][state.magic.fx.v]
   if(old)delete old.lane
  }
  game.boards=state.boards
 }}
}
// Only new campaigns use fixed thresholds. No second penalty for playing powerful cards.
export const previousFormations=[[2,4,6],[2,4,6],[4],[4]]
export const formations=[[2,3,4,5,7],[2,3,5,8],[5],[4]]
export function pressure(k,count,version=2){
 const levels=version===2?formations:previousFormations
 return levels[k].filter(n=>count>=n).length
}
export function optional(i,magic){return !!magic?.rowAura042&&[17,68,93,188].includes(i)|| [4,6,22,27,47,74,108,134].includes(i)}

export function protectedRow(game,side,board,r,row,fallback){
 if(!game.magic?.balance613)return fallback(board,r)
 return board.some(i=>{
  const st=game.magic.states[side][i]
  if(st?.mute)return false
  if(game.magic.rowAura042&&(st?.lane??row(i))!==row(i))return false
  if(i===85)return true
  return (st?.lane??row(i))===r&&(i===137?r===2:[7,10,29,51,58,101,127].includes(i))
 })
}
export function campaign(game,boards,{profiles,basePower,row,cards,ordinaryIds,doctor,penaltyTargets,penalty,rowProtected,first,suit,miller}){
 // Planning a move must not persist states for hidden cards in the bot hand.
 if(boards!==game.boards)game={...game,magic:{...game.magic,concentration:structuredClone(game.magic.concentration),states:game.magic.states.map(side=>Object.fromEntries(Object.entries(side).map(([id,status])=>[id,{...status}])))}}
 const weak=penaltyTargets(game,boards)
 return duel(game,boards,{
  profiles,basePower,row,cards,unified:!!game.magic.unified041,story:doctor,ordinaryIds:ordinaryIds.concat(game.magic.unified041?doctor.filter(i=>i!==first+19&&i!==first+20):doctor),bosses:[first+19,first+20],
  current(side,i,value){
   const loss=(game.burn[i]||0)+(!side&&weak.includes(i)?penalty(game.k,i):0)
   return Math.max(0,value-(protectedRow(game,side,boards[side],game.magic.states[side][i]?.lane??row(i),row,rowProtected)?0:loss))
  },
  bonus(i,a,b,status){
   if(i<first||i===223||isToken(i))return 0
   const has=j=>a.includes(first+j),count=s=>a.filter(x=>suit(x)===s).length
   const tools=has(8)&&!game.magic.states[a===boards[0]?0:1][first+8]?.mute&&
    a.filter(x=>suit(x)===1&&x!==first+8).slice(0,3).includes(i)
   return Number(tools)+(status.mute?0:miller[i-first][5]?.(has,count,a,b,game)||0)
  }
 })
}
