import {run} from './game.mjs'
import {run as legacyRun} from './game-legacy.mjs'
const url=Deno.env.get('SUPABASE_URL')
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'private, no-store'}
const reply=(data,status=200)=>Response.json(data,{headers,status})

// Private analytics: one record per committed PvP action, never exposed in a response.
function duelEvent(w,me,act,b,before,modern){
 if(act==='ready'||act==='accept')act='join'
 if(!['join','play','pass','swap','leave'].includes(act))return null
 const after=w.games.find(g=>[g.a,g.b].includes(me))
 const g=after||before
 if(!g||g.level||!(g.b>0))return null
 const state=g=>g?{step:g.step,boards:g.boards,pass:g.pass,rounds:g.rounds,wa:g.wa,wb:g.wb,turn:g.turn===g.a?0:1}:null
 const result=!after?w.players.find(p=>p.me===me)?.log?.find(e=>e.id===g.id):null
 return {gameId:g.id,balanceVersion:g.magic?.balance047?'0.1.47':g.magic?.rework046?'0.1.46':g.magic?.balance045?'0.1.45':g.magic?.ladron044?'0.1.44':g.magic?.balance018?'0.1.18':g.magic?.balance017?'0.1.17':g.magic?.knights019?'0.1.9':g.magic?.reserve616?'6.1.6':g.magic?.balance614?'6.1.4':g.magic?.balance613?'6.1.3':g.magic?.supply1?'6.1':g.magic?.pantheon55?'5.5':g.magic?.diplomacy54?'5.4':g.magic?.balance53?'5.3':g.magic?.casts52?'5.2':modern?'5.0':'4.2',tactical:!!g.tactical,action:act,side:me===g.a?0:1,
  card:act==='play'?b.x:null,before:state(before),after:state(after),
  result:result?{winner:result.result===g.a?0:result.result===g.b?1:null,rounds:result.rounds,wa:result.wa,wb:result.wb,conceded:result.conceded}:null}
}

Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 const auth=req.headers.get('authorization')
 if(req.method!=='POST'||!auth?.startsWith('Bearer '))return reply({error:'Войди в кабинет'},401)
 try{
 const identity=await fetch(url+'/auth/v1/user',{headers:{authorization:auth,apikey:key}})
 if(!identity.ok)return reply({error:'Войди в кабинет заново'},401)
 const {id:actor,is_anonymous}=await identity.json()
 if(!actor||is_anonymous)return reply({error:'Войди в кабинет'},401)
 const body=await req.text()
 if(body.length>4096)return reply({error:'Запрос слишком большой'})
 const {act,payload:b}=JSON.parse(body)
 if(typeof act!=='string'||!b||typeof b!=='object'||Array.isArray(b))return reply({error:'Проверь действие'})
 if(b.mutants015!==true)return reply({error:"Гримуар 0.1.15 обновился. Перезагрузи страницу для продолжения."})
 const modern=b.catalogVersion===159
 if(!modern||b.catalogVersion===160||b.catalogVersion===157||(modern&&!['4.6.2','5.0'].includes(b.balanceVersion)))return reply({error:'Вышел Гримуар 5.0. Перезагрузи страницу для продолжения.'})
  if(b.balanceVersion!=='5.0'&&act!=='read')return reply({error:'Вышел Гримуар 5.0. Обнови страницу.'})
 if(b.spell055!==true)return reply({error:"Гримуар обновился. Перезагрузи страницу для продолжения."})
 const needs047=b.balance047!==true
 const reload047=()=>reply({error:'Вышел Гримуар 0.1.47. Обнови страницу для продолжения.'})
 if(needs047&&['deck','selectDeck','train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reload047()
 const needs046=b.rework046!==true
 const reload046=()=>reply({error:'Вышел Гримуар 0.1.46. Обнови страницу для продолжения.'})
 if(needs046&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reload046()
 const needs045=b.balance045!==true
 const reload045=()=>reply({error:'Вышел Гримуар 0.1.45. Обнови страницу для продолжения.'})
 if(needs045&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reload045()
 const needs042=b.rowAura042!==true||b.godLab043!==true||b.ladron044!==true
 const reload042=()=>reply({error:'Вышел Гримуар 0.1.44. Обнови страницу для продолжения.'})
 if(needs042&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reload042()
 const needsSupply=b.supply1!==true||b.balance613!==true||b.balance614!==true
 const needsRaven=b.raven010!==true
 const reloadRaven=()=>reply({error:'Вышел Гримуар 0.1.10. Обнови страницу для продолжения.'})
 if(needsRaven&&act==='train'&&b.x==='flock')return reloadRaven()
 if(b.diamond019!==true&&['buy','melt','listLot','purchaseLot','finishCard'].includes(act))return reply({error:'Гримуар 0.1.19 обновился. Перезагрузи страницу для продолжения.'})
 const needs027=b.flock027!==true
 const reload027=()=>reply({error:"Стая Воронов обновилась до 135 ОС. Обнови страницу для новой дуэли."})
 if(needs027&&act==='train'&&b.x==='flock')return reload027()
 const needs026=b.gods026!==true
 const reload026=()=>reply({error:"Вышел Гримуар 0.1.26. Обнови страницу для продолжения."})
 if(needs026&&["train","host","join","challenge","accept","queue","pulse","ready"].includes(act))return reload026()
 const needs025=b.summon025!==true
 const reload025=()=>reply({error:"Вышел Гримуар 0.1.25. Обнови страницу для продолжения."})
 if(needs025&&["train","host","join","challenge","accept","queue","pulse","ready"].includes(act))return reload025()
 const needs024=b.gods024!==true
 const reload024=()=>reply({error:"Вышел Гримуар 0.1.24. Обнови страницу для продолжения."})
 if(needs024&&["train","host","join","challenge","accept","queue","pulse","ready","deck","selectDeck"].includes(act))return reload024()
 const needs023=b.balance023!==true
 const reload023=()=>reply({error:"Вышел Гримуар 0.1.23. Обнови страницу для продолжения."})
 if(needs023&&["train","host","join","challenge","accept","queue","pulse","ready"].includes(act))return reload023()
 const needs022=b.directed022!==true
 const reload022=()=>reply({error:"Вышел Гримуар 0.1.22. Обнови страницу для продолжения."})
 if(needs022&&["train","host","join","challenge","accept","queue","pulse","ready"].includes(act))return reload022()
 const needs018=b.balance018!==true
 const reload018=()=>reply({error:'Вышел Гримуар 0.1.18. Обнови страницу для продолжения.'})
 if(needs018&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reload018()
 const needs017=b.balance017!==true
 const reload017=()=>reply({error:'Вышел Гримуар 0.1.17. Обнови страницу для продолжения.'})
 if(needs017&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reload017()
 const needsRows=b.rows013!==true
 const reloadRows=()=>reply({error:'Вышел Гримуар 0.1.13. Обнови страницу для продолжения.'})
 if(needsRows&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reloadRows()
 const needsKnights=b.knights019!==true
 const reloadKnights=()=>reply({error:'Вышел Гримуар 0.1.9. Обнови страницу для продолжения.'})
 if(needsKnights&&['deck','selectDeck','train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reloadKnights()
 const needsAura=b.aura617!==true
 const reloadAura=()=>reply({error:'Вышел Гримуар 6.1.7. Обнови страницу для продолжения.'})
 if(needsAura&&['train','host','join','challenge','accept','queue','pulse','ready'].includes(act))return reloadAura()
 const reloadSupply=()=>reply({error:'Вышли правила снабжения. Обнови страницу для продолжения.'})
 if(needsSupply&&['deck','selectDeck','train','host','challenge','accept','queue','pulse','ready'].includes(act))return reloadSupply()
 async function sync(cmd,args){
  const res=await fetch(url+'/rest/v1/rpc/av41_sync',{method:'POST',headers:{'content-type':'application/json',apikey:key,authorization:'Bearer '+key},body:JSON.stringify({actor,cmd,args})})
  const data=await res.json()
  if(!res.ok){
   if(data.code==='P0001')return {error:data.message}
   console.error('grimoire sync',res.status,data.code)
   throw Error('sync')
  }
  return data
 }
 // Refresh only the authenticated player's own campaign record.
 let campaign=null
 if(act==='dress'||act==='read'&&b.faces==='yes'){
  const resp=await fetch(url+'/rest/v1/rpc/hunter_step',{method:'POST',headers:{'content-type':'application/json',apikey:key,authorization:'Bearer '+key},body:JSON.stringify({actor})})
  if(resp.ok){const own=await resp.json();campaign={chronicle:own.state?.honors||{},completedActs:own.wins||[],campaignStep:own.step}}
 }
 let cmd=['reward','award','face'].includes(act)?act:'read'
 for(let attempt=0;attempt<5;attempt++){
  const snap=await sync(cmd,{rev:b.rev,faces:b.faces,hero:b.hero,event:b.event,category:b.category})
  if(snap.error)return reply({error:snap.error})
  cmd='read'
  const {world:w,version,meta,now}=snap
  if(!modern&&w.landsReleaseActive)return reply({error:'Гримуар обновился. Перезагрузи страницу для продолжения.'})
  const activate=modern&&!w.landsReleaseActive
  if(activate)w.landsReleaseActive=true
  const before=w.players.map((p)=>JSON.stringify(p))
  const current=w.players.find(p=>p.me===meta.me)
  if(campaign&&current&&(current.campaignStep??-1)<=campaign.campaignStep)Object.assign(current,campaign)
  const priorGame=w.games.find(g=>[g.a,g.b].includes(meta.me))
  // Check before the action as the final play/pass removes the game from w.games.
  // Legacy duels can still be completed with their original client.
  if(needs047&&priorGame?.magic?.balance047)return reload047()
  if(needs046&&priorGame?.magic?.rework046)return reload046()
  if(needs045&&priorGame?.magic?.balance045)return reload045()
  if(needs042&&(priorGame?.magic?.rowAura042||priorGame?.magic?.godLab043||priorGame?.magic?.ladron044))return reload042()
  if(needsSupply&&(priorGame?.magic?.supply1||act==='join'&&w.games.some(g=>g.id===b.x&&g.magic?.supply1)))return reloadSupply()
  if(needsRaven&&priorGame?.level==='flock')return reloadRaven()
  if(needs026&&priorGame?.magic?.gods026)return reload026()
  if(needs025&&priorGame?.magic?.summon025)return reload025()
  if(needs024&&priorGame?.magic?.gods024)return reload024()
  if(needs023&&priorGame?.magic?.balance023)return reload023()
  if(needs022&&priorGame?.magic?.directed022)return reload022()
  if(needs018&&priorGame?.magic?.balance018)return reload018()
  if(needs017&&priorGame?.magic?.balance017)return reload017()
  if(needsRows&&priorGame?.magic?.rows013)return reloadRows()
  if(needsKnights&&priorGame?.magic?.knights019)return reloadKnights()
  if(needsAura&&priorGame?.magic?.aura617)return reloadAura()
  const prior=priorGame?JSON.parse(JSON.stringify(priorGame)):null
  let out
  try{out=(modern?run:legacyRun)(w,meta.me,['reward','award','face'].includes(act)?'read':act,b,now)}
  catch(e){return reply({error:e instanceof Error&&e.name==='Error'?e.message:'Действие недоступно. Обнови игру.'})}
  if(needs047&&out.battle?.magic?.balance047)return reload047()
  if(needs046&&out.battle?.magic?.rework046)return reload046()
  if(needs045&&out.battle?.magic?.balance045)return reload045()
  if(needs042&&(out.battle?.magic?.rowAura042||out.battle?.magic?.godLab043||out.battle?.magic?.ladron044))return reload042()
  if(needsRaven&&out.battle?.level==='flock')return reloadRaven()
  if(needs026&&out.battle?.magic?.gods026)return reload026()
  if(needs025&&out.battle?.magic?.summon025)return reload025()
  if(needs024&&out.battle?.magic?.gods024)return reload024()
  if(needs023&&out.battle?.magic?.balance023)return reload023()
  if(needs022&&out.battle?.magic?.directed022)return reload022()
  if(needs018&&out.battle?.magic?.balance018)return reload018()
   if(needs017&&out.battle?.magic?.balance017)return reload017()
  if(needsRows&&out.battle?.magic?.rows013)return reloadRows()
  if(needsKnights&&out.battle?.magic?.knights019)return reloadKnights()
  if(needsAura&&out.battle?.magic?.aura617)return reloadAura()
  if(needsSupply&&out.battle?.magic?.supply1)return reloadSupply()
  if(out.battle?.magic?.casts52&&b.knights52!==true)return reply({error:'Вышел Гримуар 5.2. Обнови страницу для продолжения дуэли.'})
  if(out.battle?.magic?.balance53&&b.balance53!==true)return reply({error:'Вышел Гримуар 5.3. Обнови страницу для продолжения дуэли.'})
  if(out.battle?.magic?.diplomacy54&&b.diplomacy54!==true)return reply({error:'Вышел Гримуар 5.4. Обнови страницу для продолжения дуэли.'})
  if(out.battle?.magic?.pantheon55&&b.pantheon55!==true)return reply({error:'Вышел Гримуар 5.5. Обнови страницу для продолжения дуэли.'})
  const {players,...arena}=w
  try{const event=duelEvent(w,meta.me,act,b,prior,modern);if(event)arena.duelTelemetry=event}catch(e){console.warn('grimoire analytics failed',String(e))}
  const changed=players.filter((p,i)=>JSON.stringify(p)!==before[i])
  if(activate||changed.length||!['read','reward','award','face'].includes(act)){
   const saved=await sync('commit',{version,changed,arena})
   if(saved.retry)continue
   if(!saved.ok)throw Error('save')
  }
  return reply({...out,...meta})
 }
 return reply({error:'Состояние изменилось. Нажми «Обновить».'})
 }catch{return reply({error:'Гримуар временно недоступен. Обнови страницу.'})}
})
