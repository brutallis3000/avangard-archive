const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let sparks=[],previous=0,frame
function ember(initial){
  const z=Math.random()
  return {x:Math.random()*canvas.width,y:initial?Math.random()*canvas.height:canvas.height+6,
    speed:18+z*60,r:.45+z*z*1.6,phase:Math.random()*6.28}
}
function resize(){
  canvas.width=innerWidth
  canvas.height=innerHeight
  sparks=Array.from({length:Math.min(150,Math.ceil(innerWidth/10))},()=>ember(true))
}
function draw(time){
  const dt=Math.min(.05,(time-previous)/1000)
  previous=time
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.shadowColor='#ff5a0a'
  ctx.shadowBlur=7
  for(const s of sparks){
    s.y-=s.speed*dt
    s.x+=(8+19*Math.sin(time*.001+s.phase))*dt
    if(s.y<0 || s.x>canvas.width)Object.assign(s,ember(false))
    ctx.globalAlpha=(.55+.4*Math.sin(time*.003+s.phase))*Math.min(1,s.y/140)
    ctx.fillStyle=s.r>1.3?'#ffbf63':'#ff7933'
    ctx.beginPath()
    ctx.ellipse(s.x,s.y,s.r*.7,s.r*1.3,.5,0,2*Math.PI)
    ctx.fill()
  }
  frame=requestAnimationFrame(draw)
}
function animate(){
  cancelAnimationFrame(frame)
  ctx.clearRect(0,0,canvas.width,canvas.height)
  if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(draw)
}
resize()
addEventListener('resize',resize)
reduced.onchange=animate
animate()

const full=document.querySelector('#full'),music=document.querySelector('#music')
if(!document.fullscreenEnabled)full.style.display='none'
full.onclick=async()=>{
  try{
    if(document.fullscreenElement)await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  }catch{full.style.display='none'}
}
document.onfullscreenchange=()=>{
  full.title=document.fullscreenElement?'Свернуть':'На весь экран'
  full.setAttribute('aria-label',full.title)
}

function createSoundtrack(refresh, isToggle) {
  const sources={menu:'menu.mp3',battle:'duel.mp3',flock:'flock.mp3',miller:'miller.mp3'};
  const titles={menu:'Dreamlike',battle:'The Descent',flock:'Clash Defiant',miller:'Final Battle of the Dark Wizards'};
  const key='mardita.music',a=new Audio();
  a.loop=true;a.preload='none';a.volume=.35;a.hidden=true;a.setAttribute('aria-hidden','true');a.dataset.marditaSoundtrack='';document.body.append(a);
  let enabled=false,scene='menu',unlocked=false,blocked=false,away=false,revision=0,pending=false;
  try{enabled=localStorage.getItem(key)==='on'}catch{}
  function publish(){refresh({enabled:enabled&&!blocked, title:titles[scene],blocked})}
  function sync(){
    if(!enabled||away||document.hidden){revision++;pending=false;a.pause();publish();return}
    if(!unlocked){publish();return}
    const src='/audio-test/'+sources[scene];
    if(a.getAttribute('src')!==src){revision++;pending=false;a.pause();a.src=src}
    if(pending||!a.paused){publish();return}
    const id=++revision;pending=true;
    a.play().then(()=>{if(id===revision){pending=false;blocked=false;publish()}}).catch(()=>{
      if(id===revision){pending=false;blocked=true;publish()}
    });
    publish()
  }
  function toggle(){enabled=blocked||!enabled;blocked=false;unlocked=true;try{localStorage.setItem(key,enabled?'on':'off')}catch{}sync()}
  function setScene(name){if(!Object.hasOwn(sources,name))name='menu';if(name===scene)return;scene=name;blocked=false;sync()}
  document.addEventListener('click',e=>{if(isToggle(e))return;if(enabled&&(!unlocked||blocked)){unlocked=true;blocked=false;sync()}},true);
  window.addEventListener('storage',e=>{if(e.key===key){enabled=e.newValue==='on';blocked=false;sync()}});
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pagehide',()=>{away=true;sync()});
  window.addEventListener('pageshow',()=>{away=false;sync()});
  return {toggle,setScene,refresh:publish};
}

const soundtrack=createSoundtrack(({enabled,title,blocked})=>{
  music.setAttribute('aria-pressed',String(enabled));
  music.title=(blocked?'Повторить запуск':enabled?'Выключить музыку':'Включить музыку')+' · '+title;
},e=>e.composedPath().includes(music));
music.onclick=soundtrack.toggle;
soundtrack.refresh();
document.addEventListener('visibilitychange',animate);

// Reuse the game session. Guests can only read the totals.
;(()=>{
 const main=document.querySelector('main[data-counter]')
 if(!main)return
 const bar=document.createElement('div')
 bar.style.cssText='font:500 clamp(12px,1.3vw,15px) system-ui;color:#e8c88e;margin:12px auto 0;line-height:1.55'
 bar.title='Аккаунты за минуту. Игроки в боях входят в общий онлайн. Гости не учитываются.'
 bar.setAttribute('role','status')
 main.append(bar)
 let pending=false
 async function readCounts(){
  if(document.hidden||pending)return
  pending=true
  try{
   const {data,error}=await client.rpc('mardita_activity',{activity:'online'}).abortSignal(AbortSignal.timeout(8000))
   if(error)throw error
   const {online,pve,raven,pvp}=data
   if(![online,pve,raven,pvp].every(v=>Number.isSafeInteger(v)&&v>=0))throw Error()
   bar.style.whiteSpace='pre-line'
   bar.textContent='В Гримуаре · '+online+'　 В боях · '+(pve+raven+pvp)+'\nPvE · '+pve+'　 Ворон · '+raven+'　 PvP · '+pvp
  }catch{bar.textContent='Онлайн временно недоступен'}
  finally{pending=false}
 }
 let client
 const vendor=document.createElement('script')
 vendor.src='/assets/vendor/supabase-2.120.1.js'
 vendor.onerror=()=>{bar.textContent='Онлайн временно недоступен'}
 vendor.onload=()=>{
  client=window.supabase.createClient(main.dataset.counter,main.dataset.publishable,{auth:{detectSessionInUrl:false}})
  readCounts()
  // Keep a 30-second heartbeat while the legacy counter uses a 60-second TTL.
  setInterval(readCounts,30000)
  document.addEventListener('visibilitychange',readCounts)
 }
 document.head.append(vendor)
})()
