// @ts-nocheck
// Live Raven test adapter; site files and existing player tables are never written.
import {createClient} from 'npm:@supabase/supabase-js@2.120.1';
import {availableMissions,makeSession,nextThursday,openDue,parse} from './engine.mjs';
import {enqueue,groupScope,processUpdate} from './service.mjs';
import fixture from './fixture.json' with {type:'json'};
const TOKEN=Deno.env.get('RAVEN_BOT_TOKEN'),SECRET=Deno.env.get('RAVEN_WEBHOOK_SECRET');
const URL=Deno.env.get('SUPABASE_URL'),KEY=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const TABLE='raven_mission_test_state',BOT='avangardravenbot';
const EXPECTED_CHAT=Deno.env.get('RAVEN_TEST_CHAT_ID')??'',EXPECTED_TOPIC=Number(Deno.env.get('RAVEN_TEST_TOPIC_ID')); // Private deployment configuration
const db=createClient(URL!,KEY!,{auth:{persistSession:false,autoRefreshToken:false}});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function equal(a,b){if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let n=0;for(let i=0;i<a.length;i++)n|=a.charCodeAt(i)^b.charCodeAt(i);return n===0;}
async function hash(s){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('');}
async function tg(method,body={}){const res=await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)});let j;try{j=await res.json();}catch{throw Object.assign(Error('Telegram error'),{status:res.status});}if(!res.ok||!j.ok)throw Object.assign(Error('Telegram '+method),{status:j.error_code??res.status,retryAfter:j.parameters?.retry_after});return j.result;}
async function read(){const {data,error}=await db.from(TABLE).select('rev,chat_id,topic_id,bind_hash,bind_expires,tick_token,state').eq('id',1).single();if(error)throw error;return data;}
async function mutate(fn){for(let i=0;i<12;i++){const row=await read();const state=structuredClone(row.state);const changed=fn(state,row);if(changed===false)return null;const patch=changed??{};const {data,error}=await db.from(TABLE).update({state,rev:Number(row.rev)+1,...patch}).eq('id',1).eq('rev',row.rev).select('rev').maybeSingle();if(error)throw error;if(data)return {state,row:{...row,...patch}};await sleep(5+i*5);}throw Error('state conflict');}
const allowed=(msg)=>msg&&['group','supergroup'].includes(msg.chat?.type)&&String(msg.chat.id)===EXPECTED_CHAT&&Number(msg.message_thread_id)===EXPECTED_TOPIC&&!msg.sender_chat&&!msg.from?.is_bot&&Number.isSafeInteger(msg.from?.id);
async function admin(chatId,userId){try{const m=await tg('getChatMember',{chat_id:chatId,user_id:userId});return ['creator','administrator'].includes(m.status);}catch{return false;}}
async function send(row,item){return tg('sendMessage',{chat_id:row.chat_id,message_thread_id:row.topic_id,text:item.text,...(item.replyTo?{reply_parameters:{message_id:item.replyTo,allow_sending_without_reply:true}}:{})});}
async function flush(){
 const lease=crypto.randomUUID();const start=Date.now();
 const acquired=await mutate((s,r)=>{if(!r.chat_id||!s.outbox.length||(s.deliveryUntil??0)>Date.now())return false;s.deliveryLease=lease;s.deliveryUntil=Date.now()+55_000;});if(!acquired)return;
 try{while(Date.now()-start<42_000){
  const row=await read();const s=row.state;if(s.deliveryLease!==lease)break;
  const item=s.outbox.find(e=>e.priority)??s.outbox[0];if(!item)break;
  const delay=Math.max(0,(s.nextSendAt??0)-Date.now());if(delay>10_000)break;if(delay)await sleep(delay);
  try{await send(row,item);await mutate(v=>{if(v.deliveryLease!==lease)return false;v.outbox=v.outbox.filter(e=>e.id!==item.id);v.nextSendAt=Date.now()+3200;});}
  catch(e){if([400,403].includes(e.status)){console.error('Raven notification rejected',e.status,item.id);await mutate(v=>{if(v.deliveryLease!==lease)return false;v.deadLetters=(v.deadLetters??0)+1;v.outbox=v.outbox.filter(e=>e.id!==item.id);v.nextSendAt=Date.now()+3200;});}else{await mutate(v=>{if(v.deliveryLease!==lease)return false;v.nextSendAt=Date.now()+Math.max(3200,Number(e.retryAfter??0)*1000);});break;}}
 }}finally{await mutate(s=>{if(s.deliveryLease!==lease)return false;s.deliveryUntil=0;s.deliveryLease=null;});}
}
function background(){const p=flush().catch(()=>console.error('Raven test outbox failed'));if(typeof EdgeRuntime!=='undefined')EdgeRuntime.waitUntil(p);else return p;}
async function source(){const r=await fetch('https://втораяэкспедиция.рф/db.json',{signal:AbortSignal.timeout(8000),headers:{'Cache-Control':'no-cache'}});if(!r.ok||Number(r.headers.get('content-length'))>12_000_000)throw Error('source unavailable');const s=await r.text();if(s.length>12_000_000)throw Error('source too large');const v=JSON.parse(s);if(!Array.isArray(v.missions))throw Error('source invalid');return v;}
const reply=(status=200)=>new Response(null,{status});
Deno.serve(async req=>{try{
 if(req.method!=='POST')return reply(405);if(!TOKEN||!SECRET||!URL||!KEY)return reply(503);
 const t=req.headers.get('x-raven-test-tick');
 if(t){if(!/^[a-f0-9]{64}$/.test(t))return reply(403);const row=await read();if(!equal(t,row.tick_token))return reply(403);await mutate((s,r)=>{if(!r.chat_id)return false;const before=s.outbox.length;openDue(s,Date.now(),text=>enqueue(s,text,{priority:true}));if(before===s.outbox.length)return false;});background();return reply();}
 if(!equal(req.headers.get('x-telegram-bot-api-secret-token'),SECRET))return reply(403);
 const update=await req.json(),msg=update.message;if(!allowed(msg)||!Number.isSafeInteger(update.update_id))return reply();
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
 const raw=String(msg.text??'').trim(),cmd=parse(raw,BOT),testOpen=/^\/testopen(?:@AvangardRavenBot)?\s+(msn_test_[\w-]+)$/i.exec(raw);
 if(!cmd&&!testOpen)return reply();
 const adminOnly=testOpen||['missions','schedule','time','close','cancel','remove'].includes(cmd?.type);
 const gm=adminOnly?await admin(msg.chat.id,msg.from.id):false;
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
   const mission=availableMissions(fixture).find(m=>m.id===testOpen[1]);
   if(!mission){enqueue(s,'Неизвестная тестовая миссия.',{replyTo:msg.message_id});return;}
   const old=s.sessions[mission.id];if(old&&!['closed','cancelled'].includes(old.status)){enqueue(s,'Тестовый набор уже существует. Закройте или отмените его перед новым тестом.',{replyTo:msg.message_id});return;}
   const session=makeSession(mission,nextThursday(now),now);session.opensAt=Math.floor(now/1000)*1000;s.sessions[mission.id]=session;openDue(s,now,text=>enqueue(s,text,{priority:true}));return;
  }
  processUpdate(s,update,conf,{now,db:missions,sourceError});
 });background();return reply();
}catch(error){console.error('Raven mission test failed',error?.name??'Error',error?.status??'');return reply(500);}});
