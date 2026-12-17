// Adapt the rendered board, never the deck, rules, RPCs or opponent state.
function createMarditaBoard({section,ui,dialog,dismiss,show,btn,marks,mineSide,getFaces,getFace,getBattle,s,campaign}) {
  const path = {
    columns:'M3 4h18v16H3zM12 4v16M3 9.5h18M3 14.5h18',
    rows:'M3 3h18v18H3zM3 6h18M3 9h18M3 12h18M3 15h18M3 18h18',
    menu:'M3 5h18M3 12h18M3 19h18',
    swords:'M5 3l2 1 11 12-2 2L4 7 3 3zm9 16 5-5m-2 3 4 4M14 9l4-5 3-1-1 4-4 4M9 14l-3 3m-2-3 6 6m-4-3-4 5',
    bow:'M4 3c12 2 15 8 17 17L4 3Zm1 16L20 4m-5 0h5v5M4 16v4h4',
    tower:'M5 3h3v3h3V3h2v3h3V3h3v6l-2 2 1 8 2 2H4l2-2 1-8-2-2zm2 8h10m-5 10v-6',
    log:'M6 4h13a2 2 0 0 1 2 2v3h-4M7 4a2 2 0 0 0-2 2v12m12 0V6a2 2 0 0 1 2-2M3 16h10v2a2 2 0 0 0 4 0M3 16v2a2 2 0 0 0 2 2h10M8 8h6m-6 4h4',
    quests:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8 11l3 3 5-6',
    expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
    leave:'M14 3H4v18h10M9 12h12l-4-4m4 4-4 4'
  }
  const glyph = key => '<svg viewBox="0 0 24 24" class="rmGlyph" aria-hidden="true"><path d="'+path[key]+'"/></svg>'
  // Both arrangements use the same six drop targets and the same order in the DOM.
  const touch=matchMedia('(pointer:coarse) and (hover:none)').matches
  const layoutKey=touch?'mardita.board.layout':'mardita.board.desktopLayout'
  let paired=touch
  try {
    const saved=localStorage.getItem(layoutKey)
    if(saved)paired=saved==='columns'
  } catch {}
  function layout(board,tools){
    const switcher=document.createElement('button')
    switcher.type='button'
    switcher.className='rmLayout'
    function sync(){
      board.classList.toggle('rmPaired',paired)
      switcher.title=paired?'Показать ряды друг под другом':'Показать ряды рядом · крупные карты'
      switcher.setAttribute('aria-label',switcher.title)
      switcher.innerHTML=glyph(paired?'rows':'columns')
    }
    switcher.onclick=()=>{
      dismiss()
      paired=!paired
      try { localStorage.setItem(layoutKey,paired?'columns':'rows') } catch {}
      sync()
    }
    sync()
    tools.prepend(switcher)
  }
  // Keep the native fullscreen action separate from the always-on viewport layout.
  const fullElement=()=>document.fullscreenElement||document.webkitFullscreenElement
  function syncScreen(){
    const b=ui.querySelector('[data-a=expand]')
    if(!b)return
    b.hidden=false
    b.title=fullElement()?'Свернуть':'На весь экран'
    b.setAttribute('aria-label',b.title)
    b.setAttribute('aria-pressed',String(!!fullElement()))
  }
  document.addEventListener('fullscreenchange',syncScreen)
  document.addEventListener('webkitfullscreenchange',syncScreen)
  async function expand(){
    dismiss()
    const html=document.documentElement
    try {
      if(fullElement()){
        await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
      }else if(document.fullscreenEnabled!==false&&html.requestFullscreen){
        await html.requestFullscreen({navigationUI:'hide'})
      }else if(document.webkitFullscreenEnabled!==false&&html.webkitRequestFullscreen){
        await html.webkitRequestFullscreen()
      }else throw Error()
    } catch {
      const installed=matchMedia('(display-mode: standalone)').matches||navigator.standalone
      show('<h2>Полный экран</h2><p>'+(installed?'Игра уже запущена с домашнего экрана.':'Браузер не разрешил скрыть панели. На iPhone открой сайт в Safari, нажми «Поделиться» → «На экран Домой» и запусти игру с иконки. На Android выбери «Установить приложение» в меню браузера, если этот пункт доступен.')+'</p>'+btn('close','К матчу'))
    }
    syncScreen()
  }
  const portraits={easy:'/static/av/eric-158.jpg',veteran:'/cards/paintings/missions/110.webp',raven:'/static/av/0a51044de03f1f3c59c7.jpg',flock:'/static/av/0a51044de03f1f3c59c7.jpg'}
  function crest(bar,foe,g){
    const skin=bar.querySelector('.matchBadge')
    const pic=campaign?campaign.portrait(foe,g):foe?(portraits[g.level]||'/cards/paintings/v1/112.webp'):'/cards/paintings/v1/114.webp'
    if(!skin){
      const image=document.createElement('span')
      image.className='rmFace'
      const img=document.createElement("img");img.alt="";img.src=pic;image.append(img)
      bar.prepend(image)
    }else{
      const label=skin.querySelector('strong')
      // The shared client uses "Ты" here. Only the local player gets the selected hero's name.
      if(!foe){
        const character=getFaces()[getFace()]?.name || s.hall?.self?.name
        if(character){
          label.textContent=(s.hall?.self?.skin?.[3]?'♛ ':'')+character
          skin.setAttribute('aria-label','Рассмотреть портрет · '+character)
        }
      }
      skin.title=label.textContent
      skin.classList.toggle('rmLong',label.textContent.length>12)
    }
    const mine=mineSide(g), side=foe?1-mine:mine
    bar.classList.add(foe?'rmEnemy':'rmMe')
    bar.classList.toggle('rmTurn',!g.done&&!g.preparing&&g.turn===(side?g.b:g.a))
    const info=bar.querySelector(':scope>small')
    const won=side?g.wb:g.wa
    const diamonds=document.createElement('span')
    diamonds.className='rmGems'
    diamonds.setAttribute('aria-label','Выиграно раундов: '+won)
    diamonds.innerHTML=[1,2].map(n=>'<i class="'+(won>=n?'won':'')+'"></i>').join('')
    info.before(diamonds)
    info.textContent=info.textContent.replace(/^[◇◆]+\s*/,'')
    if(g.pass[side])info.classList.add('rmPassed')
    const power=bar.querySelector(':scope>b')
    power.title='Общая сила'
    const initiative=power.querySelector('small')
    if(initiative){initiative.title='Бонус инициативы включён в общую силу';bar.append(initiative)}
  }
  function sections(){
    dismiss()
    show('<h2>Разделы Гримуара</h2><p>Партия продолжится. Чтобы вернуться за стол, выбери «К матчу».</p><div class="rmSections"></div>')
    const list=dialog.querySelector('.rmSections')
    for(const tab of ui.querySelectorAll('.tabs [data-a="page"]')){
      if(tab.dataset.x!=='Дуэль')list.append(tab.cloneNode(true))
    }
    list.addEventListener('click',e=>{if(e.target.closest('[data-a="page"]'))dialog.close()})
  }
  function render(){
    const board=ui.querySelector(':scope>.arena'),g=getBattle()
    const active=!!board&&!!g
    section.classList.toggle('rm-battle',active)
    ui.classList.toggle('rmTable',active)
    ui.classList.toggle('rmFinished',active&&!!g.done)
    if(!active)return
    const [scene,focus]=campaign?([[279,57],[269,56],[266,47],[283,45]][g.k]||[283,45]):['raven','flock'].includes(g.level)?[281,36]:g.level?[273,50]:[272,62]
    ui.style.setProperty('--battleScene','url("/pve/scenes/IMG_'+String(scene).padStart(4,'0')+'.jpeg")')
    ui.style.setProperty('--battleFocus',focus+'%')
    if(g.done){
      const results=ui.querySelector('.results')
      const notices=ui.querySelectorAll(':scope>.notice')
      if(s.guest&&notices.length)notices[notices.length-1].textContent='Гостевая партия · без наград'
      results.append(...notices)
    }
    const tools=ui.querySelector('.matchActions')
    if(!g.preparing||g.done)layout(board,tools)
    for(const [action,icon] of Object.entries({turnLog:'log',during:campaign?'log':'quests',expand:'expand',stop:'leave',quit:'leave'})){
      const button=tools.querySelector('[data-a="'+action+'"]')
      if(!button)continue
      const title=button.title||button.textContent
      button.setAttribute('aria-label',title)
      button.title=title
      button.textContent=''
      button.insertAdjacentHTML('beforeend',glyph(icon))
      if(icon==='leave'||icon==='log'){
        const caption=document.createElement('span')
        caption.textContent=icon==='log'?'Ходы':title
        button.append(caption)
      }
    }
    syncScreen()
    const heading=ui.querySelector('.match>h2')
    if(g.done)heading.insertAdjacentHTML('afterbegin',glyph('swords'))
    else {
      const open=document.createElement('button')
      open.className='rmMenu'
      open.title='Разделы Гримуара'
      open.setAttribute('aria-label',open.title)
      open.innerHTML=glyph('menu')
      open.onclick=campaign?campaign.conditions:sections
      if(campaign){open.title="Осложнения и усиления";open.setAttribute("aria-label",open.title);open.innerHTML=glyph("quests")}
      heading.prepend(open)
    }
    ui.querySelector('.match>b').setAttribute('role','status')
    crest(board.querySelector('.score:first-child'),true,g)
    crest(board.querySelector('.score:last-child'),false,g)
    board.querySelectorAll('.rank').forEach((el,k)=>{
      const r=[2,1,0,0,1,2][k]
      const count=el.querySelector('.units').childElementCount
      el.style.setProperty('--lane',r+1)
      el.style.setProperty('--occupants',count)
      el.style.setProperty('--half-count',Math.max(1,Math.ceil(count/2)))
      el.style.setProperty('--half-next',Math.ceil((count+1)/2))
      const title=el.querySelector('small')
      const original=title.firstChild
      const label=document.createElement('span')
      label.textContent=original.textContent.slice(2)
      original.replaceWith(label)
      title.insertAdjacentHTML('afterbegin',glyph(['swords','bow','tower'][r]))
      el.setAttribute('aria-label',(k<3?'Соперник':'Ты')+' · '+marks[r].slice(2))
    })
    if(g.preparing&&!g.done){
      const intro=document.createElement('div')
      intro.className='rmIntro'
      intro.innerHTML='<div class="rmInsignia">✦</div><strong>Подготовка к бою</strong><span>Раунд '+(g.rounds.length+1)+' из 3</span>'
      board.append(intro)
    }
    // Move the existing button, so its click handler and disabled state survive.
    const pass=ui.querySelector('.palm [data-a=pass]')
    if(pass)board.querySelector('.rmMe').append(pass)
    const backs=board.querySelector('.backs')
    if(backs&&!board.classList.contains('preparing')){
      const foe=1-mineSide(g)
      const n=g.bot?(g.foeSize??g.foe.length):g.sizes[foe]
      const count=document.createElement('b')
      count.className='rmFoeCount'
      count.textContent=n
      count.setAttribute('aria-hidden','true')
      backs.append(count)
      if(!g.pass[foe])board.querySelector('.rmEnemy>small').hidden=true
    }
    if(backs)backs.querySelectorAll('.foeSleeve,.backs>span').forEach((el,i,all)=>{
      const offset=i-(all.length-1)/2
      el.style.setProperty('--tilt',offset*3+'deg')
      el.style.setProperty('--fall',offset**2*.55+'%')
    })
  }
  return {render,expand}
}
