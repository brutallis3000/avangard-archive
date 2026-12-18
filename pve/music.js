const music=(()=>{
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
    const src='https://grimoireofmardita.com/audio-test/'+sources[scene];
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

 const soundButton=document.getElementById('sound');
 const player=createSoundtrack(({enabled,title,blocked})=>{
   const hint=(blocked?'Повторить запуск':enabled?'Выключить музыку':'Включить музыку')+' · '+title;
   soundButton.title=hint;soundButton.setAttribute('aria-label',hint);soundButton.setAttribute('aria-pressed',String(enabled));
   soundButton.innerHTML='<svg width="32" height="32" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+(enabled?'M6 16H12L23 7V33L12 24H6ZM28 14Q34 20 28 26M32 9Q42 20 32 31':'M6 16H12L23 7V33L12 24H6ZM27 15L37 25M27 25L37 15')+'"/></svg>';
   document.dispatchEvent(new CustomEvent('musicchange',{detail:{hint,enabled,icon:soundButton.innerHTML}}));
 },e=>e.composedPath().some(el=>el===soundButton||el.dataset?.a==='music'));
 function scene(name){player.setScene(name==='battle'?(g?.k===3?'miller':'battle'):'menu')}
 return {toggle:player.toggle,refresh:player.refresh,scene};
})()
