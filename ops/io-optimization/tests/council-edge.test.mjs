import test from 'node:test';
import assert from 'node:assert/strict';
let handle,requests=[];
globalThis.Deno={env:{get:k=>k==='SUPABASE_URL'?'https://game.invalid':'server-test-key'},serve:f=>{handle=f}};
globalThis.fetch=async (url,opt)=>{
 requests.push(url);
 if(url.includes('/auth/v1/user'))return Response.json({id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',is_anonymous:false,email_confirmed_at:'confirmed'});
 if(url.includes('/rpc/grimoire_council'))return Response.json({items:[],total:0});
 throw Error('unexpected network request');
};
await import('../../../supabase/functions/grimoire-council/index.ts');
const req=(data,token='Bearer test')=>new Request('https://game.invalid/council',{method:'POST',headers:{authorization:token,'content-type':'application/json'},body:JSON.stringify(data)});
test('bad input does not contact central auth',async()=>{
 requests=[];const resp=await handle(req({cmd:'invalid',args:{}}));assert.equal(resp.status,400);assert.equal(requests.length,0);
});
test('valid read verifies authority then calls game RPC',async()=>{
 requests=[];const resp=await handle(req({cmd:'list',args:{page:0}}));assert.equal(resp.status,200);assert.equal(requests.length,2);assert.match(requests[0],/auth\/v1\/user/);assert.match(requests[1],/rpc\/grimoire_council/);
});
test('all valid mutations still verify authority',async()=>{
 requests=[];const resp=await handle(req({cmd:'vote',args:{id:3,selected:true}}));assert.equal(resp.status,200);assert.equal(requests.length,2);assert.match(requests[0],/auth\/v1\/user/);
});
test('missing bearer token cannot call RPC',async()=>{
 requests=[];const resp=await handle(req({cmd:'list',args:{}},'wrong'));assert.equal(resp.status,401);assert.equal(requests.length,0);
});
test('rejected central token never calls RPC',async()=>{
 let called=0;globalThis.fetch=async()=>{called++;return new Response(null,{status:401})};
 const resp=await handle(req({cmd:'list',args:{}}));assert.equal(resp.status,401);assert.equal(called,1);
});
