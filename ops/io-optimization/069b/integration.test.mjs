import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {patchMenu,patchPveField,patchPveConnect} from './patch-menu-pve.mjs';
const source=(key,path)=>readFileSync(process.env[key]||path,'utf8');
const menu=patchMenu(source('GRIMOIRE_MENU_SOURCE','standalone/menu.js'));
const field=patchPveField(source('GRIMOIRE_FIELD_SOURCE','cards/field-055.js'));
const connect=patchPveConnect(source('GRIMOIRE_PVE_SOURCE','pve/connect-064.js'));
const flush=()=>new Promise(r=>setImmediate(r));
const count={online:10,pve:2,raven:1,pvp:3};
function fixture(){
 let time=0,id=0;const timers=new Map(),events={},winEvents={},calls=[],replies=[];
 const doc={hidden:false,addEventListener:(type,fn)=>events[type]=fn};
 const window={addEventListener:(type,fn)=>winEvents[type]=fn};
 const client={rpc(name,payload){
  calls.push([name,payload.activity]);
  const p=replies.length?replies.shift():Promise.resolve({data:count,error:null});
  return {abortSignal:()=>p,then:(resolve,reject)=>p.then(resolve,reject)};
 }};
 const sandbox={document:doc,window,AbortSignal,Date:{now:()=>time},setTimeout:(fn,delay)=>{timers.set(++id,{fn,at:time+delay});return id},clearTimeout:i=>timers.delete(i),console};
 function step(ms){time+=ms;for(const [id,t] of [...timers])if(t.at<=time){timers.delete(id);t.fn()}}
 const hide=()=>{doc.hidden=true;events.visibilitychange?.()};
 const show=()=>{doc.hidden=false;events.visibilitychange?.()};
 return {sandbox,doc,window,winEvents,client,calls,replies,timers,step,hide,show}
}
function startMenu(h){
 const bar={textContent:'',style:{},setAttribute(){}};
 const main={dataset:{counter:'test',publishable:'dummy'},append(){}};
 let vendor;
 Object.assign(h.doc,{querySelector:()=>main,createElement:n=>n==='div'?bar:{},head:{append:s=>{vendor=s}}});
 h.window.supabase={createClient:()=>h.client};
 vm.runInNewContext(menu.slice(menu.indexOf('// Reuse the game session.')),h.sandbox);vendor.onload();return bar
}
function startField(h){
 const bar={children:Array.from({length:5},()=>({textContent:''}))},ui={querySelector:()=>bar};
 const s=field.slice(field.indexOf('let mode=null,client=null,container=null'),field.indexOf('return {powerState'));
 const ctx=vm.createContext({...h.sandbox,clientFixture:h.client,ui});
 vm.runInContext(s,ctx);
 const pulse=mode=>{ctx.requestedMode=mode;vm.runInContext('presence(clientFixture,ui,requestedMode)',ctx)};
 return {pulse,bar,ctx}
}
test('menu: visible initial count, 30s heartbeat; quick hide/show creates no duplicate',async()=>{
 const h=fixture(),bar=startMenu(h);await flush();
 assert.match(bar.textContent,/В Гримуаре · 10/);assert.equal(h.calls.length,1);
 h.step(1000);h.hide();h.show();await flush();assert.equal(h.calls.length,1);
 h.step(29000);await flush();assert.equal(h.calls.length,2);
 h.hide();assert.equal(h.timers.size,0);h.step(90000);assert.equal(h.calls.length,2);
 h.show();await flush();assert.equal(h.calls.length,3)
});
test('menu: pagehide stops timer and stale response is ignored; pageshow refreshes',async()=>{
 const h=fixture();let resolve;h.replies.push(new Promise(r=>resolve=r));const bar=startMenu(h);
 h.winEvents.pagehide();h.winEvents.pageshow();resolve({data:{...count,online:99},error:null});await flush();
 assert.equal(bar.textContent,'');h.step(0);await flush();assert.match(bar.textContent,/В Гримуаре · 10/);assert.equal(h.calls.length,2)
});
test('PvE: rerender storms do not create RPCs; normal steady cadence drops from 20s to 30s',async()=>{
 const h=fixture(),f=startField(h);f.pulse(null);await flush();
 for(let i=0;i<100;i++)f.pulse(null);
 assert.equal(h.calls.length,1);h.step(20000);await flush();assert.equal(h.calls.length,1);
 h.step(10000);await flush();assert.equal(h.calls.length,2);
 assert.equal(f.bar.children[0].textContent,'В Гримуаре · 10')
});
test('PvE: start and leave are immediate, even if prior request in flight',async()=>{
 const h=fixture(),f=startField(h);let resolve;h.replies.push(new Promise(r=>resolve=r));
 f.pulse('pve');f.pulse(null);assert.equal(h.calls.length,1);
 resolve({data:count,error:null});await flush();assert.deepEqual(h.calls.map(x=>x[1]),['pve','leave'])
});
test('PvE: no hidden traffic and mode change is sent on resume',async()=>{
 const h=fixture(),f=startField(h);f.pulse(null);await flush();h.hide();f.pulse('pve');
 h.step(90000);assert.equal(h.calls.length,1);h.show();await flush();assert.deepEqual(h.calls.map(x=>x[1]),['online','pve'])
});
test('PvE: network failure retains last count, retries normally, leave is not lost',async()=>{
 const h=fixture(),f=startField(h);f.pulse('pve');await flush();
 h.replies.push(Promise.reject(Error('offline')));f.pulse(null);await flush();
 assert.equal(f.bar.children[0].textContent,'В Гримуаре · 10');h.step(30000);await flush();
 assert.deepEqual(h.calls.map(x=>x[1]),['pve','leave','leave'])
});
test('PvE: initial pageshow while first request is pending does not cause a duplicate',async()=>{
 const h=fixture(),f=startField(h);let resolve;h.replies.push(new Promise(r=>resolve=r));
 f.pulse(null);h.winEvents.pageshow();resolve({data:count,error:null});await flush();
 assert.deepEqual(h.calls.map(x=>x[1]),['online']);
});
test('PvE: lost start response still clears possible server-side activity on leave',async()=>{
 const h=fixture(),f=startField(h);h.replies.push(Promise.reject(Error('lost after commit')));
 f.pulse('pve');await flush();f.pulse(null);await flush();
 assert.deepEqual(h.calls.map(x=>x[1]),['pve','leave'])
});
function startConnect(transport){
 const calls=[];const ctx=vm.createContext({document:{getElementById:()=>({})},AbortController,console,Math,setTimeout,clearTimeout,GrimoireBridge:{invoke:async(...a)=>{calls.push(a[3].act);return transport(...a)}}});
 vm.runInContext(connect.slice(0,connect.indexOf('async function loadGame()'))+'\nsb={auth:{getSession:async()=>({data:{session:{user:{id:"u"}}}})}};viewer="u";',ctx);
 return {ctx,calls,read:()=>vm.runInContext('campaignRequest({act:"read"})',ctx),move:()=>vm.runInContext('campaignRequest({act:"play",step:1})',ctx)}
}
const success=()=>({data:{me:606,step:2},error:null});
test('PvE transport: concurrent identical reads share one request, settled reads are fresh',async()=>{
 const h=startConnect(async()=>success());
 await Promise.all([h.read(),h.read(),h.read()]);assert.deepEqual(h.calls,['read']);
 await h.read();assert.deepEqual(h.calls,['read','read'])
});
test('PvE transport: lost mutation is never replayed; recovery reads fresh state',async()=>{
 const h=startConnect(async(_sb,_s,_fn,body)=>{if(body.act==='play')throw Error('offline');return success()});
 await assert.rejects(h.move(),/network/);await h.read();assert.deepEqual(h.calls,['play','read'])
});
test('PvE transport: mutation invalidates pending reads and recovery does not reuse stale snapshot',async()=>{
 let resolve;const first=new Promise(r=>resolve=r);let n=0;
 const h=startConnect(async(_sb,_s,_fn,body)=>body.act==='read'&&n++===0?first:success());
 const stale=h.read();const checked=assert.rejects(stale,/network/);await flush();await h.move();await h.read();
 resolve(success());await checked;assert.deepEqual(h.calls,['read','play','read'])
});
test('PvE UI + connector: double click and lost committed reply reconcile once',async()=>{
 const ui=source('GRIMOIRE_PVE_UI_SOURCE','pve/ui-055.js');
 const handler=ui.slice(ui.indexOf('async function sendTurn('),ui.indexOf('function begin()'));
 assert.ok(handler.includes('campaignRequest({act:'));
 const state={k:0,done:false,pause:false,pass:[false,false]};
 const h=startConnect(async(_sb,_s,_fn,body)=>{
  if(body.act==='play')throw Error('response lost after server committed');
  return {data:{me:606,step:2,state},error:null}
 });
 const effects={rewards:0,fight:0,popup:0};
 Object.assign(h.ctx,{sending:false,timer:null,stage:0,g:{...state},document:{body:{classList:{add(){},remove(){}}}},syncRewards:()=>effects.rewards++,fight:()=>effects.fight++,popup:()=>effects.popup++,isSpell:()=>false});
 vm.runInContext('snapshot={me:606,step:1,state:g};\n'+handler,h.ctx);
 const first=vm.runInContext('sendTurn("play",1)',h.ctx);
 const second=vm.runInContext('sendTurn("play",1)',h.ctx);
 await Promise.all([first,second]);
 assert.deepEqual(h.calls,['play','read']);
 assert.deepEqual(effects,{rewards:1,fight:1,popup:0});
 assert.equal(vm.runInContext('snapshot.step',h.ctx),2);
 assert.equal(vm.runInContext('sending',h.ctx),false)
});
test('patches reject drift instead of silently replacing incompatible clients',()=>{
 for(const patch of [patchMenu,patchPveField,patchPveConnect])assert.throws(()=>patch('not source'),/Source mismatch/)
});
