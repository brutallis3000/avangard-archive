;(() => {
  // Presentation only. The server has already applied all rewards before reveal runs.
  const shopBase = shop
  shop = function () {
    return shopBase() + '<div class="packDemo"><button type="button" data-pack-demo>Посмотреть пример открытия</button><small>Без покупки и наград</small></div>'
  }
  ui.addEventListener('click', event => {
    if (event.target.closest('[data-pack-demo]')) openPack([25, 142, 175, 110, 24], 'preview', 2)
  })
  reveal = (ids, act, packId) => openPack(ids, act, packId)

  function openPack(ids, act, packId) {
    const demo = act === 'preview'
    const title = {loginPack:'За вход', pack:'Награда', landsPack:'Земли Мардиты', spellPack:'Заклинания'}[act]
      || catalog[packId]?.[0] || 'Лавка Ворона'
    const cover = ravenCover(catalog[packId] ? Number(packId) : 0)
    const gold = demo ? [] : ids.filter(id => s.shine?.includes(id))
    const actions = demo ? '' : [...new Set(ids.filter(divine))]
      .map(id => btn('patronPreview', 'Собрать колоду · ' + name(id), id, false, 'gold')).join('')
    const backs = ids.map((id,i) => {
      const [color, gem] = tiers[rarity(id)]
      const shine = gold.includes(id)
      return `<div class="packSlot" style="--deal:${i * 85}ms;--pos:${i-(ids.length-1)/2}" data-tone="${shine?'gold':color}">
        <button type="button" class="packBack" aria-label="Перевернуть карту ${i+1}"><span></span></button>
        <div class="packFront" hidden>
          ${tile(id, 'unseal')}
          <span class="packTier">${shine?'★ Золото · ':''}${gem} ${rarity(id)}</span>
        </div></div>`
    }).join('')
    show(`<section class="packTheatre" aria-label="Открытие набора">
      <div class="packOverline">${demo?'Пример · Без наград':act==='buy'&&s.packDust?'+30 пыли Мардиты':'Гримуар Мардиты'}</div>
      <h2>${esc(title)}</h2>
      <div class="packLive" aria-live="polite">${demo?'Карт в наборе':'Карты уже в альбоме'} · ${ids.length}</div>
      <div class="packStage">
        <button class="packCase" type="button" aria-label="Снять печать">
          <span class="packHalo"></span>
          <span class="packLeft">${cover}</span><span class="packRight">${cover}</span>
          <span class="packWax" aria-hidden="true">✦</span>
        </button>
        <div class="packSpread" hidden>${backs}</div>
      </div>
      <div class="packChoices">
        <button type="button" class="packBreak gold">Снять печать</button>
        <button type="button" class="packAll">Показать все</button>
        <div class="packDone" hidden>${actions}${btn('close','Готово','',false,'gold')}</div>
      </div>
    </section>`)
    const scene = dialog.querySelector('.packTheatre')
    const get = selector => scene.querySelector(selector)
    const pack = get('.packCase'), spread = get('.packSpread'), live = get('.packLive')
    const slots = [...spread.children]
    if (demo) {
      // The sample uses the same art, but never claims an account's foil reward.
      for (const card of scene.querySelectorAll('.tile.foil')) {
        card.classList.remove('foil')
        card.setAttribute('aria-label',card.getAttribute('aria-label').replace(' · Золото',''))
        const label = card.querySelector('.label small')
        if (label) label.textContent = label.textContent.replace('★ ','')
      }
    }
    get('.packBreak').focus({preventScroll:true})
    function deal() {
      if (!spread.hidden) return
      pack.disabled = true
      pack.setAttribute('aria-hidden','true')
      get('.packBreak').hidden = true
      scene.classList.add('dealt')
      spread.hidden = false
      live.textContent = 'Нажимай на карты, чтобы их перевернуть'
      get('.packBack').focus({preventScroll:true})
    }
    function flip(slot) {
      const back = slot.querySelector('.packBack')
      if (back.hidden) return
      back.hidden = true
      slot.querySelector('.packFront').hidden = false
      slot.classList.add('revealed')
    }
    function progress() {
      const firstLeft = get('.packBack:not([hidden])')
      const visible = slots.filter(slot => slot.classList.contains('revealed')).length
      if (firstLeft) {
        live.textContent = 'Открыто ' + visible + ' из ' + ids.length
        firstLeft.focus({preventScroll:true})
      } else {
        live.textContent = demo ? 'Нажми на карту для просмотра'
          : 'Карты в альбоме' + (gold.length ? ' · Золотых карт — ' + gold.length : '') + ' · Нажми на карту для просмотра'
        get('.packAll').hidden = true
        get('.packDone').hidden = false
        get('.packDone [data-a="close"]').focus({preventScroll:true})
      }
    }
    scene.addEventListener('click', event => {
      const target = event.target.closest('button')
      if (!target) return
      if (target === pack || target.matches('.packBreak')) return deal()
      if (target.matches('.packAll')) {
        scene.classList.add('packFast')
        deal()
        slots.forEach(flip)
        progress()
      }
      if (target.matches('.packBack')) {
        flip(target.closest('.packSlot'))
        progress()
      }
      if (target.matches('.tile')) {
        // Keep the pack mounted under the existing card-inspection dialog.
        event.stopPropagation()
        zoom(Number(target.dataset.x), true, false, false, [], turnDetail)
        turnDetail.querySelector('.close button').textContent = '← К набору'
      }
    })
  }
})()
