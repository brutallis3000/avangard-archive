import {run} from './game.mjs'
import {run as legacyRun} from './game-legacy.mjs'
const url=Deno.env.get('SUPABASE_URL')
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const authUrl="https://yimuigyocyrkiemphgtc.supabase.co"
const authKey="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlpbXVpZ3lvY3lya2llbXBoZ3RjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5Nzc5OTIsImV4cCI6MjExMTU1Mzk5Mn0.8AOE2IeNXhX8wlRa3LquY2W6xDebBMFCQE0JK3sPdd8"
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'private, no-store'}
const reply=(data,status=200)=>Response.json(data,{headers,status})
// Retry only a positively rejected database transaction, never an ambiguous network failure.
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const retryDelay=attempt=>Math.min(1600,120*2**attempt)+Math.random()*350

// Private analytics: one record per committed PvP action, never exposed in a response.
function duelEvent(w,me,act,b,before,modern){
 if(act==='ready'||act==='accept')act='join'
 if(!['join','play','pass','swap','leave'].includes(act))return null
 const after=w.games.find(g=>[g.a,g.b].includes(me))
 const g=after||before
 if(!g||g.level||!(g.b>0))return null
 const state=g=>g?{step:g.step,boards:g.boards,pass:g.pass,rounds:g.rounds,wa:g.wa,wb:g.wb,turn:g.turn===g.a?0:1}:null
 const result=!after?w.players.find(p=>p.me===me)?.log?.find(e=>e.id===g.id):null
 return {gameId:g.id,balanceVersion:g.magic?.spellTrial===2?'0.1.55':g.magic?.balance047?'0.1.47':g.magic?.rework046?'0.1.46':g.magic?.balance045?'0.1.45':g.magic?.ladron044?'0.1.44':g.magic?.balance018?'0.1.18':g.magic?.balance017?'0.1.17':g.magic?.knights019?'0.1.9':g.magic?.reserve616?'6.1.6':g.magic?.balance614?'6.1.4':g.magic?.balance613?'6.1.3':g.magic?.supply1?'6.1':g.magic?.pantheon55?'5.5':g.magic?.diplomacy54?'5.4':g.magic?.balance53?'5.3':g.magic?.casts52?'5.2':modern?'5.0':'4.2',tactical:!!g.tactical,action:act,side:me===g.a?0:1,
  card:act==='play'?b.x:null,before:state(before),after:state(after),
  result:result?{winner:result.result===g.a?0:result.result===g.b?1:null,rounds:result.rounds,wa:result.wa,wb:result.wb,conceded:result.conceded}:null}
}

