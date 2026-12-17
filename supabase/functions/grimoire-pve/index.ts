import {step,visible,needsRefresh} from './engine.mjs'
const url=Deno.env.get('SUPABASE_URL')!
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, x-client-info, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version','Cache-Control':'no-store'}
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers})
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response('ok',{headers})
 const auth=req.headers.get('authorization')
 if(req.method!=='POST'||!auth?.startsWith('Bearer '))return reply({error:'Войди в Гримуар.'},401)
 try{
  const user=await fetch(url+'/auth/v1/user',{headers:{authorization:auth,apikey:key}})
  if(!user.ok)return reply({error:'Войди заново.'},401)
  const {id:actor,is_anonymous}=await user.json()
  if(!actor||is_anonymous)return reply({error:'Войди в Гримуар.'},401)
  const raw=await req.text()
  if(raw.length>1024)return reply({error:'Запрос слишком большой.'},400)
  const b=JSON.parse(raw)
  async function rpc(args={}){
   const response=await fetch(url+'/rest/v1/rpc/hunter_step',{method:'POST',
    headers:{authorization:'Bearer '+key,apikey:key,'content-type':'application/json'},
    body:JSON.stringify({actor,...args})})
   if(!response.ok)throw Error('save')
   return response.json()
  }
  const refresh=()=>reply({error:'Обнови страницу Хроник, чтобы играть по новым правилам.',refresh:true})
  const snap=await rpc()
  if(needsRefresh(snap,b))return refresh()
  if(b.act==='read')return reply(visible(snap))
  if(b.step!==snap.step)return reply({...visible(snap),stale:true})
  let battle
  try{battle=step(snap,b)}catch{return reply({error:'Действие недоступно. Проверь колоду или обнови страницу.'})}
  const out=await rpc({expected:snap.step,battle})
  const latest=out.stale?await rpc():out
  if(needsRefresh(latest,b))return refresh()
  return reply(out.stale?{...visible(latest),stale:true}:visible(latest))
 }catch{return reply({error:'Не удалось обновить бой. Проверь подключение и повтори попытку.'})}
})
