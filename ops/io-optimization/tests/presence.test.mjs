import test from 'node:test';
import assert from 'node:assert/strict';
import {createPresence} from '../presence-client.mjs';
function harness(s={user:{id:'u',is_anonymous:false}}){
 let shown=true,mode='online',calls=[],res=[],timers=new Map(),seq=0;
 const p=createPresence({
  session:async()=>s,mode:()=>mode,visible:()=>shown,
  submit:async(user,m)=>{calls.push([user.user.id,m]);return {online:1}},
  read:async()=>{calls.push(['guest']);return {online:0}},
  schedule:(fn,delay)=>{timers.set(++seq,{fn,delay});return seq},
  cancel:id=>timers.delete(id),publish:v=>res.push(v)
 });
 return {p,calls,res,timers,hide(){shown=false;p.visibility()},show(){shown=true;p.visibility()},setMode(m){mode=m;return p.change()}};
}
const settle=()=>new Promise(r=>setImmediate(r));
test('one visible heartbeat then a 40-second timer; no requests hidden',async()=>{
 const h=harness();h.p.start();h.p.start();await settle();
 assert.deepEqual(h.calls,[['u','online']]);assert.equal([...h.timers.values()][0].delay,40000);
 h.hide();assert.equal(h.timers.size,0);await h.p.tick();assert.equal(h.calls.length,1);
 h.show();await settle();assert.equal(h.calls.length,2);h.p.stop();assert.equal(h.timers.size,0);
});
test('guest never writes presence',async()=>{
 const h=harness(null);h.p.start();await settle();assert.deepEqual(h.calls,[['guest']]);h.p.stop();
});
test('mode changes immediately without waiting for heartbeat',async()=>{
 const h=harness();h.p.start();await settle();await h.setMode('pvp');assert.deepEqual(h.calls,[['u','online'],['u','pvp']]);h.p.stop();
});
test('stale response cannot publish after stop',async()=>{
 let resolve, result=[];const pending=new Promise(r=>resolve=r);
 const p=createPresence({session:async()=>({user:{id:'u'}}),mode:()=> 'online',visible:()=>true,submit:()=>pending,read:()=>pending,publish:x=>result.push(x)});
 p.start();await settle();p.stop();resolve({online:99});await settle();assert.deepEqual(result,[]);
});
test('heartbeat failure schedules normal retry, not a spin',async()=>{
 let calls=0,next=[];const p=createPresence({session:async()=>null,mode:()=> 'online',visible:()=>true,submit:async()=>{},read:async()=>{calls++;throw Error('offline')},schedule:(_,delay)=>{next.push(delay);return 1},cancel:()=>{}});
 p.start();await settle();assert.equal(calls,1);assert.deepEqual(next,[40000]);p.stop();
});
