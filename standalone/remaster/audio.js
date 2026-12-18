;(() => {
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

  const button=document.createElement('button');
  button.type='button';button.className='gmSound';button.setAttribute('aria-label','Музыка');
  button.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/><path class="off" d="m17 10 5 5m0-5-5 5"/><path class="on" d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>';
  const player=createSoundtrack(({enabled,title,blocked})=>{
    button.setAttribute('aria-pressed',String(enabled));
    button.title=(blocked?'Повторить запуск':enabled?'Выключить музыку':'Включить музыку')+' · '+title;
  },e=>e.composedPath().includes(button));
  function mount(){
    const host=ui.querySelector('.matchActions')||ui.querySelector('[data-gm-sound]')||ui.querySelector('.line.status');
    if(host&&!host.contains(button))host.insertBefore(button,host.classList.contains('status')?host.querySelector('[data-a="read"]'):host.firstChild);
    const battle=bot||s.battle;
    player.setScene(ui.querySelector('.match')?(battle?.level==='flock'?'flock':'battle'):'menu');
  }
  button.addEventListener('click',player.toggle);
  player.refresh();mount();new MutationObserver(mount).observe(ui,{childList:true});
})()
