// Run from the repository root with node scripts/recovery-tests.mjs [web-root].
// Reads the actual client implementation. No credentials, real requests or writes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {setImmediate as flush} from 'node:timers/promises'
import test from 'node:test'
import vm from 'node:vm'

const src=readFileSync(join(process.argv[2]||'.','cards','grimoire-047.js'),'utf8')
function between(begin,end){
 const first=src.indexOf(begin),last=src.indexOf(end,first+1)
 assert.ok(first>=0&&last>first,'Client source boundary missing: '+begin)
 return src.slice(first,last)
}
const script=new vm.Script(
 between('let readingLobby=',"ui.addEventListener('input'")+
 between('let wasOpen=',"root.addEventListener('error'"),
 {filename:'grimoire-047.js'}
)
const noop=()=>{}
function game(){
 let now=Date.UTC(2026,1,1,9),interval,paintCount=0
 const handlers={},calls=[]
 const addEventListener=(event,listener)=>{handlers[event]=listener}
 const client={
  auth:{getSession:async()=>({data:{session:{user:{id:'fixture'},access_token:'test'}}})},
  functions:{invoke:async(fn,{body})=>{
   assert.equal(fn,'grimoire-41')
   calls.push(structuredClone(body))
   return server.reply(body)
  }}
 }
 const initial={me:23,rev:4,day:'2026-02-01',coins:150,receipts:[],battle:{id:1234,step:5,bot:false}}
 const server={state:structuredClone(initial),reply:()=>({data:structuredClone(server.state)})}
 const c=vm.createContext({
  console,structuredClone,Date:class extends Date {static now(){return now}},
  performance:{now:()=>now},Math:Object.assign(Object.create(Math),{random:()=>0}),
  AbortController,setTimeout,clearTimeout,setInterval:fn=>{interval=fn},
  document:{hidden:false,querySelector:()=>null,addEventListener},navigator:{onLine:true},
  window:{getNightClient:()=>client,addEventListener},section:{classList:{contains:()=>true}},
  root:{activeElement:null},ui:{classList:{contains:()=>false}},dialog:{open:false,close:noop},
  GrimoireField:{reduced:()=>true,passed:()=>false},HonorUI:{reset:noop},mineSide:()=>0,
  showCasts:noop,battleEffects:noop,paint:()=>{paintCount++},urlParams:new URLSearchParams('section=duel'),
  s:initial,base:{},gameKey:'fixture',logMode:'pvp',logPage:0,
  readNewSeen:()=>({seen:[]}),newCatalogueCards:new Set(),faces:[],face:0,
  bot:null,mode:'Дуэль',draft:null,choice:null,handDrag:false,guestWorld:null,
  loading:false,busy:false,client,err:'',searchClock:0
 })
 script.runInContext(c)
 const tick=async(ms=0)=>{now+=ms;interval();await flush()}
 return {c,server,calls,handlers,tick,actions:()=>calls.map(x=>x.act),paints:()=>paintCount}
}

