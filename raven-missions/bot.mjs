import {readFile, mkdir} from 'node:fs/promises';
import {dirname,resolve} from 'node:path';
import {createServer} from 'node:http';
import {openStore} from './store.mjs';
import {enqueue,groupScope,processUpdate} from './service.mjs';
import {openDue,parse,publicRoster} from './engine.mjs';

const env=process.env;
const token=env.RAVEN_TEST_BOT_TOKEN;
const expected=String(env.RAVEN_TEST_BOT_USERNAME??'').replace(/^@/,'').toLowerCase();
const chatId=String(env.RAVEN_TEST_CHAT_ID??'');
const gmIds=String(env.RAVEN_GM_IDS??'').split(',').map(s=>s.trim()).filter(Boolean);
const topicId=env.RAVEN_TEST_TOPIC_ID?Number(env.RAVEN_TEST_TOPIC_ID):null;
const publicNames=env.RAVEN_PUBLIC_ROSTER==='1';
const config={chatId,gmIds,topicId,botName:expected};
// Deliberately test-only: do not touch the production Raven webhook or its token.
if(!token||!expected||expected==='avangardravenbot'||!/^-[1-9]\d+$/.test(chatId)||!gmIds.length||gmIds.some(id=>!/^\d+$/.test(id))||(topicId!==null&&(!Number.isSafeInteger(topicId)||topicId<=0)))throw Error('Required isolated test config: RAVEN_TEST_BOT_TOKEN, RAVEN_TEST_BOT_USERNAME, RAVEN_TEST_CHAT_ID, RAVEN_GM_IDS.');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
class TelegramError extends Error{constructor(method,status,retryAfter){super(`Telegram ${method}: ${status}`);this.status=status;this.retryAfter=retryAfter;}}
async function telegram(method,body={},timeout=35000){
  let response;try{response=await fetch(`https://api.telegram.org/bot${token}/${method}`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(timeout)});}catch{throw new TelegramError(method,0,0);}
  let data;try{data=await response.json();}catch{throw new TelegramError(method,response.status,0);}
  if(!response.ok||!data.ok)throw new TelegramError(method,data.error_code??response.status,Number(data.parameters?.retry_after)||0);
  return data.result;
}
const bot=await telegram('getMe');
if(String(bot.username).toLowerCase()!==expected||String(bot.username).toLowerCase()==='avangardravenbot')throw Error('Wrong bot; test refuses production Raven.');
const webhook=await telegram('getWebhookInfo');if(webhook.url)throw Error('The test bot has a webhook. No webhook changes were made.');
const chat=await telegram('getChat',{chat_id:chatId});if(!['group','supergroup'].includes(chat.type))throw Error('Test chat must be a group.');
if(chat.is_forum&&topicId===null)throw Error('Test forum requires RAVEN_TEST_TOPIC_ID.');
const member=await telegram('getChatMember',{chat_id:chatId,user_id:bot.id});
if(!['administrator','member'].includes(member.status))throw Error('Test bot must be in the test group.');
if(!bot.can_read_all_group_messages&&member.status!=='administrator')throw Error('Disable Group Privacy for the test bot or make it a group admin.');
const filename=resolve(env.RAVEN_TEST_DB??'./data/raven-test.sqlite');await mkdir(dirname(filename),{recursive:true});
const store=openStore(filename,{publicNames});
// Do not reuse a state file across different test groups/bots.
store.mutate(s=>{const key=`${bot.id}:${chatId}:${topicId??''}`;if(s.scope&&s.scope!==key)throw Error('State belongs to a different bot/chat.');s.scope=key;s.publicNames=publicNames;});
let stopping=false;
process.on('SIGINT',()=>{stopping=true;});process.on('SIGTERM',()=>{stopping=true;});
async function missionSource(){
  if(env.RAVEN_MISSIONS_FILE)return JSON.parse(await readFile(env.RAVEN_MISSIONS_FILE,'utf8'));
  const url=env.RAVEN_MISSIONS_URL??'https://втораяэкспедиция.рф/db.json';
  if(!url.startsWith('https://'))throw Error('Mission source must use HTTPS.');
  const res=await fetch(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(10000)});
  if(!res.ok||Number(res.headers.get('content-length'))>12_000_000)throw Error('Mission source unavailable.');
  const body=await res.text();if(body.length>12_000_000)throw Error('Mission source too large.');return JSON.parse(body);
}
const poll=async()=>{
  while(!stopping){try{
    const s=store.get();
    // Telegram may choose a new random update ID after one week of inactivity.
    if(s.offset!==null&&Date.now()-s.lastUpdateAt>6*86400000)store.mutate(s=>{s.offset=null;});
    const offset=store.get().offset;
    const updates=await telegram('getUpdates',{...(offset===null?{}:{offset}),timeout:20,limit:100,allowed_updates:['message']},30000);
    for(const update of updates.sort((a,b)=>a.update_id-b.update_id)){
      if(stopping)break;
      const msg=update.message,cmd=groupScope(msg,config)?parse(msg.text,expected):null;
      let db=null,sourceError=false;
      if(cmd&&['missions','schedule'].includes(cmd.type)&&gmIds.includes(String(msg.from?.id))){try{db=await missionSource();}catch{sourceError=true;}}
      store.mutate(s=>processUpdate(s,update,config,{db,sourceError}));
    }
  }catch(e){if(e.status===409){console.error('Another poller or webhook uses this bot; exiting without changing it.');stopping=true;break;}console.error('Poll failed:',e.status??e.name);await sleep(3000);}}
};
const scheduler=setInterval(()=>{
  if(stopping)return;
  const now=Date.now();if(Object.values(store.get().sessions).some(s=>s.status==='scheduled'&&s.opensAt<=now))store.mutate(s=>openDue(s,now,text=>enqueue(s,text,{priority:true})));
},250);
const outbox=async()=>{
  while(!stopping){const state=store.get();const item=state.outbox.find(e=>e.priority)??state.outbox[0];if(!item){await sleep(200);continue;}
    try{
      await telegram('sendMessage',{chat_id:chatId,text:item.text,...(topicId?{message_thread_id:topicId}:{}),...(item.replyTo?{reply_parameters:{message_id:item.replyTo,allow_sending_without_reply:true}}:{})});
      store.mutate(s=>{s.outbox=s.outbox.filter(e=>e.id!==item.id);});
      await sleep(3200); // Telegram group limit 20/minute.
    }catch(error){
      if([400,403].includes(error.status)){console.error('Delivery rejected:',error.status,'outbox',item.id);store.mutate(s=>{s.outbox=s.outbox.filter(e=>e.id!==item.id);});}
      else await sleep(Math.max(3200,(error.retryAfter||0)*1000));
    }
  }
};
const port=Number(env.RAVEN_API_PORT??8765);
const server=createServer((req,res)=>{
  if(req.method!=='GET'||req.url!=='/v1/rosters'){res.writeHead(404).end();return;}
  // Public data only, no Telegram IDs or credentials. Names only by explicit opt-in.
  res.writeHead(200,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}).end(JSON.stringify({missions:publicRoster(store.get())}));
});
server.listen(port,'127.0.0.1');
console.log('Test Raven is ready, isolated chat only.');
try{await Promise.all([poll(),outbox()]);}finally{clearInterval(scheduler);server.close();store.close();}
