// Owner-only Art Workshop. No Gemini key is returned or logged.
const URL=Deno.env.get('SUPABASE_URL')!;
const KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const OWNER_HASH='6e8e66776219b25ff9094603e98aaaf0828fbeea0eeaa88bee6db452f698b855';
const MODEL='gemini-nano-banana-3';
const ids=new Set([1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111,112,113,114,115,116,117,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,133,134,135,136,137,138,139,140,141,142,143,144,145,146,147,148,149,150,151,152,153,154,155,156,157,158,159,160,161,162,163,164,165,166,167,168,169,170,171,172,173,174,175,176,177,178,179,180,181,182,183,184,185,186,187,188,189,190,191,192,193,194,195,196,197,198,199,200,400,401,402,403,412,413,414,404,405,406,407,408,409,410,411]);
const draft='grimoire-art-drafts',live='grimoire-art-published';
const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version','Cache-Control':'no-store'};
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:cors});
const svc={apikey:KEY,authorization:'Bearer '+KEY};
class Fault extends Error{constructor(public status:number,message:string){super(message)}}
const uuid=(s:unknown)=>typeof s==='string'&&/^[a-f0-9-]{36}$/.test(s);
async function rest(path:string,method='GET',body?:unknown){
 const r=await fetch(URL+'/rest/v1/'+path,{method,headers:{...svc,'content-type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body)});
 if(!r.ok)throw new Fault(r.status===409?409:500,r.status===409?'Генерация уже выполняется':'Ошибка базы данных');
 return r.status===204?[]:await r.json();
}
async function bucket(name:string,pub:boolean){
 const r=await fetch(URL+'/storage/v1/bucket/'+name,{headers:svc});
 if(r.ok){const b=await r.json();if(b.public!==pub)throw new Fault(500,'Неверный режим хранилища');return}
 const c=await fetch(URL+'/storage/v1/bucket',{method:'POST',headers:{...svc,'content-type':'application/json'},body:JSON.stringify({id:name,name,public:pub,file_size_limit:10485760,allowed_mime_types:['image/jpeg','image/png','image/webp']})});
 if(!c.ok)throw new Fault(500,'Не удалось подготовить хранилище');
}
async function upload(b:string,path:string,bytes:Uint8Array,mime:string){
 const r=await fetch(URL+'/storage/v1/object/'+b+'/'+path,{method:'POST',headers:{...svc,'content-type':mime,'x-upsert':'false','cache-control':'31536000'},body:bytes});
 if(!r.ok)throw new Fault(500,'Не удалось сохранить арт');
}
async function download(b:string,path:string){
 const r=await fetch(URL+'/storage/v1/object/authenticated/'+b+'/'+path,{headers:svc});
 if(!r.ok)throw new Fault(404,'Арт отсутствует');
 return new Uint8Array(await r.arrayBuffer());
}
function b64(a:Uint8Array){let out='';for(let i=0;i<a.length;i+=16384)out+=String.fromCharCode(...a.subarray(i,i+16384));return btoa(out)}
async function row(id:string){const [x]=await rest('grimoire_art_drafts?id=eq.'+id);if(!x)throw new Fault(404,'Версия не найдена');return x}
const ext=(mime:string)=>mime==='image/png'?'png':mime==='image/webp'?'webp':'jpg';
async function generate(card_id:number,prompt:string,reference:any){
 const gemini=Deno.env.get('GEMINI_API_KEY');
 if(!gemini)throw new Fault(503,'Секрет GEMINI_API_KEY не задан');
 const stale=new Date(Date.now()-10*60e3).toISOString();
 await rest('grimoire_art_drafts?status=eq.generating&created_at=lt.'+encodeURIComponent(stale),'PATCH',{status:'failed'});
 const today=new Date();today.setUTCHours(0,0,0,0);
 const recent=await rest('grimoire_art_drafts?select=id&created_at=gte.'+encodeURIComponent(today.toISOString())+'&limit=20');
 if(recent.length>=20)throw new Fault(429,'Лимит 20 попыток в сутки');
 const [job]=await rest('grimoire_art_drafts','POST',{card_id,prompt});
 try{
  await bucket(draft,false);
  const input:any[]=[{type:'text',text:prompt}];
  if(reference)input.push({type:'image',mime_type:reference.mime,data:reference.data});
  const response=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'x-goog-api-key':gemini,'Api-Revision':'2026-05-20','content-type':'application/json'},body:JSON.stringify({model:MODEL,input,store:false,response_format:{type:'image',mime_type:'image/jpeg',aspect_ratio:'2:3',image_size:'1K'}}),signal:AbortSignal.timeout(105000)});
  if(!response.ok)throw new Fault(response.status===429?429:502,'Gemini вернул HTTP '+response.status);
  const result=await response.json();
  const images=(result.steps||[]).filter((s:any)=>s.type==='model_output').flatMap((s:any)=>s.content||[]).filter((x:any)=>x.type==='image'&&x.data);
  const img=images.at(-1);
  if(!img||!['image/jpeg','image/png','image/webp'].includes(img.mime_type))throw new Fault(502,'Gemini не вернул растровый арт');
  if(img.data.length>13_900_000)throw new Fault(502,'Арт слишком большой');
  const bytes=Uint8Array.from(atob(img.data),c=>c.charCodeAt(0));
  const path=card_id+'/'+job.id+'.'+ext(img.mime_type);
  await upload(draft,path,bytes,img.mime_type);
  const usage=result.usage??null;
  await rest('grimoire_art_drafts?id=eq.'+job.id,'PATCH',{status:'ready',path,mime:img.mime_type,usage});
  return {id:job.id,mime:img.mime_type,data:img.data,usage,model:MODEL};
 }catch(e){try{await rest('grimoire_art_drafts?id=eq.'+job.id,'PATCH',{status:'failed'})}catch{};throw e}
}
Deno.serve(async req=>{
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
 if(req.method!=='POST')return reply({error:'POST required'},405);
 try{
  const auth=req.headers.get('authorization')||'';
  if(!auth.startsWith('Bearer '))return reply({error:'Войди в кабинет'},401);
  const identity=await fetch(URL+'/auth/v1/user',{headers:{authorization:auth,apikey:KEY}});
  if(!identity.ok)return reply({error:'Войди в кабинет'},401);
  const user=await identity.json();
  if(!user.id||user.is_anonymous)return reply({error:'Войди в кабинет'},401);
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(user.id))),x=>x.toString(16).padStart(2,'0')).join('');
  if(hash!==OWNER_HASH)return reply({error:'Доступ только владельцу'},403);
  if(Number(req.headers.get('content-length'))>7_000_000)return reply({error:'Запрос слишком большой'},413);
  const raw=await req.text();if(raw.length>7_000_000)return reply({error:'Запрос слишком большой'},413);
  const b=JSON.parse(raw);
  if(b.action==='status')return reply({ok:true,configured:!!Deno.env.get('GEMINI_API_KEY'),model:MODEL});
  if(!Number.isInteger(b.card_id)||!ids.has(b.card_id))return reply({error:'Выбери карту'},400);
  const cid=b.card_id;
  if(b.action==='history')return reply({versions:await rest('grimoire_art_drafts?card_id=eq.'+cid+'&select=id,card_id,prompt,status,path,mime,created_at,usage&order=created_at.desc&limit=100'),current:(await rest('grimoire_art_live?card_id=eq.'+cid))[0]??null});
  if(b.action==='generate'){
   if(typeof b.prompt!=='string'||b.prompt.trim().length<10||b.prompt.length>6000)return reply({error:'Промт: 10–6000 символов'},400);
   const r=b.reference;
   if(r&&(!['image/jpeg','image/png','image/webp'].includes(r.mime)||typeof r.data!=='string'||r.data.length>5_500_000||!/^[A-Za-z0-9+/]+={0,2}$/.test(r.data)))return reply({error:'Референс должен быть PNG/JPG/WebP до 4 МБ'},400);
   return reply(await generate(cid,b.prompt.trim(),r));
  }
  if(b.action==='restore_original'){await rest('grimoire_art_live?card_id=eq.'+cid,'DELETE');return reply({ok:true})}
  if(!uuid(b.id))return reply({error:'Выбери версию'},400);
  const x=await row(b.id);if(x.card_id!==cid||!['ready','approved'].includes(x.status)||!x.path||!x.mime)return reply({error:'Версия недоступна'},404);
  if(b.action==='preview')return reply({id:x.id,mime:x.mime,data:b64(await download(draft,x.path))});
  if(b.action==='approve'){
   await bucket(live,true);
   const existing=await fetch(URL+'/storage/v1/object/public/'+live+'/'+x.path,{method:'HEAD'});
   if(!existing.ok)await upload(live,x.path,await download(draft,x.path),x.mime);
   await rest('grimoire_art_drafts?id=eq.'+x.id,'PATCH',{status:'approved'});
   const r=await fetch(URL+'/rest/v1/grimoire_art_live?on_conflict=card_id',{method:'POST',headers:{...svc,'content-type':'application/json',Prefer:'resolution=merge-duplicates,return=representation'},body:JSON.stringify({card_id:cid,path:x.path,version_id:x.id,published_at:new Date().toISOString()})});
   if(!r.ok)throw new Fault(500,'Не удалось утвердить арт');
   return reply({ok:true,path:x.path});
  }
  return reply({error:'Неизвестное действие'},400);
 }catch(e){return reply({error:e instanceof Fault?e.message:'Ошибка мастерской'},e instanceof Fault?e.status:500)}
});
