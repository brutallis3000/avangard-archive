// Omit login and network completely. Only the isolated preview imports this module.
import {run} from '../../cards/engine/game.mjs'
import {allIds, cards, checkDeck} from '../../cards/engine/rules.mjs'
import {step, visible, needsRefresh} from '../../supabase/functions/grimoire-pve/engine.mjs'

// Storage identity is stable across release candidates, even when the rules change.
const key='mardita.preview.6.1.0-rc.1'
const initial=[68,71,81,93,102,174,179,180,108,74,134,140,126,56,85,5,0,159,49,59]
const hero={id:1,name:cards[8][0]}
const session={user:{id:key,is_anonymous:false}}
const blocked=['queue','pulse','ready','host','join','challenge','accept','refuse','listLot','purchaseLot','removeLot']
const payments=[[30,15],[50,25],[80,40],[140,70]]

function createWorld(){
 const p={
   me:1,rev:0,coins:3500,dust:250,packs:0,wins:0,log:[],receipts:[],
   bag:[0,...allIds],foils:[0],deck:initial.slice(),spellsClaimed:true,landsGiftOpened:true,
   slots:[{name:'Засада в Дозоре',cards:initial.slice()},null,null,null,null],
   activeSlot:0,publicFace:hero,faceId:hero.id,completedActs:[]
 }
 const budget=checkDeck(p.deck,p.bag)
 if(!budget.valid||budget.spent!==100)throw Error('Проверь состав пробной колоды')
 return {world:{players:[p],games:[],offers:[],seq:0},campaign:{step:0,state:null}}
}

// Some display-only fields normally come from the campaign's persistence layer.
// Keep them in the same local transaction as the turn, including first wins.
function campaignTurn(save,player,body){
 const state=save.campaign
 const snapshot=()=>({...state,me:player.me,deck:player.deck,bag:player.bag,
   gilt:player.foils,wins:player.completedActs})
 if(needsRefresh(snapshot(),body))return {error:'Обнови страницу Хроник, чтобы играть по новым правилам.',refresh:true}
 if(body.act==='read')return visible(snapshot())
 if(body.step!==state.step)return {...visible(snapshot()),stale:true}
 state.state=step(snapshot(),body)
 state.step++
 const battle=state.state
 player.chronicle=battle.honors
 player.campaignStep=state.step
 state.fresh=battle.done==='win'&&!player.completedActs.includes(battle.k)
 if(state.fresh){
   player.completedActs.push(battle.k)
   const [coins,dust]=payments[battle.k]
   player.coins+=coins
   player.dust+=dust
   const award=id=>{player.bag.push(id);player.foils.push(id)}
   if(battle.k===1)award(63)
   if(player.completedActs.length===4)award(67)
   player.rev++
 }
 return visible(snapshot())
}

export function previewClient(store){
 function apply(fn,body){
  const save=JSON.parse(store.getItem(key))||createWorld()
  const player=save.world.players[0]
  let data
  if(fn==='grimoire-41'){
   if(blocked.includes(body.act))throw Error('Сетевая игра в тестовой версии отключена.')
   data=run(save.world,player.me,body.act,body.payload)
   data.heroes=[hero]
  }else if(fn==='grimoire-pve'){
   data=campaignTurn(save,player,body)
  }else throw Error('Нет такого режима')
  const json=JSON.stringify(save)
  if(json!==store.getItem(key))store.setItem(key,json)
  return structuredClone(data)
 }
 return {
  auth:{getSession:async()=>({data:{session}}),onAuthStateChange:()=>{}},
  functions:{async invoke(fn,{body}){
   try{
    const act=()=>apply(fn,body)
    const data=globalThis.navigator?.locks?await navigator.locks.request(key,act):act()
    return {data}
   }catch(error){
    console.warn('Локальный профиль',error)
    return {data:{error:error.name==='QuotaExceededError'?'В браузере нет места для сохранения.':error.message}}
   }
  }},
  reset(){store.removeItem(key)}
 }
}
