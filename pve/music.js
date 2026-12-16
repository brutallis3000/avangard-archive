const music=(()=>{
 const tracks=['snow','siege'].map(name=>{
  const a=new Audio()
  a.preload='none';a.loop=true;a.src='/pve/music/'+name+'.mp3'
  a.volume=0;document.body.append(a)
  return a
 })
 let enabled=localStorage.getItem('chronicles.music')!=='off',started=false,index=0,frame,blocked=false
 function refresh(){
  const playing=enabled&&started&&!blocked
  const hint=playing?'Выключить музыку':'Включить музыку'
  sound.title=hint;sound.setAttribute('aria-label',hint);sound.setAttribute('aria-pressed',String(playing))
  sound.innerHTML=icon(playing?6:7)
  document.dispatchEvent(new CustomEvent('musicchange',{detail:{hint,enabled:playing,icon:sound.innerHTML}}))
 }
 function mix(){
  cancelAnimationFrame(frame)
  const target=enabled&&started&&!document.hidden?tracks[index]:null
  const initial=tracks.map(t=>t.volume),begin=performance.now()
  if(target&&target.paused)target.play().then(()=>{blocked=false;refresh()}).catch(e=>{
   if(e.name!=='AbortError'&&target===tracks[index]){blocked=true;refresh()}
  })
  function step(now){
   const f=Math.min(1,(now-begin)/(target?1400:260))
   tracks.forEach((t,i)=>{
    const goal=t===target ? .56 : 0
    t.volume=initial[i]+(goal-initial[i])*(.5-.5*Math.cos(Math.PI*f))
    if(f===1&&!goal)t.pause()
   })
   if(f<1)frame=requestAnimationFrame(step)
  }
  if(document.hidden){tracks.forEach(t=>{t.pause();t.volume=0});return}
  frame=requestAnimationFrame(step);refresh()
 }
 function toggle(){
  enabled=!enabled||!started||blocked
  started=true;blocked=false
  localStorage.setItem('chronicles.music',enabled?'on':'off');mix()
 }
 function scene(name){
  const next=Number(name==='battle')
  if(next!==index){index=next;mix()}
 }
 function unlock(e){
  if(e.composedPath().some(el=>el===sound||el.dataset?.a==='music'))return
  if(enabled&&(!started||blocked)){started=true;blocked=false;mix()}
 }
 document.addEventListener('click',unlock,true)
 document.addEventListener('visibilitychange',mix)
 window.addEventListener('pagehide',()=>tracks.forEach(t=>t.pause()))
 window.addEventListener('pageshow',mix)
 return {toggle,refresh,scene}
})()
