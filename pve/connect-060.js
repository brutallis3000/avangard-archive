const collection={bag:[],gilt:[],deck:[],title:'Активная колода',hero:'Знамя героя',face:{}}
let sb,viewer,snapshot,combat
const loadingRoot=document.getElementById('app')
async function campaignNetwork(start,ms=25000){
 let timer
 const controller=new AbortController()
 try{
  return await Promise.race([
   new Promise((_,reject)=>{timer=setTimeout(()=>{reject(Error('network'));controller.abort()},ms)}),
   start(controller.signal)
  ])
 }catch{throw Error('network')}
 finally{clearTimeout(timer)}
}
async function retryRead(action,safeRead){
 for(let attempt=0;;attempt++){
  try{return await action()}
  catch(e){
   if(!safeRead||attempt>=2||e.message!=='network')throw e
   await new Promise(resolve=>setTimeout(resolve,3000*2**attempt+Math.random()*1500))
  }
 }
}
async function campaignSession(){
 const {data:{session},error}=await campaignNetwork(()=>sb.auth.getSession(),15000)
 if(error)throw Error('network')
 if(!session||session.user.is_anonymous||viewer&&session.user.id!==viewer)throw Error('session')
 return session
}
function invoke(fn,body){
 // After a lost reply, only read state. Never replay a move or a reward.
 return retryRead(async()=>{
  const session=await campaignSession()
  const {data,error}=await campaignNetwork(signal=>GrimoireBridge.invoke(sb,session,fn,body,signal))
  if([401,403].includes(error?.context?.status))throw Error('session')
  if(error||!data)throw Error('network')
  if(data.refresh)throw Error('refresh')
  if(data.error)throw Error(data.error==='Действие недоступно. Проверь колоду или обнови страницу.'?'rejected':'network')
  return data
 },body.act==='read')
}
function campaignRequest(body){
 return invoke('grimoire-pve',{...body,spell055:true,ladron058:true,balance047:true,rework046:true,balance045:true,ladron044:true,godLab043:true,rowAura042:true,unified041:true,fulko040:true,supply1:true,balance613:true,balance614:true,aura617:true,knights019:true,rows013:true,mutants015:true,gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,pressureVersion:2})
}
function importDecks(profile,current){
 const activeSlot=Number.isInteger(profile.activeSlot)&&profile.activeSlot>=0&&profile.activeSlot<5?profile.activeSlot:0
 const slots=Array.from({length:5},(_,k)=>{
  const slot=profile.slots?.[k]
  const cards=k===activeSlot?current:slot?.cards
  if(!Array.isArray(cards)||!cards.length)return null
  return {name:String(slot?.name||('Колода '+(k+1))),cards:cards.slice()}
 })
 return {slots,activeSlot}
}
async function loadGame(){
 try{
  const session=await retryRead(async()=>{
   sb=await campaignNetwork(()=>waitForRootSupabase(),15000)
   return campaignSession()
  },true)
  viewer=session.user.id
  sb.auth.onAuthStateChange((_,s)=>{if(s?.user?.id!==viewer)location.replace('/grimoire/')})
  const profile=await invoke('grimoire-41',{act:'read',payload:{spell055:true,ladron058:true,balance047:true,rework046:true,balance045:true,ladron044:true,godLab043:true,rowAura042:true,catalogVersion:159,mutants015:true,diamond019:true,gods024:true,balance023:true,directed022:true,balance018:true,balance017:true,balanceVersion:'5.0',knights52:true,balance53:true,diplomacy54:true,pantheon55:true,supply1:true,balance613:true,balance614:true,aura617:true,knights019:true,rows013:true,faces:'yes',log:'pvp',page:0}})
  snapshot=await campaignRequest({act:'read'})
  if(profile.me!==snapshot.me)throw Error('session')
  const face=profile.heroes?.find(h=>h.id===profile.faceId)||profile.heroes?.[0]
  Object.assign(collection,importDecks(profile,snapshot.deck),{bag:snapshot.bag,gilt:snapshot.gilt,diamondOwned:profile.diamondOwned||[],finishes:profile.finishes||{},deck:snapshot.deck,face:face||{},hero:face?.name||'Знамя героя'})
  combat=await import("/pve/combat-059.mjs")
  await Promise.all(['rules','battle','music','effects','native','rewards','ui'].map(name=>
   new Promise((ok,no)=>{const script=document.createElement('script');script.async=false;script.onload=ok;script.onerror=no;script.src='/pve/'+(name==='native'?'native-060':['battle','ui'].includes(name)?name+'-055':name)+'.js?v='+(name==='music'?'5729ba5fff1a':name==='native'?'060-diamond-art':name==='ui'?'tempo037':['battle','ui'].includes(name)?'gods024':'pantheon018');document.body.append(script)})
  ))
 }catch(e){
  loadingRoot.innerHTML='<section class="cover"><h2>'+(e.message==='refresh'?'Обнови страницу Хроник, чтобы играть по новым правилам.':e.message==='session'?'Войди в Гримуар, чтобы начать приключение':'Не удалось открыть Хроники')+'</h2><a href="/grimoire/">К Гримуару</a>　<button onclick="location.reload()">Повторить</button></section>'
 }
}
loadGame()
