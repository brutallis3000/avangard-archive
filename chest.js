(() => {
  const root = document.getElementById('tab-chest').attachShadow({mode:'open'});
  const items = [
    ['Погасшая свеча', 0.2, 'M19 54V24H41V54ZM30 21Q19 17 32 4Q31 10 36 14Q39 20 30 21M20 31Q26 26 29 35T35 30L40 28'],
    ['Сухпаёк', 0.5, 'M20 9L29 13L38 8L35 20Q59 51 39 54H20Q1 50 24 20ZM22 20H39M25 35H35M30 30V40'],
    ['Чернила писаря', 0.8, 'M19 24H36L39 32L46 37V53H10V37L18 31ZM10 42H46M28 34Q30 11 54 5Q52 24 32 24M34 22L45 14'],
    ['Зелье света', 1.2, 'M22 8H38V14H22ZM25 14V25A16 16 0 1 0 35 25V14M15 38Q21 33 30 38T45 38M27 45H29'],
    ['Ключ от склепа', 1.8, 'M32 24A12 12 0 1 1 38 30L15 53L7 45L12 40L16 44L20 40L16 36ZM39 17A3 3 0 1 0 45 17A3 3 0 1 0 39 17'],
    ['Око Мардиты', 3, 'M30 4L54 26L30 56L6 26ZM6 26H54M30 4L19 26L30 56L41 26ZM15 12L45 12'],
    ['Венец изгнанника', 6, 'M11 40L6 15L21 27L30 7L39 27L54 15L49 40ZM12 46H48V51H12ZM30 25L34 31L30 37L26 31Z']
  ];
  const weights = [20,20,20,18,14,6,2];
  const colors = ['#c5ceda','#c5ceda','#88d7b4','#88d7b4','#89caff','#d4a0ff','#ffcd73'];
  const pick = () => {
    let n = Math.random()*100;
    return weights.findIndex(w => (n -= w) < 0);
  };
  root.innerHTML = `
  <style>
  :host{color:#f3f1ed;font:15px/1.45 system-ui;text-align:center}
  *{box-sizing:border-box}
  article{max-width:900px;margin:auto;border:1px solid #485264;border-radius:22px;overflow:hidden;background:linear-gradient(#0b101cb0,#101621 245px),url('./citadel-panorama.jpg') center top/cover;padding:28px 0 20px}
  header{color:#efc586;font-size:11px;letter-spacing:3px;font-weight:700}
  h2{font:normal clamp(26px,5vw,41px) Georgia;margin:9px 10px}
  p{margin:8px 15px 19px;color:#c2cbd8;font-size:14px}
  button{font:600 14px system-ui;color:#e8eaf0;border:1px solid #525e71;border-radius:12px;padding:12px clamp(9px,3vw,24px);background:#121927;cursor:pointer}
  button[aria-pressed=true]{color:#ffdc9e;background:#372d25;border-color:#deb272}
  button:hover:enabled{filter:brightness(1.25)}
  button:disabled{cursor:wait}
  .window{position:relative;overflow:hidden;margin:16px 0 4px;padding:19px 0;background:#080e19;--step:clamp(112px,20vw,158px)}
  .window:before,.window:after{content:'';position:absolute;inset:0;pointer-events:none;z-index:1;background:linear-gradient(90deg,#080e19,transparent 23% 77%,#080e19)}
  .window:after{margin:auto;width:24px;background:#ffcf87;clip-path:polygon(0 0,100% 0,50% 8%,50% 92%,100% 100%,0 100%,50% 92%,50% 8%)}
  .strip{display:flex;position:relative;left:50%;width:var(--step);transform:translateX(-650%)}
  .card{flex:none;width:calc(100% - 8px);margin:0 4px;border:1px solid color-mix(in srgb,currentColor 45%,transparent);border-radius:14px;background:radial-gradient(circle at 50% 28%,color-mix(in srgb,currentColor 20%,#121929),#101623 72%);height:166px;display:grid;grid-template-rows:80px 44px auto;place-items:center;font-size:13px;font-weight:600;padding:0 5px}
  svg{width:54px;filter:drop-shadow(0 0 8px currentColor)}
  .card span{color:white;line-height:1.25}
  .won{box-shadow:inset 0 0 18px #ffcf8740,0 0 13px #ffcf8766;border-color:#ffcf87}
  output{display:grid;align-content:center;min-height:76px;color:#efc586;padding:5px 12px}
  small{color:#cad2df;font-size:13px}
  #roll{background:linear-gradient(#ab384d,#762336);border-color:#d25d70;width:min(320px,90%);min-height:50px;font-size:16px}
  details{margin:20px auto 0;width:min(90%,490px);color:#c6d1de;font-size:13px}
  summary{cursor:pointer;padding:7px}
  .row{display:flex;justify-content:space-between;gap:6px;border-top:1px solid #ffffff1f;padding:8px 0;text-align:left}
  </style>
  <article>
    <header>МЕЛАЛЬ ВАРГО · ДЕМО</header>
    <h2>Сундук интенданта</h2>
    <p>Очки снабжения не списываются. Добыча остаётся здесь, вне инвентаря.</p>
    <div role="group" aria-label="Условная цена открытия">${[10,30,50].map(n=>`<button value="${n}">${n} ОС</button>`).join(' ')}</div>
    <div class="window" aria-hidden="true"><div class="strip"></div></div>
    <output aria-live="polite"></output>
    <button id="roll"></button>
    <details><summary>Добыча и шансы</summary><div id="odds"></div></details>
    <div id="history"></div>
  </article>`;
  const $ = sel => root.querySelector(sel);
  const strip = $('.strip'), roll = $('#roll'), status = $('output');
  const prices = [...root.querySelectorAll('button[value]')];
  let price, sequence = [4,2,0,6,1,3,5,4,0,2,6,3,1];
  const history = [];
  const value = i => Math.round(price*items[i][1]);
  function render() {
    strip.innerHTML = sequence.map(i=>`<div class="card" style="color:${colors[i]}">
      <svg viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"><path d="${items[i][2]}"/></svg>
      <span>${items[i][0]}</span>${value(i)} ОС</div>`).join('');
  }
  function select(n) {
    price = n;
    prices.forEach(b=>b.setAttribute('aria-pressed',String(+b.value===n)));
    $('#odds').innerHTML = items.map(([name],i)=>`<div class="row"><span style="color:${colors[i]}">${name}</span><span>${value(i)} ОС · ${weights[i]}%</span></div>`).join('');
    status.textContent = 'Что припрятал Варго?';
    roll.textContent = 'Открыть за ' + price + ' ОС';
    render();
  }
  prices.forEach(b=>b.onclick=()=>select(+b.value));
  select(10);
  roll.onclick = async () => {
    if (roll.disabled) return;
    const controls = [...prices,roll];
    controls.forEach(b=>b.disabled=true);
    status.textContent = 'Печать сорвана…';
    roll.textContent = 'Открываем…';
    const winner = pick();
    sequence.push(...Array.from({length:25},pick),winner,...Array.from({length:6},pick));
    render();
    if (strip.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const motion = strip.animate([{transform:'translateX(-650%)'},{transform:'translateX(-3850%)'}],
        {duration:4200,easing:'cubic-bezier(.12,.55,.18,1)'});
      await motion.finished.catch(()=>{});
    }
    sequence = sequence.slice(-13);
    render();
    strip.children[6].classList.add('won');
    const diff = value(winner)-price;
    const title = items[winner][0]+' · '+value(winner)+' ОС';
    status.innerHTML = `<strong>${title}</strong><small>На ${Math.abs(diff)} ОС ${diff>0?'дороже':'дешевле'} открытия</small>`;
    history.unshift(title+' (за '+price+' ОС)');
    history.length = Math.min(history.length,5);
    $('#history').innerHTML = '<details><summary>Последние открытия</summary>'+history.map(h=>'<div class="row">'+h+'</div>').join('')+'</details>';
    roll.textContent = 'Ещё раз за '+price+' ОС';
    controls.forEach(b=>b.disabled=false);
  };
})();
