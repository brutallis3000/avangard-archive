/* Central Supabase Auth remains authoritative. Never persist the secondary token. */
(function(){
 const url='https://bludwunzvaismgwryutx.supabase.co',key='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJsdWR3dW56dmFpc21nd3J5dXR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MzM3MzYsImV4cCI6MjExMzQwOTczNn0.SCdk4Oh_eLYyegX9U_ON2lf-KG5jXVPbAJifYm_swm0';
 let owner='',token='',expires=0,pending=null,generation=0,game=null,root=null;
 function reset(){generation++;owner='';token='';expires=0;pending=null;if(game){game.removeAllChannels().catch(()=>{});game.realtime.disconnect();game=null}}
 async function ensure(central,session,signal){
  if(!session?.user?.id||session.user.is_anonymous){reset();throw Object.assign(Error('session'),{status:401})}
  if(root!==central){reset();root=central;central.auth.onAuthStateChange((event,s)=>{if(root===central&&(!s||s.user?.id!==owner&&owner))reset()})}
  const id=session.user.id;if(owner!==id){reset();owner=id}
  if(token&&expires>Date.now()+120000)return token
  if(pending)return pending
  const v=generation;
  pending=(async()=>{const r=await fetch(url+'/functions/v1/grimoire-session',{method:'POST',signal,headers:{apikey:key,authorization:'Bearer '+session.access_token,'content-type':'application/json'},body:'{}'});const d=await r.json();if(!r.ok||!d.access_token||d.uid!==id)throw Object.assign(Error('session'),{status:r.status});if(v!==generation)throw Error('session changed');token=d.access_token;expires=Number(d.expires_at||Date.now()/1000+d.expires_in)*1000;return token})();
  try{return await pending}finally{if(v===generation)pending=null}
 }
 async function gameClient(central,session,signal){await ensure(central,session,signal);if(!game){game=window.supabase.createClient(url,key,{accessToken:async()=>{const {data:{session:s}}=await central.auth.getSession();return ensure(central,s)}})}await game.realtime.setAuth(token);return game}
 async function invoke(central,session,name,body,signal){try{
  await ensure(central,session,signal);const route=name==='grimoire-41'?'grimoire-bridge-game':name==='grimoire-pve'?'grimoire-bridge-pve':null;if(!route)throw Error('unknown endpoint');const r=await fetch(url+'/functions/v1/'+route,{method:'POST',signal,headers:{apikey:key,authorization:'Bearer '+session.access_token,'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json();return r.ok?{data:d,error:null}:{data:null,error:{context:{status:r.status}}}
 }catch(e){if(e.status)return {data:null,error:{context:{status:e.status}}};throw e}}
 window.GrimoireBridge={ensure,gameClient,invoke,reset};
})();
