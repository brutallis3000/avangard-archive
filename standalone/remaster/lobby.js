;(() => {
  // Reskin existing controls in place, keeping the game's delegated event handlers.
  const paths = {
    'Альбом':'M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3z M12 6v15M6 8h3m-3 4h3m6-4h3m-3 4h3',
    'Колода':'M8 3h12v17H8z M5 5 2 7l3 15 11-2 M14 7l3 4-3 4-3-4z',
    'Дуэль':'m7 16 6-7 6-6h2v3L9 18m-4-4 5 6m-6 0 3-3M9 12 3 6V3h2l6 6m2 6 4 4m-2-6 4 4m-5 3 5-6m-2 3 4 4',
    'Поручения':'M5 4h14l-2 15H5a2 2 0 1 1 0-4h12M5 4v11m14-11a2 2 0 0 1 2 2v3h-2M9 8h6m-6 3h4',
    'Кузница':'M2 7h6v2h5V7h9l-3 5-4 1v2l4 4H6l4-4v-2l-5-2z M5 3l2 2m4-3v3m6-2-2 2',
    'Магазин':'M3 9h18l-3-5H6z M3 9q0 6 5 2 4 4 8 0 5 4 5-2M5 12v8h14v-8m-9 8v-5h4v5',
    'Аукцион':'M12 3v17m-4 0h8M3 7l9-2 9 2M5 7l-4 8q4 4 8 0zM19 7l-4 8q4 4 8 0z',
    'История':'M4 10a8 8 0 1 1 1 7M4 5v5h5m3-3v6l4 2',
    'Достижения':'M7 3h10v5q0 5-5 7-5-2-5-7zM7 6H3q0 6 5 6m9-6h4q0 6-5 6m-4 3v5m-4 1h8',
    'Доска розыска':'M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0m8-11v6m0 10v6M1 12h6m10 0h6M10 12a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
    'Персонализация':'M4 21q0-6 5-8l3 2 3-2q5 2 5 8zM8 6a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    'Хроники':'M3 5h9v16H3zM6 2h13v13h-4M7 9h1m-1 4h1m10-4 2 3 2-3'
  }
  const icon = key => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'
  const el = (tag, cls) => Object.assign(document.createElement(tag),{className:cls})
  let lastMode='', navOffset=0, deckOpen=false
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  // Keep the host elements themselves, including the account callback and its auth subscription.
  const hostFooter=document.querySelector('body > footer')
  const menu=hostFooter.querySelector('a'), accountButton=hostFooter.querySelector('#account')
  const tools=el('nav','rm-tools')
  tools.style.flexWrap='wrap'
  const council=el('a','rm-menu-link rm-council-link')
  council.href='/feedback/'
  council.textContent='Совет игроков'
  tools.setAttribute('aria-label','Меню и аккаунт')
  const extras=el('details','rm-extras'), summary=el('summary','')
  const sound=el('span','rm-sound')
  sound.dataset.gmSound=''
  tools.append(extras,sound)
  menu.className='rm-menu-link'
  extras.addEventListener('keydown',e=>{
    if(e.key==='Escape'){extras.open=false;summary.focus()}
  })
  document.addEventListener('pointerdown',e=>{
    if(extras.open&&!e.composedPath().includes(extras))extras.open=false
  })
  extras.addEventListener('focusout',e=>{
    if(e.relatedTarget&&!extras.contains(e.relatedTarget))extras.open=false
  })
  function toolbar(banner,status,release){
    if(!status)return
    const login=banner.querySelector('.packActions [data-a="login"]')
    if(login)login.closest('.line').remove()
    status.querySelector('[data-a="login"]')?.remove()
    if(status.querySelector('.gmSound'))sound.append(status.querySelector('.gmSound'))
    accountButton.classList.toggle('gold',!!s.guest)
    if(release)status.append(release)
    const identity=s.guest?'Гость':'Игрок №'+s.me
    const label=el('span','')
    label.textContent=s.guest?'Гость':'№'+s.me
    summary.replaceChildren(label)
    if(!s.guest)label.className='rm-player-id'
    summary.classList.toggle('rm-new',!!release?.textContent.includes('●'))
    summary.title='Правила, награды и обновления'
    summary.setAttribute('aria-label',identity+' · Правила, награды и обновления')
    extras.open=false
    extras.replaceChildren(summary,status)
    for(const entry of ui.querySelectorAll(':scope > details.rules')){
      const recent=entry.querySelector('summary')?.textContent==='Последние награды'
      if(!recent&&entry!==ui.querySelector(':scope > details.rules'))continue
      entry.classList.add('rm-handbook')
      const button=el('button',recent?'rm-rewards':'rm-rules')
      button.textContent=recent?'Последние награды':'Правила'
      button.onclick=()=>{
        entry.open=true
        entry.scrollIntoView({block:'start'})
        entry.querySelector('summary').focus({preventScroll:true})
      }
      status.querySelector('button[data-a=read]')?.before(button)
    }
    status.onclick=event=>{
      if(event.target.closest('.releaseButton'))summary.classList.remove('rm-new')
      if(event.target.closest('button'))extras.open=false
    }
    tools.append(menu,accountButton,council)
    hostFooter.style.display='none'
    banner.append(tools)
  }
  function header(banner, tabs){
    const title=banner.querySelector('h1'), meta=banner.querySelector(':scope > small')
    const status=ui.querySelector('.status'), release=banner.querySelector('.releaseButton')
    const home=el('a','rm-home')
    home.href='/'
    home.title='Главное меню'
    home.innerHTML='<img src="/book.svg" width="38" height="38" alt="">Гримуар Мардиты'
    title.replaceChildren(home)
    meta?.remove()
    const counts=banner.querySelector('.line > span')
    if(counts){counts.title='Коллекция и золотые карты';title.append(counts)}
    toolbar(banner,status,release)
    const campaign=ui.querySelector(':scope > [data-a="chronicles"]')
    if(campaign){
      campaign.removeAttribute('style')
      campaign.className=''
      campaign.title='Хроники Авангарда · Охотник и добыча'
      campaign.innerHTML=icon('Хроники')+'Хроники'
    }
    const duel=tabs.querySelector('[data-x="Дуэль"]')
    if(duel&&(bot||s.battle)?.b)duel.textContent='К матчу'
    if(duel)tabs.prepend(duel)
    if(campaign&&duel)duel.after(campaign)
    tabs.setAttribute('role','navigation')
    tabs.setAttribute('aria-label','Разделы Гримуара')
    for(const item of tabs.querySelectorAll('button[data-x]')){
      if(paths[item.dataset.x])item.insertAdjacentHTML('afterbegin',icon(item.dataset.x))
      if(item.classList.contains('active'))item.setAttribute('aria-current','page')
    }
    const rail=el('div','rm-rail')
    tabs.before(rail)
    const arrows=[-1,1].map(step=>{
      const arrow=el('button','rm-scroll')
      arrow.type='button'
      arrow.setAttribute('aria-label',step===1?'Следующие разделы':'Предыдущие разделы')
      arrow.innerHTML='<svg aria-hidden="true" viewBox="0 0 16 24"><path d="M4 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2"/></svg>'
      arrow.onclick=()=>tabs.scrollBy({left:step*tabs.clientWidth*.8,behavior:motion.matches?'instant':'smooth'})
      return arrow
    })
    rail.append(arrows[0],tabs,arrows[1])
    const updateOverflow=()=>{
      rail.classList.toggle('rm-scrollable',tabs.scrollWidth>rail.clientWidth+1)
      arrows[0].disabled=tabs.scrollLeft<=1
      arrows[1].disabled=tabs.scrollLeft+tabs.clientWidth>=tabs.scrollWidth-1
    }
    updateOverflow()
    tabs.addEventListener('scroll',()=>{navOffset=tabs.scrollLeft;updateOverflow()},{passive:true})
    if(tabs.scrollWidth>tabs.clientWidth){
      const active=tabs.querySelector('.active')
      tabs.scrollLeft=navOffset
      if(active){
        const {left,right}=active.getBoundingClientRect(), box=tabs.getBoundingClientRect()
        if(left<box.left||right>box.right)tabs.scrollLeft+=left-box.left-(box.width-active.offsetWidth)/2
      }
      updateOverflow()
    }
  }

  window.addEventListener('resize',()=>{
    const rail=ui.querySelector('.rm-rail'), tabs=rail?.querySelector('.tabs')
    if(!tabs)return
    rail.classList.remove('rm-scrollable')
    tabs.dispatchEvent(new Event('scroll'))
  })

  function arena(){
    const choices=ui.querySelector(':scope > .training'), slots=ui.querySelector(':scope > .deckSlots')
    const online=ui.querySelector(':scope > [data-online]')
    if(online&&slots){
      const last=choices||slots
      const note=last.nextElementSibling
      ;(note?.matches('p')?note:last).after(online)
    }
    if(!choices||!slots)return
    const botTitle=choices.previousElementSibling, pvpTitle=ui.querySelector(':scope > h3')
    if(!pvpTitle||botTitle===pvpTitle)return
    const pick=el('details','rm-pick'), summary=el('summary','')
    const title=slots.previousElementSibling
    summary.innerHTML=icon('Колода')+'<span>Колода</span><strong></strong>'
    summary.querySelector('strong').textContent=slots.querySelector('.equipped strong')?.textContent||'Выбрать'
    pick.append(summary)
    slots.before(pick)
    pick.append(slots)
    pick.open=deckOpen
    summary.addEventListener('click',()=>{deckOpen=!pick.open})
    title?.classList.add('rm-title')
    if(title?.querySelector('[data-a="read"]'))title.querySelector('[data-a="read"]').remove()
    const arena=el('section','rm-arena'), pvp=el('section','rm-pvp'), practice=el('section','rm-practice')
    pvpTitle.before(arena)
    arena.append(pvp,practice)
    const controls=pvpTitle.nextElementSibling
    pvp.append(pvpTitle,controls)
    // Keep live challenge notices and join buttons visible, even with no open tables.
    while(arena.nextElementSibling&&arena.nextElementSibling!==botTitle){
      const row=arena.nextElementSibling
      if(row.matches('.box'))break
      pvp.append(row)
    }
    practice.append(botTitle,choices)
    choices.querySelectorAll('button').forEach((choice,i)=>{
      const marks=el('i','rm-stars')
      marks.setAttribute('aria-hidden','true')
      marks.textContent='◆'.repeat(i+1)
      choice.querySelector('b')?.append(marks)
      if(s.guest)choice.querySelector('small')?.remove()
    })
    if(s.guest){
      const note=arena.nextElementSibling
      if(!s.recent?.length&&note?.nextElementSibling?.querySelector('[data-x="История"]'))note.nextElementSibling.remove()
      if(note?.matches('p'))note.textContent='В гостевом режиме можно тренироваться с ботами. Чтобы получать награды, войди до начала матча.'
    }
  }

  function decorate(){
    const active=mode==='Дуэль'&&(bot||s.battle)?.b
    ui.classList.toggle('rm-lobby',!active)
    if(active){lastMode='';return}
    const banner=ui.querySelector(':scope > .banner'),tabs=ui.querySelector(':scope > .tabs')
    if(!banner||!tabs||banner.querySelector('.rm-home'))return
    const changed=lastMode!==mode
    if(changed)deckOpen=false
    const [scene,focus]=({"Дуэль": [274, 73], "Альбом": [284, 55], "Колода": [4831, 56], "Поручения": [282, 22], "Кузница": [4830, 57], "Магазин": [275, 65], "Аукцион": [280, 50], "История": [270, 50], "Достижения": [271, 42], "Доска розыска": [277, 55], "Персонализация": [267, 40]})[mode]||[274,50]
    section.style.setProperty('--lobbyScene','url("/pve/scenes/IMG_'+String(scene).padStart(4,'0')+'.jpeg")')
    section.style.setProperty('--lobbyFocus',focus+'%')
    header(banner,tabs)
    if(mode==='Дуэль')arena()
    ui.querySelector(':scope > footer')?.remove()
    if(changed&&!motion.matches){
      for(const node of ui.querySelectorAll(':scope > :is(.rm-arena,.shop,.deckSlots,.quests,.honBook,#albumCards,.grid,.finder,#smithResults)')){
        node.animate([{opacity:.45,translate:'0 7px'},{opacity:1,translate:'0 0'}],{duration:270,easing:'ease-out'})
      }
    }
    lastMode=mode
  }
  new MutationObserver(list=>{
    if(list.some(change=>[...change.addedNodes].some(n=>n.classList?.contains('banner'))))decorate()
  }).observe(ui,{childList:true})
  decorate()
})()
