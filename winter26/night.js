(()=>{
const tab=document.querySelector('[data-tab="night"]'),section=document.querySelector('#tab-night'),root=section.attachShadow({mode:'open'});
root.innerHTML='<link rel="stylesheet" href="winter26/night.css"><div></div>';
const ui=root.querySelector('div'),$=s=>ui.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
let state,demo=false,busy=false,place=0,hero='',sound=false,audio,error='',last='';
const paths=[
'M3 21V4h3v3h3V4h2v7h2V4h2v3h3V4h3v17H3ZM10 21v-5q2-4 4 0v5',
'M3 20h18L12 4 3 20Zm6 0 3-6 3 6M10 2l2 2 2-2',
'M2 9h20M4 5v15M20 5v15M4 19c1-10 15-10 16 0M8 6v3m8-3v3',
'M5 21h14V10l-7-6-7 6Zm5 0v-6a2 2 0 0 1 4 0v6M12 1v6M9 3h6',
'M12 2 4 12l8 10 8-10ZM12 6v12M8 12h8',
'M12 2 3 6v6q1 7 9 10 8-3 9-10V6ZM8 12l3 3 5-6',
'M4 9 6 6M3 3l5 1 12 13-3 3L4 8ZM14 20l6-6',
'M4 7h16v14H4zM3 7l4-4h10l4 4M12 8v12M4 14h16'];
const icon=i=>`<svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linejoin="round"><path d="${paths[i]}"/></svg>`;
function tone(freq){
 if(!sound||!audio)return;
 const o=audio.createOscillator(),g=audio.createGain();o.connect(g).connect(audio.destination);o.frequency.value=freq;g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.36);o.start();o.stop(audio.currentTime+.38);
}
const button=(id,label,hint='',disabled=false)=>`<button data-a="${id}" ${disabled?'disabled':''}>${label}<small>${hint}</small></button>`;
function paint(){
 if(!state){ui.innerHTML=`<p class="note">${esc(error||'Ворон летит в Цитадель…')}</p>${error?button('read','Повторить'):''}`;return}
 const {w,p,n,roster,threat,signed,log}=state,f=p.enemy>0,end=w.day>'2027-01-15',locked=w.scouts<3,boss=w.runes<8||w.day<'2027-01-12'||!w.boss,loss=Math.max(0,threat-w.guard-2*Math.min(3+n,w.food));
 const zones=[
 ['Цитадель',23,46,'До осады укрепи стены или выставь караул. Лазарет лечит только твоего героя.',[['repair','Чинить стены','+10–12%',w.wall>=100],['guard','Встать в караул','+8–10 защиты'],['heal','Лазарет','до 24 ОЗ',p.hp>=24]]],
 ['Лагерь',48,74,'Собери припасы или выследи ледяного зверя. Победа приносит припасы, защиту и трофей.',[['hunt','Начать охоту','22 ОЗ',!p.hp],['supply','Собрать припасы','+5–7']]],
 ['Перевал',68,49,'За мостом слышен колокол. Три разведки откроют часовню для всего Авангарда.',[['scout','Разведать путь','+4–6 защиты']]],
 ['Часовня',49,24,locked?'Туман скрывает тропу. Проведи разведку на перевале.':'Расшифруйте вместе восемь рун, чтобы выйти к разлому.',[['study','Изучить руну','+3–5 защиты',locked]]],
 ['Разлом',85,24,!w.boss?'Владыка повержен. Разлом запечатан.':'С 12 января до 23:00 МСК 15 января весь Авангард бьётся с Владыкой. Каждый удар остаётся в общем счёте.',[['boss','Вызвать Владыку',w.boss+' ОЗ',boss||!p.hp]]]];
 if(f)place=p.zone==='boss'?4:1;
 const [name,x,y,desc,options]=zones[place],user=roster.find(c=>c.id===hero)||roster[0],opened=$('details')?.open;
 hero=user?.id||'';
 const stat=(i,t,v)=>`<div class="stat">${icon(i)}<div><small>${t}</small><br><b>${v}</b></div></div>`;
 const commands=f?button('strike','Удар','К20 + '+(2+p.bonus)+' против 11')+button('spell','Вспышка','Магия '+p.mana+'/2',!p.mana)+button('focus','Передышка','+6 ОЗ · +1 магия')+button('retreat','Отступить','без трофея'):options.map(([a,l,h,d])=>button(a,l,h,d||!p.ap)).join('');
 ui.innerHTML=`<header><div><div class="eyebrow">${demo?'Учения · личный мир':'Авангард · зимний сезон'}</div><h1>Долгая ночь</h1></div>
 ${stat(0,'Стены',w.wall+'%')}${stat(7,'Припасы',w.food)}${stat(5,'Караул',w.guard)}${stat(6,'Натиск',threat)}
 ${button('sound',sound?'Звук вкл':'Звук выкл')}${button('read','↻','')}
 </header>
 <main><div class="scene"><div class="land"></div>${boss&&w.boss?'<div class="fog"></div>':''}
 ${f?`<div class="fight"><div class="eyebrow">${name} · бой</div>
 <svg width="132" height="132" viewBox="0 0 100 100" fill="#121827" stroke="currentColor" stroke-width="2"><path d="M25 42 5 28 3 4 19 24 39 29 50 12 61 29 81 24 97 4 95 28 75 42 84 66 64 79 60 92H40L36 79 16 66Z"/><path fill="#f45336" d="M26 44 45 53 39 59ZM74 44 55 53 61 59Z"/><path d="M50 24V44M39 69 50 76 61 69 50 85Z"/></svg>
 <h1>${place===4?'Владыка разлома':'Ледяной зверь'}</h1><meter min="0" max="${place===4?180:22}" value="${p.enemy}"></meter>${p.enemy} ОЗ</div>`:
 zones.map(([l,a,b],i)=>`<button data-place="${i}" class="pin ${place===i?'selected':''} ${i===3&&locked||i===4&&boss?'lock':''}" style="left:${a}%;top:${b}%"><i>${icon(i)}</i><span>${l}</span></button>`).join('')}
 <div class="footer"><span class="push">${end?'Сезон окончен':'Осада в 23:00 МСК · '+(loss?'урон '+loss:'стены устоят')}</span><small>На вахте · ${n}</small></div></div>
 <aside>
 ${user?`<div class="row"><i class="seal">${user.portrait?'<img alt="" src="'+esc(user.portrait)+'">':icon(5)}</i><select aria-label="Герой" ${f?'disabled':''}>${roster.map(c=>`<option value="${esc(c.id)}" ${hero===c.id?'selected':''}>${esc(c.name)} · ${esc(c.class)}</option>`).join('')}</select></div>
 <div class="row"><b class="push">${p.hp} / 24 ОЗ</b><span>Действия · ${p.ap}/5</span></div><small>Слава ${p.score}　 Трофеи ${p.loot}</small>`:''}
 <hr><div><div class="eyebrow">Разведка ${Math.min(w.scouts,3)}/3　 Руны ${Math.min(w.runes,8)}/8</div><h2>${name}</h2></div>
 <p>${end?w.report:f?'Ходы в бою бесплатны. Вспышка всегда попадает. Враг отвечает после каждого хода.':desc}</p>
 ${error||last?`<div role="status" class="note">${esc(error||last)}</div>`:''}
 ${!end&&user?`<div class="actions">${commands}</div><small>${f?'При 0 ОЗ отряд эвакуируется.':p.ap?'Каждый приказ стоит 1 действие.':'Действия восстановятся в 23:00 МСК.'}</small>`:''}
 ${!user?`<p>${signed?'Для общей вахты нужен согласованный персонаж.':'Войди со своим героем или попробуй бой в учебном лагере.'}</p><div class="actions">${button('demo','Попробовать бой','Учения')}${button('login',signed?'Мои герои':'Войти в Авангард')}</div>`:`<div class="row">${button('demo',demo?'К сезону':'Учения')}${demo?button('reset','Сначала'):''}</div>`}
 </aside></main>
 <details ${opened?'open':''}><summary>Ворон · сводка и правила вахты</summary>
 <p>${esc(w.report)} Прорывов за сезон · ${w.breaches}</p>
 <p>В 23:00 МСК гарнизон тратит до ${3+n} припасов. Каждый поглощает 2 урона. Караул сдерживает оставшийся натиск, затем обнуляется. При прорыве гарнизон отходит на рубеж с 40% стен.</p>
 <p>Пять действий на аккаунт. На новой вахте здоровье и действия восстанавливаются, незавершённые бои заканчиваются. К20 с бонусом основной характеристики класса от 15 усиливает работу на 2. Слава и трофеи остаются в сезоне. Награды в кампании решают мастера.</p>
 <p>Выбери лагерь для охоты, перевал для разведки. После трёх разведок изучите восемь рун в часовне. Победите Владыку до 23:00 МСК 15 января 2027 года.</p>
 ${(log||[]).map(t=>'<p>'+esc(t)+'</p>').join('')}</details>
 ${state.win?`<dialog><div class="eyebrow">Трофей Авангарда</div><h1>${w.boss?'Ледяной клык':'Сердце разлома'}</h1><p>${esc(last)}</p>${button('close','Забрать трофей')}</dialog>`:''}`
 if(state.win){$('dialog').showModal();state.win=false;tone(790)}
}
async function run(act='read',mode=demo,reset=false){
 if(busy)return;busy=true;error='';
 if(!state)paint();
 ui.inert=true;
 try{
 const client=window.getNightClient() || await waitForRootSupabase();
 if(!client)throw Error('Нет связи с Цитаделью');
 const {data,error:e}=await client.rpc('av_night',{act,hero_id:hero,expected:state?.p.rev??-1,practice:mode?(reset||!demo?{}:{p:state.p,w:state.w}):null});
 if(e)throw e;
 if(!data?.w)throw Error('Повтори запрос');
 if(mode!==demo||reset){place=mode?1:0;hero='';last=''}
 state=data;demo=mode;if(data.p.enemy||!hero)hero=data.p.hero;
 if(act!=='read')last=data.note;
 }catch(e){error=(e.message||'Нет связи')+' · Нажми ↻';}
 finally{busy=false;ui.inert=false;paint()}
 if(!error&&act!=='read'&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const scene=$('.scene'),die=document.createElement('span');die.className='die';die.textContent=state.die;
 if(['strike','spell','scout','study','repair','guard','supply'].includes(act))scene.append(die);
 const light=document.createElement('span');light.className='spark';scene.append(light);
 const dest=[[23,46],[48,74],[68,49],[49,24],[85,24]][place];
 light.animate([{left:'23%',top:'46%'},{left:dest[0]+'%',top:dest[1]+'%',opacity:0}],{duration:730}).finished.then(()=>light.remove());tone(act==='spell'?600:240)
 }
}
ui.onchange=e=>{if(e.target.tagName==='SELECT'){hero=e.target.value;paint()}};
ui.onclick=e=>{
 const b=e.target.closest('button');if(!b||busy)return;
 if(b.dataset.place!=null){place=+b.dataset.place;tone(370);paint();return}
 const a=b.dataset.a;
 if(a==='sound'){sound=!sound;if(sound)audio??=new AudioContext();tone(490);paint()}
 else if(a==='login')window.openCabinetModal();
 else if(a==='demo'||a==='reset')run('read',a==='reset'||!demo,true);
 else if(a==='close')$('dialog').close();
 else run(a)
};
tab.addEventListener('click',()=>{history.replaceState(history.state,'','#night');run()});
function deep(){if(location.hash==='#night')tab.click()}
window.addEventListener('hashchange',deep);deep();
setInterval(()=>{if(!document.hidden&&section.classList.contains('active')&&!demo&&!$('dialog[open]')&&!root.activeElement?.matches('select'))run()},60000);
})();