// Historical records are immutable. Only the list can change on match completion.
function freezeRecord(value){
 if(value&&typeof value==='object'&&!Object.isFrozen(value)){
  for(const item of Object.values(value))freezeRecord(item)
  Object.freeze(value)
 }
 return value
}
function profileBaseline(p){
 if(!Array.isArray(p.log))return {json:JSON.stringify(p)}
 const {log,...fields}=p
 return {json:JSON.stringify(fields),history:log.map(freezeRecord)}
}
function profileChanged(p,base){
 if(!base.history)return JSON.stringify(p)!==base.json
 const {log,...fields}=p
 return !Array.isArray(log)||log.length!==base.history.length||base.history.some((entry,i)=>entry!==log[i])||JSON.stringify(fields)!==base.json
}
const recentProgress=new Map()
function readHints(){
 const now=Date.now(), held=new Map()
 for(const [id,item] of recentProgress){
  if(now-item.time>90000)recentProgress.delete(id)
  else held.set(id,item)
 }
 return held
}
function unpackRows(rows,held){
 return rows.map(([progress,fields,stamp,hit])=>{
  const id=String(fields.me)
  if(hit){
   const saved=held.get(id)
   if(!saved||saved.stamp!==stamp)throw Error('snapshot mismatch')
   progress=JSON.parse(saved.raw)
   if(saved.history)progress.log=saved.history.slice()
  }else if(stamp&&progress){
   const raw=JSON.stringify(progress)
   if(raw.length<600000){
    recentProgress.delete(id)
    const history=Array.isArray(progress.log)?progress.log.map(freezeRecord):null
    const compact=history?JSON.stringify({...progress,log:[]}):raw
    recentProgress.set(id,{stamp,raw:compact,history,time:Date.now()})
    while(recentProgress.size>16)recentProgress.delete(recentProgress.keys().next().value)
   }
  }
  return {...(progress??{coins:0,dust:0,receipts:[],log:[],loginPacks:1}),...fields}
 })
}
function isolatedMove(act,prior,arena,shared,changed,version,players,before,baseline){
 if(!prior||!['play','pass','swap','lockHand'].includes(act)||!arena._tickets?.[prior.id])return null
 const {games,duelTelemetry,...rest}=arena
 const game=games.find(g=>g.id===prior.id)
 if(!game||game.a!==prior.a||game.b!==prior.b||shared!==JSON.stringify([rest,games.filter(g=>g.id!==prior.id)]))return null
 const bumps=[]
 for(const p of changed){
  const old=JSON.parse(before[players.indexOf(p)])
  if(![game.a,game.b].includes(p.me)||p.rev!==old.rev+1||profileChanged({...p,rev:old.rev},baseline[players.indexOf(p)]))return null
  bumps.push(p.me)
 }
 return {version,bumps,stamp:arena._tickets[prior.id],game,event:duelTelemetry}
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 const auth=req.headers.get('authorization')
 if(req.method!=='POST'||!auth?.startsWith('Bearer '))return reply({error:'Войди в кабинет'},401)
 try{
 const identity=await fetch(authUrl+'/auth/v1/user',{headers:{authorization:auth,apikey:authKey},signal:AbortSignal.timeout(6000)})
 if(!identity.ok)return reply({error:'Войди в кабинет заново'},401)
 const {id:actor,is_anonymous,email_confirmed_at,email}=await identity.json()
 if(!actor||is_anonymous||!email_confirmed_at)return reply({error:'Войди в кабинет'},401)
 const body=await req.text()
 if(body.length>4096)return reply({error:'Запрос слишком большой'})
 const {act,payload:b}=JSON.parse(body)
 if(typeof act!=='string'||!b||typeof b!=='object'||Array.isArray(b))return reply({error:'Проверь действие'})
 if(['award','reward'].includes(act)&&!['mddudin@mail.ru','mddudin@yandex.ru','alexanderpin4eg@mail.ru'].includes(String(email||'').toLowerCase()))return reply({error:'Только мастер может выдавать награды'},403)
 if(b.mutants015!==true)return reply({error:"Гримуар 0.1.15 обновился. Перезагрузи страницу для продолжения."})
 const modern=b.catalogVersion===159
 if(!modern||b.catalogVersion===160||b.catalogVersion===157||(modern&&!['4.6.2','5.0'].includes(b.balanceVersion)))return reply({error:'Вышел Гримуар 5.0. Перезагрузи страницу для продолжения.'})
  if(b.balanceVersion!=='5.0'&&act!=='read')return reply({error:'Вышел Гримуар 5.0. Обнови страницу.'})
 if(b.spell055!==true||b.ladron058!==true)return reply({error:"Гримуар обновился. Перезагрузи страницу для продолжения."})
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
 async function sync(cmd,args,legacyRead=false,isolated=false){
  const started=performance.now()
  try{
  const held=cmd==='read'&&!legacyRead?readHints():new Map()
  if(held.size)args={...args,known048:Object.fromEntries([...held].map(([id,x])=>[id,x.stamp]))}
  const res=await fetch(url+'/rest/v1/rpc/'+(isolated?'av50_move':cmd==='read'&&!legacyRead?'av41_read048':'av41_sync'),{method:'POST',headers:{'content-type':'application/json',apikey:key,authorization:'Bearer '+key},body:JSON.stringify({actor,cmd,args})})
  const data=await res.json()
  if(!res.ok){
   if(res.status===404&&data.code==='PGRST202'){console.error('g51_rpc_unavailable',cmd);throw Error('schema unavailable')}
   if(data.code==='P0001')return {error:data.message}
   console.error('grimoire sync',res.status,data.code)
   throw Error('sync')
  }
  if(cmd==='read'&&Array.isArray(data?.rows)){
   const players=unpackRows(data.rows,held)
   return {meta:data.meta,version:data.version,now:data.now,world:{...data.arena,players}}
  }
  return data
  }catch(e){console.error('g50_rpc_error',isolated?'match':cmd);throw e}
  finally{const ms=Math.round(performance.now()-started);if(ms>1500)console.warn('g50_slow',isolated?'match':cmd,ms)}
 }
 // Refresh only the authenticated player's own campaign record.
 let campaign=null
 if(act==='dress'||act==='read'&&b.faces==='yes'){
  try{
  const resp=await fetch(url+'/rest/v1/rpc/hunter_step',{signal:act==='read'?AbortSignal.timeout(2500):undefined,method:'POST',headers:{'content-type':'application/json',apikey:key,authorization:'Bearer '+key},body:JSON.stringify({actor})})
  if(resp.ok){const own=await resp.json();campaign={chronicle:own.state?.honors||{},completedActs:own.wins||[],campaignStep:own.step}}
  }catch(e){if(act!=='read')throw e;console.warn('campaign metadata deferred')}
 }
 let cmd=['reward','award','face'].includes(act)?act:'read'
 for(let attempt=0;attempt<8;attempt++){
  const snap=await sync(cmd,{rev:b.rev,faces:b.faces,hero:b.hero,event:b.event,category:b.category})
  if(snap.retry){console.warn('g51 retry read',attempt);if(attempt<7)await pause(retryDelay(attempt));continue}
  if(snap.error)return reply({error:snap.error})
  cmd='read'
  const {world:w,version,meta,now}=snap
  if(!modern&&w.landsReleaseActive)return reply({error:'Гримуар обновился. Перезагрузи страницу для продолжения.'})
  const activate=modern&&!w.landsReleaseActive
  if(activate)w.landsReleaseActive=true
  const baseline=w.players.map(profileBaseline)
  const before=baseline.map(x=>x.json)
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
  const {players:_p,games:_g,duelTelemetry:_e,...rest}=w
  const shared=priorGame?JSON.stringify([rest,_g.filter(g=>g.id!==priorGame.id)]):null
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
  const changed=players.filter((p,i)=>profileChanged(p,baseline[i]))
  if(activate||changed.length||!['read','reward','award','face'].includes(act)){
   const delta=!activate&&isolatedMove(act,prior,arena,shared,changed,version,players,before,baseline)
   const saved=delta?await sync(act,delta,false,true):await sync('commit',{version,changed,arena,expectedPlayers:Object.fromEntries(changed.map(p=>[p.me,JSON.parse(before[players.indexOf(p)]).rev]))})
   if(saved.retry){console.warn('g51 retry save',delta?'isolated':'global',attempt);if(attempt<7)await pause(retryDelay(attempt));continue}
   if(!saved.ok)throw Error('save')
  }
  return reply({...out,...meta})
 }
 console.warn('g51 retries exhausted',act);return reply({error:'Гримуар временно недоступен. Обнови страницу.'})
 }catch{return reply({error:'Гримуар временно недоступен. Обнови страницу.'})}
})
