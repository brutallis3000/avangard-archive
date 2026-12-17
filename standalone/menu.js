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

// Four eight-beat phrases. Sustained fifths under a plucked, bell-like melody.
const score=[
  [38,57,62,65,69,67,65,64,57],
  [34,58,62,65,69,70,69,65,62],
  [41,57,60,65,67,69,65,60,57],
  [36,55,60,64,67,65,64,60,57],
  [38,57,62,69,74,72,69,65,64],
  [31,55,58,62,67,69,70,67,62],
  [34,53,58,62,65,64,62,58,53],
  [33,52,57,61,64,67,64,61,57]
]
let audio,master,echo,next,beat=0,timer,enabled=false
function note(key,t,duration,volume,pad){
  const envelope=audio.createGain()
  envelope.connect(master)
  if(!pad)envelope.connect(echo)
  envelope.gain.setValueAtTime(0,t)
  envelope.gain.linearRampToValueAtTime(volume,t+(pad?1.2:.025))
  envelope.gain.exponentialRampToValueAtTime(.0001,t+duration)
  for(const [ratio,level] of pad?[[1,1],[1.004,.55],[2,.24]]:[[1,1],[2,.24],[3.01,.09]]){
    const tone=audio.createOscillator(),gain=audio.createGain()
    gain.gain.value=level
    tone.frequency.value=440*2**((key-69)/12)*ratio
    tone.connect(gain).connect(envelope)
    tone.start(t)
    tone.stop(t+duration)
  }
}
function schedule(){
  while(next<audio.currentTime+.35){
    const bar=score[Math.floor(beat/8)%score.length],i=beat%8
    if(!i){
      note(bar[0],next,10,.23,true)
      note(bar[0]+7,next,9,.11,true)
      note(bar[0]+12,next,9,.09,true)
    }
    note(bar[i+1],next,3,i%4===0?.19:.115,false)
    next+=.8
    beat++
  }
}
async function syncAudio(){
  clearInterval(timer)
  try{
    if(enabled&&!document.hidden){
      if(!audio){
        audio=new AudioContext()
        master=audio.createGain()
        master.gain.value=.45
        master.connect(audio.destination)
        echo=audio.createDelay()
        echo.delayTime.value=.6
        const feed=audio.createGain()
        feed.gain.value=.32
        echo.connect(feed).connect(echo)
        feed.connect(master)
        next=audio.currentTime+.05
      }
      await audio.resume()
      if(enabled&&!document.hidden){schedule();timer=setInterval(schedule,140)}
    }else if(audio)await audio.suspend()
  }catch{enabled=false;music.querySelector('span').textContent='Звук недоступен'}
  music.setAttribute('aria-pressed',String(enabled))
  music.title=enabled?'Выключить музыку':'Включить музыку'
}
music.onclick=()=>{enabled=!enabled;syncAudio()}
document.addEventListener('visibilitychange',()=>{animate();syncAudio()})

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
  setInterval(readCounts,20000)
  document.addEventListener('visibilitychange',readCounts)
 }
 document.head.append(vendor)
})()
