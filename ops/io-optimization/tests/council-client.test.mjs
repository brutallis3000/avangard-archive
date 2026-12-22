import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const source=readFileSync(new URL('../../../feedback/council.js',import.meta.url),'utf8');
// Test the actual refresh function in a minimal DOM/transport harness.
const fn=source.slice(source.indexOf('function refresh('),source.indexOf('function render(){'));
function harness(){
 const nodes=new Map(),calls=[],deferred=[];
 const context=vm.createContext({calls,deferred,session:{user:{id:'a'}},epoch:0,listFlight:null,loaded:false,developer:false,items:[],total:0,
 $:id=>{if(!nodes.has(id))nodes.set(id,{});return nodes.get(id)},notice:()=>{},render:()=>{},
 filters:()=>({page:0}),api:(cmd,args)=>{calls.push({cmd,args});return new Promise(r=>deferred.push(r));}});
 vm.runInContext(fn,context);
 return context;
}
const sample={developer:false,items:[],total:0,stats:{all:0,working:0,released:0}};
test('simultaneous identical list requests coalesce',async()=>{
 const c=harness(),a=c.refresh(),b=c.refresh();assert.equal(a,b);assert.equal(c.calls.length,1);c.deferred[0](sample);await a;assert.equal(c.loaded,true);
});
test('forced post-mutation refresh does not reuse an older read',async()=>{
 const c=harness(),a=c.refresh(),b=c.refresh({force:true});assert.notEqual(a,b);assert.equal(c.calls.length,2);
 c.deferred[1]({...sample,total:4});await b;c.deferred[0]({...sample,total:1});await a;assert.equal(c.total,4);
});
test('old account response cannot update next account',async()=>{
 const c=harness(),a=c.refresh();c.session={user:{id:'b'}};const b=c.refresh();c.deferred[1]({...sample,total:2});await b;c.deferred[0]({...sample,total:8});await a;assert.equal(c.total,2);
});