for(const action of ['play','buy']){
 test(action+' committed, reply lost: only read until synchronized',async()=>{
  const {c,server,actions,tick}=game()
  server.reply=({act})=>{
   if(act==='read')return {data:structuredClone(server.state)}
   server.state.rev++
   if(act==='play')server.state.battle.step++
   if(act==='buy')server.state.coins-=100
   return {error:new Error('lost response')}
  }
  await c.rpc(action,{x:2,y:1234,step:5})
  assert.equal(c.busy,false)
  assert.equal(c.s.rev,4)
  assert.match(c.err,/связь|переподключ/i)
  await c.rpc(action,{x:2,y:1234,step:5})
  await tick(4999)
  assert.deepEqual(actions(),[action])
  await tick(1)
  assert.deepEqual(actions(),[action,'read'])
  assert.deepEqual(c.s,server.state)
  assert.equal(c.err,'')
  assert.equal(server.state.rev,5)
  await tick(4999)
  assert.deepEqual(actions(),[action,'read'])
  await tick(1)
  assert.deepEqual(actions(),[action,'read','read'])
  assert.equal(server.state.rev,5)
 })
}
test('intermittent outage: increasing backoff, pause when offline or hidden, repaint after same snapshot',async()=>{
 const {c,server,actions,tick,handlers,paints}=game()
 const good=server.reply
 server.reply=()=>({data:{error:'Гримуар временно недоступен. Обнови страницу.'}})
 await c.rpc('read',{},true)
 await tick(4999);assert.equal(actions().length,1)
 await tick(1);assert.equal(actions().length,2)
 await tick(9999);assert.equal(actions().length,2)
 await tick(1);assert.equal(actions().length,3)
 c.navigator.onLine=false
 await tick(21000);assert.equal(actions().length,3)
 c.document.hidden=true
 c.navigator.onLine=true;handlers.online()
 await tick(5000);assert.equal(actions().length,3)
 const failedPaints=paints()
 server.reply=good
 c.document.hidden=false;handlers.visibilitychange();await flush()
 assert.deepEqual(actions(),['read','read','read','read'])
 assert.equal(c.err,'')
 assert.ok(paints()>failedPaints,'connection message not repainted')
 await tick(5000);assert.equal(actions().length,5)
})
test('concurrent ticks and duplicate input cannot race a pending action',async()=>{
 const {c,server,actions,tick}=game()
 let release
 server.reply=()=>new Promise(resolve=>{release=resolve})
 const pending=c.rpc('pass')
 await flush()
 assert.ok(c.busy)
 await c.rpc('pass')
 await tick(5000)
 assert.deepEqual(actions(),['pass'])
 release({data:structuredClone(server.state)})
 await pending
 assert.equal(c.busy,false)
 assert.equal(c.err,'')
})
test('initial profile recovers without an existing player number and requests portraits',async()=>{
 const {c,server,calls,tick}=game()
 c.s={}
 const good=server.reply
 server.reply=()=>({error:new Error('offline')})
 await c.rpc('read')
 server.reply=()=>({data:{...good().data,heroes:[{id:14}],faceId:14}})
 await tick(5000)
 assert.deepEqual(calls.map(x=>[x.act,x.payload.faces]),[['read','yes'],['read','yes']])
 assert.equal(c.s.me,23)
 assert.equal(c.faces[0].id,14)
 assert.equal(c.err,'')
})
test('semantic rejection is surfaced and does not block the next intentional move',async()=>{
 const {c,server,actions}=game()
 const good=server.reply
 server.reply=()=>({data:{error:'Сейчас ход соперника.'}})
 await c.rpc('play')
 assert.equal(c.err,'Сейчас ход соперника.')
 server.reply=good
 await c.rpc('pass')
 assert.deepEqual(actions(),['play','pass'])
 assert.equal(c.err,'')
})
test('hung mutation times out, later response is ignored, refresh unlocks UI',async()=>{
 const {c,server,actions,tick}=game()
 const good=server.reply
 let release,timeout
 c.setTimeout=(fn,ms)=>{if(ms===25000)timeout=fn;return 42}
 c.clearTimeout=noop
 server.reply=()=>new Promise(resolve=>{release=resolve})
 const pending=c.rpc('play')
 await flush()
 timeout()
 await pending
 assert.equal(c.busy,false)
 server.reply=good
 await tick(5000)
 release({data:{...server.state,rev:71}})
 await flush()
 assert.equal(c.s.rev,4)
 assert.equal(c.err,'')
 assert.deepEqual(actions(),['play','read'])
})
test('lobby button focus and wrong device date cannot cause starvation or a request storm',async()=>{
 const {c,server,actions,tick}=game()
 c.s.battle=server.state.battle=null
 c.s.day=server.state.day='2026-03-01'
 c.root.activeElement={matches:()=>false}
 await c.rpc()
 for(let sec=1;sec<=60;sec++)await tick(1000)
 assert.equal(actions().length,5)
 c.root.activeElement={matches:()=>true}
 await tick(40000)
 assert.equal(actions().length,5)
})
test('authorization failure stops automatic polls, manual refresh can recover',async()=>{
 const {c,server,actions,tick}=game()
 const good=server.reply
 server.reply=()=>({error:{context:{status:401}}})
 await c.rpc()
 await tick(65000)
 assert.deepEqual(actions(),['read'])
 server.reply=good
 await c.rpc()
 await tick(5000)
 assert.deepEqual(actions(),['read','read','read'])
})
const campaign=readFileSync(join(process.argv[2]||'.','pve','connect-047.js'),'utf8')
function campaignMock(){
 const calls=[]
 const sb={auth:{getSession:async()=>({data:{session:{user:{id:'fixture'}}}})},functions:{invoke:async(fn,{body})=>{calls.push(body.act);return {error:new Error('outage')}}}}
 const c=vm.createContext({document:{getElementById:noop},AbortController,clearTimeout,setTimeout:(fn,ms)=>ms<10000?queueMicrotask(fn):null,stub:sb})
 vm.runInContext(campaign.slice(0,campaign.indexOf('async function loadGame()'))+";sb=stub;viewer='fixture'",c)
 return {c,calls,sb}
}
test('campaign only retries reads and caps them at three attempts',async()=>{
 const {c,calls}=campaignMock()
 await assert.rejects(c.campaignRequest({act:'play'}),/network/)
 await assert.rejects(c.campaignRequest({act:'read'}),/network/)
 assert.deepEqual(calls,['play','read','read','read'])
})
test('campaign does not retry rejected moves or expired sessions',async()=>{
 const {c,sb}=campaignMock()
 let n=0
 sb.functions.invoke=async()=>{n++;return {error:{context:{status:403}}}}
 await assert.rejects(c.campaignRequest({act:'read'}),/session/)
 assert.equal(n,1)
})
