import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import http from 'node:http';
import {readFileSync} from 'node:fs';
import {patchMenu,patchPveField,patchPveConnect} from './patch-menu-pve.mjs';
const source=(key,path)=>readFileSync(process.env[key]||path,'utf8');
const menu=patchMenu(source('GRIMOIRE_MENU_SOURCE','standalone/menu.js'));
const field=patchPveField(source('GRIMOIRE_FIELD_SOURCE','cards/field-055.js'));
const connect=patchPveConnect(source('GRIMOIRE_PVE_SOURCE','pve/connect-064.js'));
const ui=source('GRIMOIRE_PVE_UI_SOURCE','pve/ui-055.js');
const handler=ui.slice(ui.indexOf('async function sendTurn('),ui.indexOf('function begin()'));
const count={online:10,pve:2,raven:1,pvp:3};
const wait=async cond=>{for(let i=0;i<100;i++){if(cond())return;await new Promise(r=>setTimeout(r,10))}assert.fail('Timeout waiting for integration event')};
async function server(){
 let step=1;const calls=[];const s=http.createServer(async(req,res)=>{
  let raw='';for await(const chunk of req)raw+=chunk;
  let b;try{b=JSON.parse(raw)}catch{res.writeHead(400).end();return}
  if(req.url==='/rpc'){
   calls.push(b.activity);res.setHeader('content-type','application/json');res.end(JSON.stringify({data:count,error:null}));
  }else if(req.url==='/bridge'){
   calls.push(b.act);
   if(b.act==='play'){step++;req.socket.destroy();return}
   res.setHeader('content-type','application/json');res.end(JSON.stringify({me:606,step,state:{k:0,done:false,pause:false,pass:[false,false]}}));
  }else res.writeHead(404).end();
 });
 await new Promise(r=>s.listen(0,'127.0.0.1',r));
 const endpoint='http://127.0.0.1:'+s.address().port;
 const post=(path,b,signal)=>fetch(endpoint+path,{method:'POST',body:JSON.stringify(b),signal}).then(r=>r.json());
 const client={rpc(name,b){const run=signal=>post('/rpc',{name,...b},signal);return {abortSignal:run,then:(resolve,reject)=>run().then(resolve,reject)}},
  auth:{getSession:async()=>({data:{session:{user:{id:'qa'}}}})}};
 return {calls,client,bridge:{invoke:async(_c,_s,fn,b,signal)=>({data:await post('/bridge',{fn,...b},signal),error:null})},close:()=>new Promise(r=>{s.closeAllConnections();s.close(r)})};
}
function env(h){
 const events={},windowEvents={},timers=new Map();let now=0,id=0;
 const doc={hidden:false,addEventListener:(k,fn)=>{(events[k]??=[]).push(fn)}};
 const win={addEventListener:(k,fn)=>{(windowEvents[k]??=[]).push(fn)}};
 const ctx=vm.createContext({document:doc,window:win,AbortSignal,AbortController,console,Date:{now:()=>now},setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:now+delay});return id},clearTimeout:id=>timers.delete(id),GrimoireBridge:h.bridge,clientFixture:h.client});
 return {ctx,doc,win,timers,event:(k)=>events[k]?.forEach(fn=>fn()),windowEvent:k=>windowEvents[k]?.forEach(fn=>fn()),advance:ms=>{now+=ms;for(const [id,t] of [...timers])if(t.at<=now){timers.delete(id);t.fn()}}}
}
test('Full current menu executes with loopback HTTP; soundtrack and canvas bootstrap intact',async()=>{
 const h=await server(),e=env(h);try{
  const bar={textContent:'',style:{},setAttribute(){}},full={style:{},setAttribute(){}},music={setAttribute(k,v){this[k]=v}};
  const main={dataset:{counter:'qa',publishable:'qa'},append(){}},canvas={getContext:()=>({clearRect(){}})};
  const Audio=function(){this.setAttribute=()=>{};this.addEventListener=()=>{};this.pause=()=>{};this.dataset={}};
  Object.assign(e.doc,{querySelector:s=>({'canvas':canvas,'#full':full,'#music':music,'main[data-counter]':main})[s],fullscreenEnabled:true,body:{append(){}},createElement:n=>n==='div'?bar:{},head:{append:script=>script.onload()}});
  e.win.supabase={createClient:()=>h.client};
  Object.assign(e.ctx,{Audio,matchMedia:()=>({matches:true}),innerWidth:390,innerHeight:844,requestAnimationFrame:()=>1,cancelAnimationFrame:()=>{},addEventListener:()=>{},localStorage:{getItem:()=>null}});
  vm.runInContext(menu,e.ctx);await wait(()=>bar.textContent.includes('В Гримуаре · 10'));
  assert.equal(music['aria-pressed'],'false');assert.equal(canvas.width,390);
  e.advance(20000);assert.deepEqual(h.calls,['online']);
  e.advance(10000);await wait(()=>h.calls.length===2);await wait(()=>e.timers.size===1);
  e.doc.hidden=true;e.event('visibilitychange');e.advance(90000);assert.equal(h.calls.length,2);
  e.doc.hidden=false;e.event('visibilitychange');await wait(()=>h.calls.length===3);
 }finally{await h.close()}
});
test('Full current PvE field uses loopback HTTP and ignores 100 rerenders',async()=>{
 const h=await server(),e=env(h);try{
  const bar={children:Array.from({length:5},()=>({textContent:''}))};e.ctx.ui={querySelector:()=>bar};
  vm.runInContext(field,e.ctx);
  vm.runInContext('GrimoireField.presence(clientFixture,ui,null)',e.ctx);
  await wait(()=>bar.children[0].textContent==='В Гримуаре · 10');
  vm.runInContext('for(let i=0;i<100;i++)GrimoireField.presence(clientFixture,ui,null)',e.ctx);
  assert.deepEqual(h.calls,['online']);
  vm.runInContext("GrimoireField.presence(clientFixture,ui,'pve')",e.ctx);
  await wait(()=>h.calls.length===2);
  vm.runInContext('GrimoireField.presence(clientFixture,ui,null)',e.ctx);
  await wait(()=>h.calls.length===3);
  assert.deepEqual(h.calls,['online','pve','leave']);
 }finally{await h.close()}
});
test('Current PvE turn handler through real HTTP: connection cut after commit, no duplicate reward sync',async()=>{
 const h=await server();try{
  const calls={rewards:0,fight:0,popup:0};
  const ctx=vm.createContext({document:{getElementById:()=>({}),body:{classList:{add(){},remove(){}}}},AbortController,console,Math,setTimeout,clearTimeout,GrimoireBridge:h.bridge,clientFixture:h.client,
  sending:false,timer:null,stage:0,g:{k:0,done:false,pause:false},syncRewards:()=>calls.rewards++,fight:()=>calls.fight++,popup:()=>calls.popup++,isSpell:()=>false});
  vm.runInContext(connect.slice(0,connect.indexOf('async function loadGame()'))+'\nsb=clientFixture;viewer="qa";snapshot={me:606,step:1,state:g};\n'+handler,ctx);
  const a=vm.runInContext('sendTurn("play",1)',ctx),b=vm.runInContext('sendTurn("play",1)',ctx);
  await Promise.all([a,b]);
  assert.deepEqual(h.calls,['play','read']);assert.deepEqual(calls,{rewards:1,fight:1,popup:0});
  assert.equal(vm.runInContext('snapshot.step',ctx),2);
 }finally{await h.close()}
});
