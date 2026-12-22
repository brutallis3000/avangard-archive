import {readFileSync,writeFileSync} from 'node:fs';
import {patchMenu,patchPveField,patchPveConnect} from './patch-menu-pve.mjs';
const [out]=process.argv.slice(2);
if(!out)throw Error('Provide new output HTML path');
const read=k=>{if(!process.env[k])throw Error('Missing '+k);return readFileSync(process.env[k],'utf8')};
const menu=patchMenu(read('GRIMOIRE_MENU_SOURCE')),field=patchPveField(read('GRIMOIRE_FIELD_SOURCE')),connect=patchPveConnect(read('GRIMOIRE_PVE_SOURCE')),ui=read('GRIMOIRE_PVE_UI_SOURCE');
const handler=ui.slice(ui.indexOf('async function sendTurn('),ui.indexOf('function begin()'));
if(!handler.includes('campaignRequest({act:'))throw Error('Unexpected UI');
const script=s=>'<script>'+s.replaceAll('</script','<\\/script')+'</script>';
const setup=`
window.qa={menu:[],field:[],bridge:[],errors:[],rewards:0,fights:0,popups:0,tests:0,failures:0};
window.addEventListener('error',e=>qa.errors.push(e.message));
window.addEventListener('unhandledrejection',e=>qa.errors.push(String(e.reason)));
const stamp={now:0},slots=new Map();let sequence=0;
const realTimeout=window.setTimeout.bind(window);
Date.now=()=>stamp.now;
window.setTimeout=(fn,ms,...a)=>{const id=++sequence;slots.set(id,{fn:()=>fn(...a),at:stamp.now+ms});return id};
window.clearTimeout=id=>slots.delete(id);
const flush=()=>new Promise(r=>realTimeout(r,0));
const advance=async ms=>{stamp.now+=ms;for(const [id,t] of [...slots])if(t.at<=stamp.now){slots.delete(id);t.fn()}await flush()};
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const count={online:10,pve:2,raven:1,pvp:3};
function fakeClient(group){return {rpc(name,body){
 qa[group].push(body.activity);
 const promise=Promise.resolve({data:count,error:null});
 return {abortSignal:()=>promise,then:(resolve,reject)=>promise.then(resolve,reject)}
},auth:{getSession:async()=>({data:{session:{user:{id:"qa-user"}}}})}}}
window.qaClient=fakeClient('field');
window.supabase={createClient:()=>fakeClient('menu')};
let mockStep=1;
window.GrimoireBridge={invoke:async(_client,_session,fn,body)=>{
 qa.bridge.push(body.act);
 if(body.act==='play'){mockStep++;throw Error('lost response after commit')}
 return {data:{me:606,step:mockStep,state:{k:0,done:false,pause:false,pass:[false,false]}},error:null}
}};
const origAppend=document.head.append.bind(document.head);
document.head.append=(...nodes)=>{
 for(const n of nodes){if(n.tagName==='SCRIPT'&&n.getAttribute('src')==='/assets/vendor/supabase-2.120.1.js')queueMicrotask(()=>n.onload());else origAppend(n)}
};
try{localStorage.removeItem('mardita.music')}catch{}
async function check(name,run){const li=document.createElement('li');li.textContent=name;document.querySelector('#results').append(li);qa.tests++;try{await run();li.textContent='PASS — '+name;li.style.color='#14793d'}catch(e){qa.failures++;li.textContent='FAIL — '+name+': '+e.message;li.style.color='#b00020'}}
`;
const test=`
let timer,sending=false,stage=0,g={k:0,done:false,pause:false,pass:[false,false]};
snapshot={me:606,step:1,state:g};
function syncRewards(){qa.rewards++}function fight(){qa.fights++}function popup(){qa.popups++}function isSpell(){return false}
${handler}
document.querySelector('#turn').onclick=()=>sendTurn('play',1);
(async()=>{
 await flush();
 await check('Actual menu script renders counter and initializes audio control',async()=>{
  assert(document.querySelector('main[data-counter] [role=status]').textContent.includes('В Гримуаре · 10'),'missing online bar');
  assert(document.querySelector('#music').getAttribute('aria-pressed')==='false','audio initial state');
  assert(equal(qa.menu,['online']),'unexpected initial calls '+qa.menu)
 });
 await check('Menu heartbeat 30 seconds; pagehide pauses; pageshow refreshes',async()=>{
  await advance(20000);assert(qa.menu.length===1,'premature request');
  await advance(10000);assert(qa.menu.length===2,'heartbeat missing');
  window.dispatchEvent(new PageTransitionEvent('pagehide'));await advance(90000);assert(qa.menu.length===2,'background traffic');
  window.dispatchEvent(new PageTransitionEvent('pageshow'));await flush();assert(qa.menu.length===3,'resume not updated')
 });
 await check('Actual PvE field renders; 100 rerenders send no extra RPC',async()=>{
  const app=document.querySelector('#app');app.innerHTML=GrimoireField.online;GrimoireField.presence(qaClient,app,null);await flush();
  assert(app.textContent.includes('В Гримуаре · 10'),'counter missing');
  for(let i=0;i<100;i++){app.innerHTML=GrimoireField.online;GrimoireField.presence(qaClient,app,null)}
  assert(equal(qa.field,['online']),'rerender traffic '+qa.field)
 });
 await check('PvE enter and leave immediately send correct activity',async()=>{
  const app=document.querySelector('#app');GrimoireField.presence(qaClient,app,'pve');await flush();GrimoireField.presence(qaClient,app,null);await flush();
  assert(equal(qa.field,['online','pve','leave']),'unexpected '+qa.field)
 });
 await check('Actual turn handler: double click and lost committed reply reconcile once',async()=>{
  const b=document.querySelector('#turn');b.click();b.click();
  for(let i=0;i<5;i++)await flush();
  assert(equal(qa.bridge,['play','read']),'requests '+qa.bridge);
  assert(equal([qa.rewards,qa.fights,qa.popups,snapshot.step,sending],[1,1,0,2,false]),'wrong recovery state')
 });
 await check('No unhandled JavaScript errors',async()=>{assert(qa.errors.length===0,qa.errors.join('; '))});
 document.querySelector('#summary').textContent=qa.failures?'FAIL: '+qa.failures+' / '+qa.tests:'PASS: '+qa.tests+' / '+qa.tests;
 document.title=document.querySelector('#summary').textContent+' — offline 069b QA';
 window.dispatchEvent(new PageTransitionEvent('pagehide'));
})()
`;
const html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'; media-src \'none\'; img-src data:; object-src \'none\'; base-uri \'none\'"><title>Offline 069b QA</title><style>body{font:16px system-ui;margin:32px;max-width:850px}canvas{display:none}button{padding:10px}li{margin:12px 0}main{padding:10px;border:1px solid #ccc}</style></head><body><h1>Offline 069b QA</h1><p>All game APIs mocked; no production traffic.</p><h2 id="summary">Running…</h2><ol id="results"></ol><canvas></canvas><button id="full">Fullscreen</button><button id="music">Music</button><main data-counter="http://qa.invalid" data-publishable="test"></main><main id="app"></main><button id="turn">Turn</button>'+script(setup)+script(menu)+script(field)+script(connect.slice(0,connect.indexOf('async function loadGame()'))+'\nsb=qaClient;viewer="qa-user";')+script(test)+'</body></html>';
writeFileSync(out,html,{flag:'wx'});
