import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {patch} from './patch-client.mjs';
const src=readFileSync(process.env.GRIMOIRE_069A_SOURCE,'utf8');
const patched=patch(src);
const poll=patched.slice(patched.indexOf('function refreshConnection(){'),patched.indexOf('setInterval(refreshConnection,1000);'));
function run(overrides={}){
 const calls=[];
 const base={trackMatch(){},section:{classList:{contains:()=>true}},document:{hidden:false,querySelector:()=>null},dialog:{open:false},handDrag:false,busy:false,navigator:{onLine:true},Date:{now:()=>40000},reconnectAt:0,reconnectFailures:0,wasOpen:false,s:{me:1},mode:'Альбом',bot:null,dirty:false,liveReady:true,pollJitter:0,lastSyncAt:0,root:{activeElement:null},draft:null,rpc:(...args)=>calls.push(args),...overrides};
 vm.runInNewContext(poll+'\nrefreshConnection()',base);return calls;
}
test('passive views wait 60 seconds, other views retain 35 seconds',()=>{for(const mode of ['Альбом','Колода','Кузница','История']){assert.equal(run({mode}).length,0);assert.equal(run({mode,Date:{now:()=>60000}}).length,1)}assert.equal(run({mode:'Аукцион'}).length,1);assert.equal(run({mode:'Магазин'}).length,1)});
test('queue and lobby polling unchanged',()=>{assert.equal(run({s:{me:1,search:true},Date:{now:()=>4000}}).length,0);assert.equal(run({s:{me:1,search:true},Date:{now:()=>5000}})[0][0],'pulse');assert.equal(run({mode:'Дуэль',Date:{now:()=>15000}}).length,1)});
test('active PvP and dirty broadcast stay responsive',()=>{const s={me:1,battle:{bot:false}};assert.equal(run({s,liveReady:false,Date:{now:()=>5000}}).length,1);assert.equal(run({s,liveReady:true,Date:{now:()=>29000}}).length,0);assert.equal(run({s,dirty:true,Date:{now:()=>1}}).length,1)});
test('hidden, guest, draft and active bot behavior unchanged',()=>{assert.equal(run({document:{hidden:true,querySelector:()=>null}}).length,0);assert.equal(run({s:{me:1,guest:true}}).length,0);assert.equal(run({draft:[],Date:{now:()=>60000}}).length,0);assert.equal(run({s:{me:1,battle:{bot:true}}}).length,1)});
test('failed realtime subscription retries only after backoff; account change bypasses delay',async()=>{const code=patched.slice(patched.indexOf('let liveChannel=null,liveOwner='),patched.indexOf('const pollJitter='));let now=0,calls=0;const ctx=vm.createContext({s:{me:1,battle:{bot:false}},gameKey:'one',client:{auth:{getSession:async()=>({data:{session:{}}})}},GrimoireBridge:{gameClient:async()=>{calls++;throw Error('offline')}},Date:{now:()=>now},Math:{random:()=>0,floor:Math.floor}});vm.runInContext(code,ctx);const tick=async()=>{vm.runInContext('trackMatch()',ctx);await new Promise(r=>setImmediate(r))};await tick();assert.equal(calls,1);now=1000;await tick();assert.equal(calls,1);now=15000;await tick();assert.equal(calls,2);ctx.gameKey='two';await tick();assert.equal(calls,3)});
