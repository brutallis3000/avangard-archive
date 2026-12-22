// Separate from combat and account mutations. The gateway must accept the central Auth JWT;
// this handler independently validates it against the authoritative Auth project.
const authUrl='https://yimuigyocyrkiemphgtc.supabase.co'
const authKey='sb_publishable_ps2OqOITeM32Sy5-ikbJDA_dI5cuNbh'
const url=Deno.env.get('SUPABASE_URL')
const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'private, no-store'}
const reply=(data:unknown,status=200)=>Response.json(data,{headers,status})
const categories=['cards','balance','ui','pvp','pve','bug','other']
const statuses=['new','review','planned','working','testing','released','deferred','rejected']
const uuid=(v:unknown)=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v)
const validText=(v:unknown,min:number,max:number)=>typeof v==='string'&&v.trim().length>=min&&v.trim().length<=max
const positiveId=(v:unknown)=>Number.isSafeInteger(v)&&Number(v)>0
async function readBounded(req:Request){
  const reader=req.body?.getReader()
  if(!reader)throw Error('empty')
  let size=0; const decoder=new TextDecoder();let data=''
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>750000){await reader.cancel();throw Error('size')}data+=decoder.decode(value,{stream:true})}data+=decoder.decode();return JSON.parse(data)}finally{reader.releaseLock()}
}
Deno.serve(async req=>{
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
  const auth=req.headers.get('authorization')
  if(req.method!=='POST'||!auth?.startsWith('Bearer '))return reply({error:'Войди в игровой аккаунт.'},401)
  try {
    let input
    try{input=await readBounded(req)}catch{return reply({error:'Некорректный или слишком большой запрос.'},400)}
    const {cmd,args:a}=input??{}
    if(!a||typeof a!=='object'||Array.isArray(a))return reply({error:'Некорректный запрос.'},400)
    let args:Record<string,unknown>
    if(cmd==='list'){
      if(!['',...categories].includes(a.category??'')||!['',...statuses].includes(a.status??'')||!['recent','popular'].includes(a.sort??'recent')||!Number.isInteger(a.page??0)||a.page<0||a.page>1000||typeof(a.mine??false)!=='boolean'||typeof(a.q??'')!=='string')return reply({error:'Некорректные фильтры.'},400)
      args={page:a.page??0,category:a.category??'',status:a.status??'',sort:a.sort??'recent',mine:a.mine??false,q:(a.q??'').slice(0,120)}
    }else if(cmd==='create'){
      if(!validText(a.title,3,120)||!validText(a.body,5,4000)||!categories.includes(a.category)||!uuid(a.request_id))return reply({error:'Проверь заголовок, описание и категорию.'},400)
      const image=a.jpeg??''
      if(typeof image!=='string'||image.length>700000||(image&&!/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(image)))return reply({error:'Скриншот должен быть JPEG до 500 КБ.'},400)
      args={title:a.title,body:a.body,category:a.category,jpeg:image,request_id:a.request_id}
    }else if(cmd==='detail'&&positiveId(a.id))args={id:a.id}
    else if(cmd==='vote'&&positiveId(a.id)&&typeof a.selected==='boolean')args={id:a.id,selected:a.selected}
    else if(cmd==='moderate'&&positiveId(a.id)&&statuses.includes(a.status)&&validText(a.body??'',0,2000)&&uuid(a.request_id))args={id:a.id,status:a.status,body:a.body??'',request_id:a.request_id}
    else return reply({error:'Некорректное действие.'},400)
    const identity=await fetch(authUrl+'/auth/v1/user',{headers:{authorization:auth,apikey:authKey},signal:AbortSignal.timeout(6000)})
    if(!identity.ok)return reply({error:'Войди в игровой аккаунт заново.'},401)
    const user=await identity.json()
    if(!uuid(user.id)||user.is_anonymous||!user.email_confirmed_at)return reply({error:'Подтверди свой аккаунт.'},401)
    if(!url||!key)return reply({error:'Совет временно недоступен.'},503)
    const result=await fetch(url+'/rest/v1/rpc/grimoire_council',{method:'POST',headers:{apikey:key,authorization:'Bearer '+key,'content-type':'application/json'},body:JSON.stringify({actor:user.id,cmd,args}),signal:AbortSignal.timeout(12000)})
    if(!result.ok){console.error('council RPC status',result.status);return reply({error:'Не удалось сохранить или загрузить данные. Попробуй ещё раз.'},503)}
    const data=await result.json()
    return reply(data,data.error?data.code||400:200)
  }catch{return reply({error:'Совет временно недоступен. Попробуй ещё раз.'},503)}
})

