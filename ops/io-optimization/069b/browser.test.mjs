import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright');
import {patchMenu,patchPveField,patchPveConnect} from './patch-menu-pve.mjs';
const read=(key,path)=>readFileSync(process.env[key]||path,'utf8');
const menu=patchMenu(read('GRIMOIRE_MENU_SOURCE','standalone/menu.js'));
const field=patchPveField(read('GRIMOIRE_FIELD_SOURCE','cards/field-055.js'));
const connect=patchPveConnect(read('GRIMOIRE_PVE_SOURCE','pve/connect-064.js'));
const ui=read('GRIMOIRE_PVE_UI_SOURCE','pve/ui-055.js');
const handler=ui.slice(ui.indexOf('async function sendTurn('),ui.indexOf('function begin()'));
const base='http://qa.invalid';
const setup=`
window.qa={calls:[],rewards:0,fights:0,popups:0,rpcErrors:[]};
window.qaClient={
 rpc(name,body){
  const run=signal=>fetch('/rpc',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,...body}),signal}).then(r=>r.json()).catch(e=>{qa.rpcErrors.push(String(e));return {error:'offline'}});
  return {abortSignal:run,then:(resolve,reject)=>run().then(resolve,reject)};
 },
 auth:{getSession:async()=>({data:{session:{user:{id:"qa-user"}}}})}
};
window.supabase={createClient:()=>qaClient};
window.GrimoireBridge={invoke:async(_client,_session,fn,body,signal)=>{
 const r=await fetch('/bridge',{method:'POST',body:JSON.stringify({fn,...body}),signal});
 if(!r.ok)throw Error('network');
 return {data:await r.json(),error:null};
}};
`;
const html=(scripts,body)=>`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body>${body}<script src="/setup.js"></script>${scripts.map(x=>'<script src="'+x+'"></script>').join('')}</body></html>`;
const count={online:10,pve:2,raven:1,pvp:3};
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
test.after(()=>browser.close());
async function harness({mobile=false,kind='menu'}={}){
 const context=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1400,height:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce',serviceWorkers:'block'});
 const page=await context.newPage();
 const calls=[],errors=[],unexpected=[];
 page.on('pageerror',e=>errors.push(String(e)));
 let step=1;
 const sources={'/setup.js':setup,'/menu.js':menu,'/field.js':field,'/assets/vendor/supabase-2.120.1.js':'/* QA local transport already provided */',
  '/connect.js':connect.slice(0,connect.indexOf('async function loadGame()'))+'\nsb=qaClient;viewer="qa-user";',
  '/turn.js':`let timer,sending=false,stage=0,g={k:0,done:false,pause:false,pass:[false,false]};
  snapshot={me:606,step:1,state:g};
  function syncRewards(){qa.rewards++}function fight(){qa.fights++}function popup(){qa.popups++}function isSpell(){return false}
  ${handler}
  document.querySelector('#turn').onclick=()=>sendTurn('play',1);
  `};
 const menuHtml=html(['/menu.js'],'<canvas></canvas><button id="full">Экран</button><button id="music">Музыка</button><main data-counter="http://qa.invalid" data-publishable="test"></main>');
 const pveHtml=html(['/field.js','/connect.js','/turn.js'],'<main id="app"></main><button id="turn">Ход</button><script></script>');
 await context.route('**/*',async route=>{
  const u=new URL(route.request().url()),path=u.pathname;
  if(u.origin!==base){unexpected.push(u.origin);return route.abort()}
  if(path==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:kind==='menu'?menuHtml:pveHtml});
  if(Object.hasOwn(sources,path))return route.fulfill({contentType:'application/javascript; charset=utf-8',body:sources[path]});
  if(path==='/rpc'){
   const body=route.request().postDataJSON();calls.push(body.activity);
   return route.fulfill({json:{data:count,error:null}})
  }
  if(path==='/bridge'){
   const body=route.request().postDataJSON();calls.push(body.act);
   if(body.act==='play'){step++;return route.abort('failed')} // commit, then lose the reply
   return route.fulfill({json:{me:606,step,state:{k:0,done:false,pause:false,pass:[false,false]}}})
  }
  if(path==='/favicon.ico')return route.fulfill({status:204});
  unexpected.push(path);return route.abort()
 });
 await page.clock.install();
 await page.goto(base);
 return {page,context,calls,errors,unexpected};
}
async function visibleCount(h,locator){
 try{await locator.waitFor({timeout:5000})}
 catch(e){console.error('counter diagnostics', JSON.stringify({calls:h.calls,errors:h.errors,unexpected:h.unexpected,page:await h.page.evaluate(()=>({visibility:document.visibilityState,hidden:document.hidden,body:document.body.innerText,rpcErrors:qa.rpcErrors,abortTimeout:typeof AbortSignal.timeout}))}));throw e}
}
async function waitCount(h,n){for(let i=0;i<50&&h.calls.length<n;i++)await new Promise(r=>setTimeout(r,20));assert.equal(h.calls.length,n)}
for(const mobile of [false,true])test('Chromium '+(mobile?'mobile':'desktop')+': current menu, actual DOM and network cadence',async()=>{
 const h=await harness({mobile});try{
  await visibleCount(h,h.page.locator('[role=status]').filter({hasText:'В Гримуаре · 10'}));
  assert.equal(await h.page.locator('#music').getAttribute('aria-pressed'),'false');
  await waitCount(h,1);
  await h.page.clock.fastForward(20000);assert.equal(h.calls.length,1);
  await h.page.clock.fastForward(10000);await waitCount(h,2);
  await h.page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide')));
  await h.page.clock.fastForward(90000);assert.equal(h.calls.length,2);
  await h.page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow')));
  await waitCount(h,3);
  assert.deepEqual(h.errors,[]);assert.deepEqual(h.unexpected,[]);
 }finally{await h.context.close()}
});
test('Chromium PvE: actual field renders counter, rerender storm is quiet, enter/leave immediate',async()=>{
 const h=await harness({kind:'pve'});try{
  await h.page.evaluate(()=>{const app=document.querySelector('#app');app.innerHTML=GrimoireField.online;GrimoireField.presence(qaClient,app,null)});
  await visibleCount(h,h.page.getByText('В Гримуаре · 10'));
  await h.page.evaluate(()=>{const app=document.querySelector('#app');for(let i=0;i<100;i++){app.innerHTML=GrimoireField.online;GrimoireField.presence(qaClient,app,null)}});
  assert.deepEqual(h.calls,['online']);
  await h.page.evaluate(()=>GrimoireField.presence(qaClient,document.querySelector('#app'),'pve'));
  await waitCount(h,2);
  await h.page.evaluate(()=>GrimoireField.presence(qaClient,document.querySelector('#app'),null));
  await waitCount(h,3);assert.deepEqual(h.calls,['online','pve','leave']);
  await visibleCount(h,h.page.getByText('В Гримуаре · 10'));
  assert.deepEqual(h.errors,[]);assert.deepEqual(h.unexpected,[]);
 }finally{await h.context.close()}
});
test('Chromium PvE: UI double click with lost committed reply only plays once and reads once',async()=>{
 const h=await harness({kind:'pve',mobile:true});try{
  await h.page.evaluate(()=>{const b=document.querySelector('#turn');b.click();b.click()});
  await waitCount(h,2);
  for(let i=0;i<50&&!(await h.page.evaluate(()=>qa.rewards===1));i++)await new Promise(r=>setTimeout(r,20));
  assert.deepEqual(h.calls,['play','read']);
  assert.deepEqual(await h.page.evaluate(()=>[qa.rewards,qa.fights,qa.popups,snapshot.step,sending]),[1,1,0,2,false]);
  assert.deepEqual(h.errors,[]);assert.deepEqual(h.unexpected,[]);
 }finally{await h.context.close()}
});
