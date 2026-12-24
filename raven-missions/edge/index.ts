// @ts-nocheck
// Live Raven test adapter; site files and existing player tables are never written.
import {createClient} from 'npm:@supabase/supabase-js@2.120.1';
import {availableMissions,makeSession,nextThursday,openDue,parse} from './engine.mjs';
import {enqueue,groupScope,processUpdate,closeMission} from './service.mjs';
import fixture from './fixture.json' with {type:'json'};
import {validateInitData} from './mini-auth.mjs';
import {photoPlan} from './weekend.mjs';
import {adminView,adminAction,queueDuePublications} from './weekend-admin.mjs';
const MINI_URL='https://avangard-raven-marshals.palebasin8.chatgpt.site';
const TOKEN=Deno.env.get('RAVEN_BOT_TOKEN'),SECRET=Deno.env.get('RAVEN_WEBHOOK_SECRET');
const URL=Deno.env.get('SUPABASE_URL'),KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const TABLE='raven_mission_test_state',BOT='avangardravenbot';
const EXPECTED_CHAT=Deno.env.get('RAVEN_TEST_CHAT_ID'),EXPECTED_TOPIC=Number(Deno.env.get('RAVEN_TEST_TOPIC_ID'));
const db=createClient(URL!,KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');}
async function tg(method,body={}){const res=await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`,{method:'POST',headers:body instanceof FormData?{}:{'Content-Type':'application/json'},body:body instanceof FormData?body:JSON.stringify(body),signal:AbortSignal.timeout(body instanceof FormData?25000:8000)});let j;try{j=await res.json();}catch{throw Object.assign(Error('Telegram error'),{status:res.status});}if(!res.ok||!j.ok)throw Object.assign(Error('Telegram '+method),{status:j.error_code??res.status,retryAfter:j.parameters?.retry_after});return j.result;}
async function read(){const {data,error}=await db.from(TABLE).select('rev,chat_id,topic_id,bind_hash,bind_expires,tick_token,state').eq('id',1).single();if(error)throw error;return data;}
async function mutate(fn){for(let i=0;i<12;i++){const row=await read();const state=structuredClone(row.state);const changed=fn(state,row);if(changed===false)return null;const patch=changed??{};const {data,error}=await db.from(TABLE).update({state,rev:Number(row.rev)+1,...patch}).eq('id',1).eq('rev',row.rev).select('rev').maybeSingle();if(error)throw error;if(data)return {state,row:{...row,...patch}};await sleep(5+i*5);}throw Error('state conflict');}
const allowed=(msg)=>msg&&['group','supergroup'].includes(msg.chat?.type)&&String(msg.chat.id)===EXPECTED_CHAT&&Number(msg.message_thread_id)===EXPECTED_TOPIC&&!msg.sender_chat&&!msg.from?.is_bot&&Number.isSafeInteger(msg.from?.id);
async function admin(chatId,userId){try{const m=await tg('getChatMember',{chat_id:chatId,user_id:userId});return ['creator','administrator'].includes(m.status);}catch{return false;}}
const ADMIN_NAMES=['brutallis3000','brusinjr'];
const member=(m)=>['creator','administrator','member'].includes(m?.status)||(m?.status==='restricted'&&m.is_member===true);
const username=(u)=>String(u?.username??'').toLowerCase();
async function pinAdmins(users){
 const matches=users.filter(u=>!u?.is_bot&&Number.isSafeInteger(u?.id)&&u.id>0&&ADMIN_NAMES.includes(username(u)));
 if(!matches.length)return;
 await mutate(s=>{const ids=s.ravenAdminIds??={};let changed=false;for(const u of matches){const key=username(u);if(!ids[key]&&!Object.values(ids).includes(u.id)){ids[key]=u.id;changed=true;}}return changed?undefined:false;});
}
async function discoverAdmins(chatId){
 try{const before=await read();if(ADMIN_NAMES.every(n=>Number.isSafeInteger(before.state.ravenAdminIds?.[n])))return;
 const list=await tg('getChatAdministrators',{chat_id:chatId});await pinAdmins(list.map(m=>m.user));}catch{console.error('Raven admin discovery unavailable');}
}
async function approvedAdmin(chatId,userId){
 if(String(chatId)!==EXPECTED_CHAT||!Number.isSafeInteger(userId))return false;
 try{const m=await tg('getChatMember',{chat_id:chatId,user_id:userId});if(!member(m)||m.user?.id!==userId||m.user?.is_bot)return false;
 const row=await read();if(Object.values(row.state.ravenAdminIds??{}).includes(userId))return true;
 if(!ADMIN_NAMES.includes(username(m.user)))return false;
 await pinAdmins([m.user]);const verified=await read();return Object.values(verified.state.ravenAdminIds??{}).includes(userId);
 }catch{return false;}
}

async function send(row,item){
 const location={chat_id:row.chat_id,message_thread_id:row.topic_id};
 const batch=row.state.batches?.[item.batchPublishId??item.batchPhotoId];
 const plan=batch?photoPlan(batch.draft,item.text):{photos:[],inline:false};
 const photos=plan.photos.map(p=>({type:'photo',media:row.state.ravenPhotos?.[p.id]?.fileId,caption:p.caption}));
 if(photos.some(p=>!p.media))throw Object.assign(Error('Missing photo'),{status:400});
 if(item.batchPhotoId){
  if(photos.length===1){const p=photos[0];return tg('sendPhoto',{...location,photo:p.media,caption:p.caption});}
  const sent=await tg('sendMediaGroup',{...location,media:photos});return sent[0];
 }
 if(item.batchPublishId&&plan.inline){const sent=await tg('sendPhoto',{...location,photo:photos[0].media,caption:item.text});return {...sent,photoInline:true};}
 return tg('sendMessage',{...location,text:item.text,link_preview_options:{is_disabled:true},...(item.replyTo?{reply_parameters:{message_id:item.replyTo,allow_sending_without_reply:true}}:{})});
}

async function flush(){
 const lease=crypto.randomUUID();const start=Date.now();
 const acquired=await mutate((s,r)=>{if(!r.chat_id||!s.outbox.length||(s.deliveryUntil??0)>Date.now())return false;s.deliveryLease=lease;s.deliveryUntil=Date.now()+55_000;});if(!acquired)return;
 try{while(Date.now()-start<42_000){
  const row=await read();const s=row.state;if(s.deliveryLease!==lease)break;
  const item=s.outbox.find(e=>e.priority)??s.outbox[0];if(!item)break;
  const delay=Math.max(0,(s.nextSendAt??0)-Date.now());if(delay>10_000)break;if(delay)await sleep(delay);
  try{const sent=await send(row,item);await mutate(v=>{if(v.deliveryLease!==lease)return false;v.outbox=v.outbox.filter(e=>e.id!==item.id);v.nextSendAt=Date.now()+3200;if(item.batchPublishId&&v.batches?.[item.batchPublishId]){v.batches[item.batchPublishId].publishStatus='sent';v.batches[item.batchPublishId].publishedAt=Number.isSafeInteger(sent.date)?sent.date*1000:Date.now();for(const id of v.batches[item.batchPublishId].sessionIds){if(v.sessions[id])v.sessions[id].publicationAt=v.batches[item.batchPublishId].publishedAt;}v.batches[item.batchPublishId].telegramMessageId=sent.message_id;
 const b=v.batches[item.batchPublishId];if(photoPlan(b.draft,item.text).photos.length){if(sent.photoInline)b.photoStatus='sent';else{b.photoStatus='queued';enqueue(v,'Фото к анонсу',{priority:true,batchPhotoId:b.id});}}}if(item.batchPhotoId&&v.batches?.[item.batchPhotoId])v.batches[item.batchPhotoId].photoStatus='sent';});}
  catch(e){if([400,403].includes(e.status)){console.error('Raven notification rejected',e.status,item.id);await mutate(v=>{if(v.deliveryLease!==lease)return false;v.deadLetters=(v.deadLetters??0)+1;v.outbox=v.outbox.filter(e=>e.id!==item.id);v.nextSendAt=Date.now()+3200;if(item.batchPublishId&&v.batches?.[item.batchPublishId])v.batches[item.batchPublishId].publishStatus='failed';if(item.batchPhotoId&&v.batches?.[item.batchPhotoId])v.batches[item.batchPhotoId].photoStatus='failed';});}else{await mutate(v=>{if(v.deliveryLease!==lease)return false;v.nextSendAt=Date.now()+Math.max(3200,Number(e.retryAfter??0)*1000);});break;}}
 }}finally{await mutate(s=>{if(s.deliveryLease!==lease)return false;s.deliveryUntil=0;s.deliveryLease=null;});}
}
function startFlowTest(s,now){
 const id='msn_test_flow';if(s.sessions[id]&&['open','scheduled'].includes(s.sessions[id].status))return false;
 const mission={id,branch:'Цитадель',title:'Проверка Ворона — ТЕСТ',date:'Тестовая сессия',time:'',gm:'Тест',seats:1,prefilled:[],testOnly:true,commandPhrase:'ПРОВЕРКУ ВОРОНА'};
 const session=makeSession(mission,nextThursday(now),now);session.opensAt=Math.floor(now/1000)*1000;s.sessions[id]=session;openDue(s,now,text=>enqueue(s,text,{priority:true}));return true;
}
function background(){const p=flush().catch(()=>console.error('Raven test outbox failed'));if(typeof EdgeRuntime!=='undefined')EdgeRuntime.waitUntil(p);else return p;}
async function source(){const r=await fetch('https://втораяэкспедиция.рф/db.json',{signal:AbortSignal.timeout(8000),headers:{'Cache-Control':'no-cache'}});if(!r.ok||Number(r.headers.get('content-length'))>12_000_000)throw Error('source unavailable');const s=await r.text();if(s.length>12_000_000)throw Error('source too large');const v=JSON.parse(s);if(!Array.isArray(v.missions))throw Error('source invalid');return v;}
const reply=(status=200)=>new Response(null,{status});
const miniHeaders={'Access-Control-Allow-Origin':MINI_URL,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Content-Type':'application/json; charset=utf-8','Vary':'Origin'};
const miniJson=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:miniHeaders});
async function miniPhoto(req){
 if(req.headers.get('origin')!==MINI_URL)return miniJson({error:'Недопустимый источник.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:miniHeaders});
 if(req.method!=='POST')return miniJson({error:'Метод не поддерживается.'},405);
 if(Number(req.headers.get('content-length'))>6500000)return miniJson({error:'Фото слишком большое (до 5 МБ).'},413);
 let f;try{f=await req.formData();}catch{return miniJson({error:'Не удалось прочитать фото.'},400);}
 const user=await validateInitData(f.get('initData'),TOKEN);if(!user)return miniJson({error:'Откройте приложение из Telegram заново.'},401);
 const row=await read();if(String(row.chat_id)!==EXPECTED_CHAT||!await approvedAdmin(row.chat_id,user.id))return miniJson({error:'Доступ только администраторам Ворона.'},403);
 const file=f.get('photo');if(!(file instanceof File)||file.size<32||file.size>5000000)return miniJson({error:'Выберите фото до 5 МБ.'},400);
 const sig=new Uint8Array(await file.slice(0,8).arrayBuffer());const jpeg=sig[0]===255&&sig[1]===216&&sig[2]===255,png=sig[0]===137&&sig[1]===80&&sig[2]===78&&sig[3]===71&&sig[4]===13&&sig[5]===10&&sig[6]===26&&sig[7]===10;
 if(!jpeg&&!png)return miniJson({error:'Загрузите JPEG или PNG.'},400);
 if(Object.keys(row.state.ravenPhotos??{}).length>=2000)return miniJson({error:'Лимит фотографий тестового архива.'},400);
 const body=new FormData();body.set('chat_id',String(user.id));body.set('caption','Фото для анонса сохранено. Пока не опубликовано в группе.');body.set('photo',file,jpeg?'art.jpg':'art.png');
 let sent;try{sent=await tg('sendPhoto',body);}catch{return miniJson({error:'Telegram не принял фото. Попробуйте другое изображение.'},400);}
 const fileId=sent.photo?.at(-1)?.file_id;if(typeof fileId!=='string')return miniJson({error:'Telegram не вернул фотографию.'},502);
 const photoId=crypto.randomUUID(),photoName=String(file.name??'Фото').slice(0,120);
 await mutate(s=>{s.ravenPhotos??={};s.ravenPhotos[photoId]={fileId,createdAt:Date.now(),photoName};});
 return miniJson({photoId,photoName});
}
async function mini(req){
 if(req.headers.get('origin')!==MINI_URL)return miniJson({error:'Недопустимый источник.'},403);
 if(req.method==='OPTIONS')return new Response(null,{status:204,headers:miniHeaders});
 if(req.method!=='POST')return miniJson({error:'Метод не поддерживается.'},405);
 if(Number(req.headers.get('content-length'))>60000)return miniJson({error:'Запрос слишком длинный.'},413);
 let body;try{const raw=await req.text();if(raw.length>60000)return miniJson({error:'Запрос слишком длинный.'},413);body=JSON.parse(raw);}catch{return miniJson({error:'Некорректный запрос.'},400);}
 const user=await validateInitData(body.initData,TOKEN);if(!user)return miniJson({error:'Откройте приложение из Telegram заново.'},401);
 const row=await read();if(String(row.chat_id)!==EXPECTED_CHAT||Number(row.topic_id)!==EXPECTED_TOPIC||!await approvedAdmin(row.chat_id,user.id))return miniJson({error:'Доступ только назначенным администраторам Ворона.'},403);
 if(body.action==='list')return miniJson({user:{name:user.name},...adminView(row.state)});
 let result,domainError;
 try{await mutate((s,r)=>{if(String(r.chat_id)!==EXPECTED_CHAT)return false;try{result=adminAction(s,body.action,body.payload??{},Date.now());}catch(e){domainError=e.message;return false;}domainError=null;});}catch{console.error('Raven mini persistence failed');return miniJson({error:'Не удалось сохранить. Обновите список и повторите.'},503);}
 if(domainError)return miniJson({error:domainError},400);if(!result)return miniJson({error:'Операция не выполнена.'},409);
 background();return miniJson({ok:true,...result});
}
Deno.serve(async req=>{try{
 if(!TOKEN||!SECRET||!URL||!KEY)return reply(503);
 if(new globalThis.URL(req.url).pathname.endsWith('/mini-photo'))return await miniPhoto(req);
 if(new globalThis.URL(req.url).pathname.endsWith('/mini'))return await mini(req);
 if(req.method!=='POST')return reply(405);
 const t=req.headers.get('x-raven-test-tick');
 if(t){if(!/^[a-f0-9]{64}$/.test(t))return reply(403);const row=await read();if(!equal(t,row.tick_token))return reply(403);if(req.headers.get('x-raven-test-flow')==='close'){if(String(row.chat_id)!==EXPECTED_CHAT||Number(row.topic_id)!==EXPECTED_TOPIC)return reply(403);await mutate(s=>{const test=s.sessions.msn_test_flow;return test?.testOnly&&closeMission(s,test,Date.now())?undefined:false;});background();return reply();}if(req.headers.get('x-raven-test-flow')==='start'){if(String(row.chat_id)!==EXPECTED_CHAT||Number(row.topic_id)!==EXPECTED_TOPIC)return reply(403);await mutate(s=>startFlowTest(s,Date.now())?undefined:false);background();return reply();}if(req.headers.get('x-raven-admin-discovery')==='1'){if(String(row.chat_id)!==EXPECTED_CHAT)return reply(403);await discoverAdmins(row.chat_id);return reply();}await mutate((s,r)=>{if(!r.chat_id)return false;const before=s.outbox.length;queueDuePublications(s,Date.now());openDue(s,Date.now(),text=>enqueue(s,text,{priority:true}));if(before===s.outbox.length)return false;});background();return reply();}
 if(!equal(req.headers.get('x-telegram-bot-api-secret-token'),SECRET))return reply(403);
 const update=await req.json(),msg=update.message;
 if(msg?.chat?.type==='private'&&!msg.from?.is_bot&&Number.isSafeInteger(msg.from?.id)&&/^\/(?:start(?:\s+admin)?|admin)(?:@AvangardRavenBot)?$/i.test(String(msg.text??'').trim())){
  const row=await read();if(!row.chat_id||!await approvedAdmin(row.chat_id,msg.from.id)){await tg('sendMessage',{chat_id:msg.chat.id,text:'Ставка Маршалов доступна только назначенным администраторам Ворона.'});return reply();}
  try{await tg('setChatMenuButton',{chat_id:msg.chat.id,menu_button:{type:'web_app',text:'Ставка Маршалов',web_app:{url:MINI_URL}}});}catch{console.error('Raven menu button not set');}
  await tg('sendMessage',{chat_id:msg.chat.id,text:'🐦‍⬛ Ставка Маршалов. Создавайте общий анонс выходных и управляйте записью.',reply_markup:{inline_keyboard:[[{text:'⚔️ Открыть Ставку Маршалов',web_app:{url:MINI_URL}}]]}});return reply();
 }
 if(!allowed(msg)||!Number.isSafeInteger(update.update_id))return reply();
 let row=await read();
 if(!row.chat_id){
  const m=/^\/raven_bind(?:@AvangardRavenBot)?\s+([A-Za-z0-9_-]+)$/i.exec(String(msg.text??'').trim());
  if(!m||Date.parse(row.bind_expires)<Date.now()||!equal(await hash(m[1]),row.bind_hash)||!await admin(msg.chat.id,msg.from.id))return reply();
  const bot=await tg('getMe');if(String(bot.username).toLowerCase()!==BOT||!await admin(msg.chat.id,bot.id))return reply();
  // One outgoing webhook connection: preserve Telegram's delivery sequence, no pending updates dropped.
  await tg('setWebhook',{url:URL+'/functions/v1/avangard-raven',secret_token:SECRET,max_connections:1,allowed_updates:['message']});
  const bound=await mutate((s,r)=>{if(r.chat_id||!equal(r.bind_hash,row.bind_hash))return false;s.createdAt=Math.floor(Date.now()/1000)*1000;s.offset=update.update_id+1;s.lastUpdateAt=Date.now();enqueue(s,'🐦‍⬛ Ворон Авангарда · ТЕСТОВЫЙ РЕЖИМ\nТема «Анонсы» подключена. Мастерам доступны /missions, /schedule, /time и /testopen msn_test_citadel.\nИгроки: ЗАПИШИТЕ НА ЦИТАДЕЛЬ. Основной сайт не изменяется.',{priority:true});return {chat_id:msg.chat.id,topic_id:EXPECTED_TOPIC,bind_hash:null};});
  if(bound)background();return reply();
 }
 if(String(row.chat_id)!==EXPECTED_CHAT||Number(row.topic_id)!==EXPECTED_TOPIC)return reply();
 const raw=String(msg.text??'').trim();if(/^\/admin(?:@AvangardRavenBot)?$/i.test(raw)){if(await approvedAdmin(msg.chat.id,msg.from.id))await tg('sendMessage',{chat_id:row.chat_id,message_thread_id:row.topic_id,text:'⚔️ Ставка Маршалов открывается в личном чате Ворона: https://t.me/AvangardRavenBot?start=admin',link_preview_options:{is_disabled:true}});return reply();}
 const cmd=parse(raw,BOT),testOpen=/^\/testopen(?:@AvangardRavenBot)?\s+(msn_test_[\w-]+)$/i.exec(raw);
 if(!cmd&&!testOpen)return reply();
 const adminOnly=testOpen||['missions','schedule','time','close','cancel','remove'].includes(cmd?.type);
 const gm=adminOnly?await approvedAdmin(msg.chat.id,msg.from.id):false;
 const conf={chatId:String(row.chat_id),topicId:Number(row.topic_id),gmIds:gm?[String(msg.from.id)]:[],botName:BOT};
 let missions=null,sourceError=false;
 if(gm&&['missions','schedule'].includes(cmd?.type)){
  const id=cmd.arg.split(/\s+/)[0];
  if(cmd.type==='schedule'&&id.startsWith('msn_test_'))missions=fixture;
  else try{const actual=await source();missions=cmd.type==='missions'?{...actual,missions:[...actual.missions,...fixture.missions]}:actual;}catch{if(cmd.type==='missions')missions=fixture;else sourceError=true;}
 }
 await mutate((s,r)=>{if(String(r.chat_id)!==EXPECTED_CHAT)return false;
  const now=Date.now();if(s.offset!==null&&now-s.lastUpdateAt>6*86400000)s.offset=null;if(s.offset!==null&&update.update_id<s.offset)return false;
  if(testOpen){
   s.offset=update.update_id+1;s.lastUpdateAt=now;
   if(!gm){enqueue(s,'Эта команда доступна только администраторам.',{replyTo:msg.message_id});return;}
   if(testOpen[1]==='msn_test_flow'){if(!startFlowTest(s,now))enqueue(s,'Проверка уже запущена.',{replyTo:msg.message_id});return;}
   const mission=availableMissions(fixture).find(m=>m.id===testOpen[1]);
   if(!mission){enqueue(s,'Неизвестная тестовая миссия.',{replyTo:msg.message_id});return;}
   const old=s.sessions[mission.id];if(old&&!['closed','cancelled'].includes(old.status)){enqueue(s,'Тестовый набор уже существует. Закройте или отмените его перед новым тестом.',{replyTo:msg.message_id});return;}
   const session=makeSession(mission,nextThursday(now),now);session.opensAt=Math.floor(now/1000)*1000;s.sessions[mission.id]=session;openDue(s,now,text=>enqueue(s,text,{priority:true}));return;
  }
  processUpdate(s,update,conf,{now,db:missions,sourceError});
 });background();return reply();
}catch(error){console.error('Raven mission test failed',error?.name??'Error',error?.status??'');return reply(500);}});
