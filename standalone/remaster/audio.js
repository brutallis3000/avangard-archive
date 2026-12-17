;(() => {
  // Scores use scale degrees in D minor. Each measure has eight subdivisions.
  const scale = [0, 2, 3, 5, 7, 8, 10]
  const pitch = n => 38 + 12 * Math.floor(n / 7) + scale[n % 7]
  const scores = {
    // tempo, chord roots, upper voice (a dash is a rest), timbre
    'Альбом':          [68, '0253', '02476-42', 'glass'],
    'Колода':          [84, '0634', '0242-547', 'lute'],
    'Дуэль':           [73, '0564', '047-42-0', 'horn'],
    'Поручения':       [76, '0356', '0427-542', 'lute'],
    'Кузница':         [86, '0306', '04-20-42', 'iron'],
    'Магазин':         [93, '2653', '02474792', 'glass'],
    'Аукцион':         [91, '5034', '20-47-54', 'lute'],
    'История':         [57, '0352', '4--257--', 'choir'],
    'Достижения':      [70, '2635', '027-94-7', 'horn'],
    'Доска розыска':   [89, '0654', '040-7524', 'iron'],
    'Персонализация':  [64, '5326', '7-427-90', 'glass'],
    battle:             [99, '00560354', '0-42-040', 'iron']
  }
  const voices = {
    glass: [[1,1],[2.003,.22],[3.99,.1]],
    lute: [[1,1],[2,.45],[3,.19],[4,.08]],
    iron: [[1,1],[1.999,.25],[3.01,.22],[5.3,.04]],
    choir: [[1,1],[1.005,.42],[2,.32]],
    horn: [[1,1],[2,.43],[3,.28],[4,.11]],
    low: [[1,1],[.996,.45],[2,.35],[3,.09]]
  }

  const key = 'mardita.music'
  let enabled = false
  try { enabled = localStorage.getItem(key) === 'on' } catch {}
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'gmSound'
  button.setAttribute('aria-label', 'Музыка')
  button.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3z"/><path class="off" d="m17 10 5 5m0-5-5 5"/><path class="on" d="M16 8q4 4 0 8m3-11q7 7 0 14"/></svg>'

  let audio, master, scene, track, timer, tick, next, paused = false
  const playing = () => enabled && !paused && !document.hidden
  function reflect() {
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? 'Выключить музыку' : 'Включить музыку'
  }
  function note(degree, start, duration, attack, level, voice) {
    const env = audio.createGain()
    env.connect(track)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + attack)
    env.gain.exponentialRampToValueAtTime(.0001, start + duration)
    const hz = 440 * 2 ** ((pitch(degree) - 69) / 12)
    for (const [ratio, weight] of voices[voice]) {
      const oscillator = audio.createOscillator(), gain = audio.createGain()
      gain.gain.value = weight
      oscillator.frequency.value = hz * ratio
      oscillator.connect(gain).connect(env)
      oscillator.start(start)
      oscillator.stop(start + duration)
    }
  }

  function schedule() {
    const [bpm, bass, motif, voice] = scores[scene]
    const step = 30 / bpm
    // Avoid replaying an entire backlog if rendering briefly blocked the event loop.
    if (next < audio.currentTime) next = audio.currentTime + .025
    while (next < audio.currentTime + .28) {
      const pos = tick % 8, bar = Math.floor(tick / 8)
      const rootDegree = Number(bass[bar % bass.length])
      if (pos === 0) {
        note(rootDegree, next, 11*step, .7, .23, 'low')
        note(rootDegree + 4, next, 10*step, .9, .11, 'choir')
      }
      if (voice === 'iron' && pos % 2 === 0) {
        note(rootDegree + (pos === 6 ? 4 : 0), next, step * 1.6, .015, .18, 'lute')
      }
      const degree = Number(motif[pos])
      if (Number.isFinite(degree)) {
        const long = voice === 'choir' || voice === 'horn'
        const high = rootDegree + degree < 8 && (voice === 'glass' || (bar % 4 === 2 && pos > 3))
        note(rootDegree + degree + (high ? 14 : 7), next,
          step * (long ? 6 : 4), long ? .25 : .018, pos % 4 ? .095 : .14, voice)
      }
      next += step
      tick++
    }
  }
  function changeTrack() {
    clearInterval(timer)
    const t = audio.currentTime
    if (track) track.gain.setTargetAtTime(0, t, .075)
    track = audio.createGain()
    track.connect(master)
    track.gain.setValueAtTime(0, t)
    track.gain.linearRampToValueAtTime(1, t + .45)
    tick = 0
    next = t + .05
  }
  function sync() {
    clearInterval(timer)
    if (!playing()) {
      if (audio && audio.state === 'running') audio.suspend().catch(() => {})
      return
    }
    try {
      if (!audio) {
        audio = new AudioContext()
        master = audio.createGain()
        master.gain.value = .39
        master.connect(audio.destination)
        changeTrack()
      }
      audio.resume().then(() => {
        if (!playing()) return sync()
        clearInterval(timer)
        schedule()
        timer = setInterval(schedule, 120)
      }).catch(failed)
    } catch { failed() }
  }
  function failed() {
    enabled = false
    reflect()
    sync()
    button.title = 'Звук недоступен. Попробовать ещё раз'
  }
  function mount() {
    const host = ui.querySelector('.matchActions') || ui.querySelector('[data-gm-sound]') || ui.querySelector('.line.status')
    if (host && !host.contains(button)) {
      host.insertBefore(button, host.classList.contains('status') ? host.querySelector('[data-a="read"]') : host.firstChild)
    }
    const current = ui.querySelector('.match') ? 'battle' : Object.hasOwn(scores, mode) ? mode : 'Поручения'
    if (scene === current) return
    scene = current
    if (audio) { changeTrack(); sync() }
  }
  button.addEventListener('click', () => {
    enabled = !enabled
    try { localStorage.setItem(key, enabled ? 'on' : 'off') } catch {}
    reflect()
    sync()
  })
  // Remember consent, but initialise Web Audio only on a user gesture in this tab.
  document.addEventListener('click', e => {
    if (enabled && audio?.state !== 'running' && !e.composedPath().includes(button)) sync()
  }, true)
  window.addEventListener('storage', e => {
    if (e.key !== key) return
    enabled = e.newValue === 'on'
    reflect()
    if (!enabled) sync()
  })
  document.addEventListener('visibilitychange', () => { if (audio) sync() })
  window.addEventListener('pagehide', () => { paused = true; sync() })
  window.addEventListener('pageshow', () => { paused = false; if (audio) sync() })
  reflect()
  mount()
  new MutationObserver(mount).observe(ui, {childList:true})
})()
