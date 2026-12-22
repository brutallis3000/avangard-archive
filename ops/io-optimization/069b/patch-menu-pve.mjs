import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
function replaceOnce(source,old,next){
 if(source.split(old).length!==2)throw Error('Source mismatch: '+old.slice(0,100));
 return source.replace(old,next);
}
export function patchMenu(source){
 // Legacy expiry is 60 seconds: use a 30s heartbeat, never run it hidden.
 source=replaceOnce(source,' let pending=false\n async function readCounts(){\n  if(document.hidden||pending)return\n  pending=true',
 ` let pending=false,timer,away=false,epoch=0,lastStart=-Infinity,queued=false
 function clear(){if(timer!==undefined){clearTimeout(timer);timer=undefined}}
 function active(){return !away&&!document.hidden}
 function plan(){
  clear()
  if(active()&&!pending)timer=setTimeout(()=>{timer=undefined;void readCounts()},Math.max(0,30000-(Date.now()-lastStart)))
 }
 function visibility(){
  clear()
  if(!active()){epoch++;queued=false;return}
  if(pending){queued=true;return}
  if(Date.now()-lastStart>=30000)void readCounts()
  else plan()
 }
 async function readCounts(){
  if(!active()||pending)return
  clear();pending=true;lastStart=Date.now()
  const generation=epoch`);
 source=replaceOnce(source,'   if(error)throw error\n   const {online,pve,raven,pvp}=data','   if(error)throw error\n   if(generation!==epoch||!active())return\n   const {online,pve,raven,pvp}=data');
 source=replaceOnce(source,"  }catch{bar.textContent='Онлайн временно недоступен'}\n  finally{pending=false}",
 `  }catch{if(generation===epoch&&active()&&!bar.textContent)bar.textContent='Онлайн временно недоступен'}
  finally{
   pending=false
   if(queued&&active()){queued=false;if(generation!==epoch)lastStart=-Infinity}
   plan()
  }`);
 const archived="  // Keep a 30-second heartbeat while the legacy counter uses a 60-second TTL.\n  setInterval(readCounts,30000)\n  document.addEventListener('visibilitychange',readCounts)";
 const live="  setInterval(readCounts,20000)\n  document.addEventListener('visibilitychange',readCounts)";
 source=replaceOnce(source,source.includes(archived)?archived:live,
 `  document.addEventListener('visibilitychange',visibility)
  window.addEventListener('pagehide',()=>{away=true;visibility()})
  window.addEventListener('pageshow',()=>{away=false;visibility()})`);
 return source;
}
export function patchPveField(source){
 // This candidate asset is for the PvE page only. Do not replace the shared PvP asset.
 const start='let mode=null,client=null,container=null,previous,stats,pending=false,timer,showing=false';
 source=replaceOnce(source,start,`let mode=null,client=null,container=null,previous,stats,pending=false,timer,showing=false
let epoch=0,lastStart=-Infinity,dirty=false,away=false,installed=false,requestEpoch=-1
function active(){return !away&&!document.hidden}
function clearPulse(){if(timer!==undefined){clearTimeout(timer);timer=undefined}}
function planPulse(){
 clearPulse()
 if(active()&&client?.rpc&&!pending)timer=setTimeout(()=>{timer=undefined;void refresh()},Math.max(0,30000-(Date.now()-lastStart)))
}
function onVisibility(){
 clearPulse()
 if(!active()){epoch++;return}
 if(pending){if(requestEpoch!==epoch)dirty=true;return}
 if(dirty||Date.now()-lastStart>=30000)void refresh()
 else planPulse()
}`);
 const old=`async function refresh(){
 if(pending||!client?.rpc||document.hidden)return
 const current=mode
 pending=true
 try{
  const {data,error}=await client.rpc('mardita_activity',{activity:current||(previous?'leave':'online')})
  stats=error?null:data
  previous=current
 }catch{stats=null}
 finally{pending=false;displayCounts();if(current!==mode)refresh()}
}
function presence(sb,ui,activity){
 const visible=!!ui.querySelector('[data-online]')
 const changed=client!==sb||mode!==activity||container!==ui||visible!==showing
 showing=visible
 client=sb;container=ui;mode=activity
 displayCounts()
 if(!timer){timer=setInterval(refresh,20000);document.addEventListener('visibilitychange',refresh)}
 if(changed)refresh()
}`;
 const next=`async function refresh(){
 if(pending||!client?.rpc||!active())return
 clearPulse()
 const current=mode,owner=client,gen=epoch
 pending=true;dirty=false;lastStart=Date.now();requestEpoch=gen
 // A failed response may still follow a successful server write.
 if(current)previous=current
 try{
  const {data,error}=await owner.rpc('mardita_activity',{activity:current||(previous?'leave':'online')}).abortSignal(AbortSignal.timeout(8000))
  if(owner===client&&!error)previous=current
  // A stale response must not overwrite the current player's display.
  if(owner===client&&gen===epoch&&active()&&!error)stats=data
 }catch{}
 finally{
  pending=false;displayCounts()
  if(dirty&&active())void refresh()
  else planPulse()
 }
}
function presence(sb,ui,activity){
 const visible=!!ui.querySelector('[data-online]')
 const changed=client!==sb||mode!==activity
 if(client!==sb){previous=null;stats=null}
 showing=visible
 client=sb;container=ui;mode=activity
 displayCounts()
 if(!installed){
  installed=true
  document.addEventListener('visibilitychange',onVisibility)
  window.addEventListener('pagehide',()=>{away=true;onVisibility()})
  window.addEventListener('pageshow',()=>{away=false;onVisibility()})
 }
 // Re-rendering the battle or counter is not a new network event.
 if(changed){epoch++;dirty=true;void refresh()}
 else if(!pending&&timer===undefined)planPulse()
}`;
 return replaceOnce(source,old,next);
}
export function patchPveConnect(source){
 // Coalesce only identical concurrent reads. No TTL cache, never retry writes.
 source=replaceOnce(source,'function invoke(fn,body){\n // After a lost reply, only read state. Never replay a move or a reward.\n return retryRead(async()=>{',
 `const inflightReads=new Map()
let readGeneration=0
function invoke(fn,body){
 if(body.act!=='read'){
  readGeneration++;inflightReads.clear()
  return invokeNetwork(fn,body).finally(()=>{readGeneration++;inflightReads.clear()})
 }
 const generation=readGeneration,owner=viewer,key=JSON.stringify([owner,fn,body])
 if(inflightReads.has(key))return inflightReads.get(key)
 const request=invokeNetwork(fn,body).then(result=>{
  if(owner!==viewer||generation!==readGeneration)throw Error('network')
  return result
 }).finally(()=>{if(inflightReads.get(key)===request)inflightReads.delete(key)})
 inflightReads.set(key,request)
 return request
}
function invokeNetwork(fn,body){
 // After a lost reply, only read state. Never replay a move or a reward.
 return retryRead(async()=>{`);
 source=replaceOnce(source,"  sb.auth.onAuthStateChange((_,s)=>{if(s?.user?.id!==viewer)location.replace('/grimoire/')})","  sb.auth.onAuthStateChange((_,s)=>{if(s?.user?.id!==viewer){readGeneration++;inflightReads.clear();location.replace('/grimoire/')}})");
 return source;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [kind,input,output]=process.argv.slice(2);
 const fn={menu:patchMenu,field:patchPveField,connect:patchPveConnect}[kind];
 if(!fn||!input||!output||input===output)throw Error('Use menu|field|connect INPUT SEPARATE_OUTPUT');
 writeFileSync(output,fn(readFileSync(input,'utf8')),{flag:'wx'});
}
