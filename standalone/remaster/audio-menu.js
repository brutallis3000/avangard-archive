;(() => {
  const key = 'mardita.music'
  music.addEventListener('click', () => {
    try { localStorage.setItem(key, enabled ? 'on' : 'off') } catch {}
  })
  window.addEventListener('storage', e => {
    if (e.key === key && e.newValue !== 'on' && enabled) { enabled = false; syncAudio() }
  })
  document.addEventListener('click', e => {
    if (audio || music.contains(e.target) || e.target.closest('a')) return
    try {
      if (localStorage.getItem(key) === 'on') { enabled = true; syncAudio() }
    } catch {}
  }, true)
})()
