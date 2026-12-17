;(() => {
  // Project only the inner artwork. The button, its hit area, drag coordinates
  // and the anchor used by the existing enlarged preview stay unchanged.
  const fine = matchMedia('(any-hover: hover) and (any-pointer: fine) and (prefers-reduced-motion: no-preference)')
  let active, x, y, frame
  function leave() {
    if (!active) return
    cancelAnimationFrame(frame)
    frame = 0
    active.removeAttribute('data-rm-light')
    for (const prop of ['--rm-x','--rm-y']) active.style.removeProperty(prop)
    active = null
  }
  function position() {
    frame = 0
    if (!active?.isConnected) return leave()
    const {left, top, width, height} = active.getBoundingClientRect()
    if (!width || !height) return leave()
    const norm = n => Math.min(1, Math.max(-1, n * 2 - 1)).toFixed(3)
    active.style.setProperty('--rm-x', norm((x-left) / width))
    active.style.setProperty('--rm-y', norm((y-top) / height))
    active.setAttribute('data-rm-light', '')
  }
  function follow(e) {
    if (e.pointerType === 'touch' || e.buttons || !fine.matches) return leave()
    const tile = e.target.closest?.('button.tile[data-rarity][data-a]:not(.floatingCard,.lifted,:disabled)')
    if (tile !== active) leave()
    if (!tile) return
    active = tile
    x = e.clientX
    y = e.clientY
    if (!frame) frame = requestAnimationFrame(position)
  }
  root.addEventListener('pointermove', follow, {passive:true})
  root.addEventListener('pointerout', e => {
    if (active && !active.contains(e.relatedTarget)) leave()
  }, {passive:true})
  // Clear inline light position before the engine clones a dragging card.
  for (const event of ['pointerdown','pointercancel','scroll']) {
    root.addEventListener(event, leave, {capture:true, passive:true})
  }
  window.addEventListener('blur', leave)
  fine.addEventListener?.('change', leave)
})()
