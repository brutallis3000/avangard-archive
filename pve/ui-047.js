let timer
const data={deck:collection.deck.slice(),slot:collection.activeSlot}
syncRewards()
function campaignDraft(deck){
 const draft=[]
 for(const id of deck){
  if(draft.length===20)break
  if(ids.includes(id)&&!draft.includes(id)&&!capError([...draft,id]))draft.push(id)
 }
 return draft
}
function completeCampaignDeck(deck){
 // Prefer a player's active cards, then owned commons. Never touch the Grimoire deck.
 return campaignDraft([...deck,...collection.deck,...ordinaryIds,...ids])
}
function deckSummary(deck){
 const {spent,left,reserve}=checkDeck(deck,ids)
 const budget=Number.isInteger(spent)?spent+'/100 ОС':'проверь состав'
 const rest=left<0?' · превышение на '+(-left)+' ОС':deck.length<20&&reserve!=null?' · на оставшиеся карты нужно от '+reserve+' ОС':''
 return deck.length+'/20 карт · '+budget+rest
}
function deckNotice(deck){
 if(!valid(deck))return '<p class="notice">Проверь колоду Гримуара · '+deckSummary(deck)+'. '+(capError(deck)||'Нужны 20 разных карт из коллекции.')+'</p>'
 const slot=collection.slots[data.slot]
 if(deck!==data.deck)return ''
 const label=slot&&slot.cards.join()===deck.join()?slot.name:'Состав на этот бой'
 return '<p>Колода · '+String(label).replaceAll('&','&amp;').replaceAll('<','&lt;')+' · '+deckSummary(deck)+'</p>'
}
function nextAct(){const i=data.cleared.indexOf(false);return i<0?3:i}
let stage=nextAct(),view='',draft,step=0
const roman=['I','II','III','IV'],arts=['archive.webp','experiment.webp','duel.webp','ben.webp']
const icons=[
'M20 3C22 14 8 15 13 25L7 20C2 39 35 44 34 21L29 25Q32 17 20 3ZM20 36Q12 32 21 23Q29 33 20 36Z',
'M14 4H26M16 4V15L5 32Q4 36 9 36H31Q36 36 35 32L24 15V4M11 23Q16 20 20 23T29 23M15 29H17M23 31H24',
'M5 4L12 6L32 27L27 32L6 11ZM24 35L35 24M30 30L36 36M17 25L10 32L6 28L13 21M23 13L30 6L36 4L34 11L27 17M5 24L16 35M10 30L4 36',
'M4 36V4H10V9H16V4H24V9H30V4H36V36H4ZM12 36V23A8 8 0 0 1 28 23V36M17 36V17M23 36V17M12 25H28',
'M6 19H34V36H6ZM12 19V12A8 8 0 0 1 28 12V19M20 26V30',
'M5 21L15 31L35 9',
'M6 16H13L23 7V33L13 24H6ZM28 14Q34 20 28 26M32 9Q42 20 32 31',
'M5 16H12L22 7V33L12 24H5ZM27 15L37 25M27 25L37 15']
const icon=i=>'<svg width="32" height="32" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>'
function audioToggle(){music.toggle()}
music.refresh()
function prize(a){return '<span class="coin">◉ '+a[3]+'</span> <span class="dust">✧ '+a[4]+'</span>'}
function render(v,html){
 if(v!=='battle'){native.hide();useCampaignRules(true)}
 if(view!==v)window.scrollTo(0,0)
 view=v;document.body.className=v;music.scene(v)
 const {coins,dust}=funds()
 wallet.innerHTML=prize([0,0,0,coins,dust])
 wallet.title='Монеты Ворона и пыль Мардиты · заработано за главу'
 app.innerHTML=(v==='map'?GrimoireField.online:'')+html
 GrimoireField.presence(sb,app,v==='battle'?'pve':null)
}
function popup(html){
 modal.innerHTML=html;modal.showModal()
}
function home(){
 if(sending)return
 if(view==='battle'&&!g.done)return popup('<h2>Покинуть бой?</h2><p>Бой можно продолжить с карты. Новый бой заменит текущий.</p><button onclick="modal.close()">Остаться</button> <button onclick="modal.close();map()">К карте</button>')
 map()
}
function map(){
 clearTimeout(timer)
 stage=nextAct()
 render('map',`<section class="cover"><div class="over">Глава I <i></i> Предательство в Цитадели</div>
 <h1>Охотник<br><em>и добыча</em></h1>
 <p>Фулько Миллер предал Авангард.<br>Останови его, пока не пали врата катакомб.</p>
 <div class="actions">${snapshot.state&&!snapshot.state.done?'<button onclick="resumeRun()">Вернуться в бой · '+roman[snapshot.state.k]+'</button>':''}<button class="gold" onclick="${data.won===4?'ending()':'story(stage)'}">${data.won===4?'Эпилог':data.won?'Продолжить':'Начать приключение'}　→</button>
 <button onclick="editor()">Выбрать колоду · ${deckSummary(data.deck)}</button><button onclick="catalog()">Карты Миллера</button><button onclick="native.rewards()">Награды</button></div>${trophy()}</section>
 <section class="route"><div class="line"><span class="over">Выбери акт</span><i></i><span>Пройдено ${data.won} из 4</span></div>
 <div class="path">${missions.map((m,i)=>`<button class="point ${data.cleared[i]?'won':i===stage?'now':''}" onclick="story(${i})">
 <b>${icon(data.cleared[i]?5:i)}</b><div><small class="level l${i}">${roman[i]} · ${m[5]}</small><h3>${m[0]}</h3><span>${m[1]}</span><div class="reward">${data.cleared[i]?'Получено · ':''}${rewardLine(i)}</div></div></button>`).join('')}</div>
 <div class="line end"><button onclick="intro(0)">↺　Пролог</button><span>Повторные бои без наград</span><button onclick="rules()">Правила боя　?</button></div></section>`)
}
function scene(v,img,html){render(v,`<article class="scene"><img src="/pve/${img}" alt=""><section>${html}</section></article>`)}
function back(){return '<button class="back" onclick="map()">← К карте</button>'}
function intro(i){
 step=i
 if(i===4){render('black','<h2>Охотник и добыча</h2>');setTimeout(()=>{if(view==='black')map()},1900);return}
 scene('intro','walk.webp',`<div class="over">Пролог · ${i+1} / 4</div><h2>Последняя прогулка</h2><blockquote>${['Хольтер Хэйди поглубже вдыхает свежий морозный воздух. Лучи солнца ложатся на сугробы искрами золота.','— Девочка, доктор. Девочка.','Хэйди падает в снег. На ветке раскидистой ели белая сова по имени Жемчужина растворяется туманом.','— Следующая прогулка у неё будет занимательной.'][i]}</blockquote><button class="gold" onclick="intro(${i+1})">Далее　→</button> <button onclick="map()">Пропустить</button>`)
}
function supportText(i,deck,n=supportFor(i,deck)){
 return n?' <br><strong>Поддержка Авангарда</strong> · +'+n+' к счёту, пока на твоём поле минимум три карты.':''
}
function actNav(active){
 return `<nav class="actNav" aria-label="Выбор акта">${back()}${roman.map((n,i)=>`<button aria-label="Акт ${n}. ${missions[i][0]}" title="${missions[i][0]}" aria-current="${i===active?'step':'false'}" onclick="story(${i})">${n}</button>`).join('')}</nav>`
}
function story(i){
 if(!Number.isInteger(i)||!missions[i])return
 if(view==='story')window.scrollTo(0,0)
 stage=i;const m=missions[i]
 scene('story',arts[i],actNav(i)+`<div class="over">Бой ${roman[i]} · ${m[5]}</div><h2>${m[0]}</h2><p>${m[6]}</p><h3>Колода противника · ${m[1]} · 20 карт</h3>${i>=2?'<p class="bossHint">✦ Босс · '+names[bossForms[i-2]]+' · Сила 6<br>'+desc[bossForms[i-2]]+'</p>':''}<p>${missionRule(i)}${i<2?' Для колод до 85 ОС включительно поддержка Авангарда даёт ещё +1 к счёту, пока на твоей стороне три карты или больше.':''}${valid(data.deck)?supportText(stage,data.deck):""}</p>${deckNotice(data.deck)}${riskPanel(i,data.deck)}<p>${data.cleared[i]?'Награда уже получена':'Первая победа'}　${rewardLine(i)}</p><div class="actions"><button class="gold" onclick="begin()" ${valid(data.deck)?'':'disabled'}>В бой　→</button><button class="${data.deck.length?'':'gold'}" onclick="editor(true)">Выбрать колоду</button></div>`)
}
function rules(){popup(`<h2>Дуэль Гримуара</h2><p><b>Как читать карты</b> · «Получает» относится к самой карте, «даёт» — к другим картам. Отдельные бонусы складываются, если не указано иное. Условие с «или» даёт бонус один раз. В своём ряду учитывается сама карта. Противоположный ряд — ряд противника напротив неё. Первые карты определяются по порядку на поле среди подходящих карт.</p><p>Хроники используют активную колоду Гримуара. Можно выбрать другую сохранённую колоду и сделать временные замены перед боем. Собери 20 разных карт за 100 очков снабжения (ОС) или меньше. Можно взять до 4 заклинаний и одного бога. Ограничений по редкости нет. Золотое оформление не меняет цену. Бог из колоды всегда попадает в стартовую десятку. Поддержка Авангарда действует, пока на твоём поле есть хотя бы три карты. Размер бонуса указан перед боем. На старте получишь 10 карт. До своего первого хода можно заменить две карты. Во втором раунде доступна одна замена.</p><p>Выбери отряд в руке и нажми «Разыграть». Он займёт свой ряд. Связки меняют силу прямо на поле. Для заклинаний и отрядов с прицельным эффектом выбери цель после нажатия «Разыграть». Перемещённая карта влияет на новый ряд сразу. Нажми на любую выложенную карту, чтобы прочитать её эффект.</p><p>После паса ты не ходишь до конца раунда. Когда оба спасовали, больший счёт приносит победу в раунде. При равенстве очко получают оба. Для победы нужны два очка. При общей ничьей можно переиграть.</p><p>Между раундами карты отправляются в сброс. Исключение действует для союзника с базовой силой не выше 5, если он выжил под щитом от заклинания «Щит» и сохранил хотя бы 1 очко щита. Он перейдёт в следующий раунд с ранами, без щита и повторного эффекта выхода. Добор составляет до трёх карт, максимум десять в руке. Победитель начинает следующий раунд, при ничьей первый ход переходит сопернику.</p><button class="gold" onclick="modal.close()">К игре</button>`)}
function art(i){
 if(isBoss(i))return 'background:url(/pve/fulko-'+bossForms.indexOf(i)+'.webp) 50% 25% /cover no-repeat'
 if(isSummon(i))return "background-image:url("+cards[i][2]+")"
 if(i===first+21)return 'background:url(/pve/archive.webp) 40% 100% /230% auto no-repeat'
 if(i<first)return 'background-image:url(/pve/art/'+i+'.webp)'
 const n=i-first
 return 'background-image:url(/pve/miller.webp);background-size:400% 500%;background-position:'+(n%4)*100/3+'% '+Math.floor(n/4)*25+'%'
}
function catalog(){native.book(false)}
function editor(from=false){native.book(true,from)}
let sending=false
async function sendTurn(act,x,target){
 if(sending)return
 clearTimeout(timer)
 sending=true
 document.body.classList.add('sending')
 try{
  let out
  try{
   out=await campaignRequest({act,x,target,stage,step:snapshot.step})
  }catch(e){
   if(['rejected','session','refresh'].includes(e.message))throw e
   // A lost response may follow a committed turn. Never replay a mutation.
   out=await campaignRequest({act:'read'})
   if(out.me!==snapshot.me||out.step<=snapshot.step)throw e
   out.stale=true
  }
  if(out.me!==snapshot.me)throw Error('session')
  const passed=act==='bot'&&!out.stale&&!g?.pass?.[1]&&(out.state?.pass?.[1]||out.state?.log?.[out.state?.pause||out.state?.done?1:0]?.endsWith(' · пас'))
  snapshot=out
  syncRewards()
  if(!out.state){map();return}
  if(passed){
   GrimoireField.passNotice(document.fullscreenElement||document.body)
   if(out.state.pause||out.state.done)await new Promise(resolve=>setTimeout(resolve,1100))
  }
  stage=out.state.k
  if(g&&act!=='start'&&!out.stale)Object.assign(g,out.state)
  else g=out.state
  fight()
  if(act==='play'&&!out.stale&&isSpell(x)&&!g.done)native.cast(x)
 }catch(e){
  if(e.message==='rejected'&&act==='start'){
   popup('<h3>Бой не начат</h3><p>Сервер отклонил старт. Проверь колоду и выбранный акт.</p><button onclick="modal.close();editor(true)">Изменить колоду</button> <button onclick="location.reload()">Обновить</button>')
  }else if(e.message==='refresh'){
   popup('<h3>Правила Хроник обновились</h3><p>Обнови страницу, чтобы продолжить бой.</p><button onclick="location.reload()">Обновить</button>')
  }else if(e.message==='session'){
   popup('<h3>Войди в Гримуар заново</h3><a href="/grimoire/">К Гримуару</a>')
  }else{
   popup('<h3>Не удалось открыть бой</h3><p>Обнови страницу, чтобы проверить на сервере последний ход и награды.</p><button onclick="location.reload()">Обновить</button>')
  }
 }finally{
  sending=false
  document.body.classList.remove('sending')
 }
}
function begin(){if(valid(data.deck))sendTurn('start',data.deck);else editor(true)}
function resumeRun(){stage=snapshot.state.k;g=snapshot.state;fight()}

function journal(){popup('<button onclick="modal.close()">Закрыть</button><h2>Журнал дуэли</h2><p>'+complication(g).split('<b>')[1].split('</b>')[0].replace(' ›','')+'</p><p>'+missionRule(g.k,g.balance===2,!!g.magic?.supply1)+(g.balance===2?'<br>'+weaknessRules[g.k]+' Защита ряда отменяет штраф.':'')+(g.pressure?'<br><b>Натиск</b> · '+pressureText(g.k,!!g.magic?.supply1,g.pressureVersion??1):'')+supportText(g.k,data.deck,g.support)+'</p>'+g.log.map(t=>'<p>'+t+'</p>').join(''))}
function action(i){
 if(g.side||g.pause||g.choice||g.done)return
 if(i===60&&g.magic?.reserve616){
  const step=snapshot.step
  return GrimoireField.reserveChoice(modal,g.hands[0],g.stock||[],i=>names[i],plan=>{
   if(snapshot.step!==step||g.side||g.pause||g.done)return
   g.selected=null;sendTurn('play',60,plan)
  })
 }
 if(i!=null&&g.magic){
  const options=campaign(g).options(0,i)
  if(isSpell(i)&&!options.length){
   const hint=i===178&&g.magic.supply1?'Чтобы выбрать Предмет Миллера, сначала выставь Хуберта или Вердиктора. Их способность должна быть активна.':i===183?'В твоём сбросе пока нет подходящих отрядов.':campaign(g).friend(i)?'Для заклинания нужен подходящий союзник.':'Дождись подходящей карты на стороне Миллера.'
   popup('<h3>Нет подходящей цели</h3><p>'+hint+'</p><button onclick="modal.close()">Назад</button>')
   return
  }
  if(options.length||combat.optional(i,g.magic)&&g.boards[1].length){
   native.target(i,options)
   return
  }
 }
 sendTurn('play',i)
}
function confirmPass(){
 popup('<h3>Спасовать до конца раунда?</h3><p>Миллер сможет продолжать выкладывать карты.</p><button onclick="modal.close()">Отмена</button> <button class="gold" onclick="modal.close();action(null)">Пас</button>')
}
function select(i){if(g.side||g.pause||g.choice)return
 if(g.selected!==i&&isSpell(i)&&g.magic&&campaign(g).options(0,i).length)return action(i)
 g.selected=g.selected===i?null:i;fight()
}
function waitForModal(){if(view!=='battle')return;if(modal.open||native.inspecting())timer=setTimeout(waitForModal,300);else fight()}
function fight(){
 clearTimeout(timer)
 if(g.done)return result()
 if(view!=='battle')render('battle','')
 useCampaignRules(!!g.magic,!!g.magic?.supply1,!!g.magic?.balance613,!!g.magic?.balance614,!!g.magic?.reserve616,!!g.magic?.aura617,!!g.magic?.knights019,!!g.magic?.rows013,!!g.magic?.balance017,!!g.magic?.balance018,!!g.magic?.directed022,!!g.magic?.balance023,!!g.magic?.gods024,!!g.magic?.fulko040,!!g.magic?.unified041,!!g.magic?.godLab043,!!g.magic?.balance045,!!g.magic?.rework046,!!g.magic?.balance047)
 native.draw()
 if(g.choice)return popup('<div class="over">Ложное отступление</div><h2>Врата · '+g.gate+'/20</h2><p>Преследование даёт +2 силы до конца раунда и отнимает 6 прочности. При нуле врата падут.</p><button onclick="modal.close();sendTurn(&quot;retreat&quot;,true)">Преследовать</button> <button onclick="modal.close();sendTurn(&quot;retreat&quot;,false)">Удерживать · +2</button>')
 if(g.pause){
 const [x,y]=g.rounds.at(-1)
 return popup('<div class="over">Раунд '+g.rounds.length+' · '+x+' — '+y+'</div><h2>'+(x===y?'Общее очко':x>y?'Раунд за тобой':'Раунд за Миллером')+'</h2><p>Счёт дуэли · '+g.wins.join(' — ')+'</p>'+(g.magic?.supply1&&g.boards[0].length?'<p>Щит сохранил отряд · '+g.boards[0].map(i=>String(names[i]).replaceAll('&','&amp;').replaceAll('<','&lt;')).join(', ')+'</p>':'')+'<button class="gold" onclick="modal.close();sendTurn(&quot;next&quot;)">Следующий раунд →</button>')
 }
 if(g.side)timer=setTimeout(()=>{if(view==='battle'){if(modal.open||native.inspecting()){timer=setTimeout(waitForModal,300);return}sendTurn('bot')}},GrimoireField.playbackTime(g.played))
}
modal.oncancel=e=>{if(view==='battle'&&(g.choice||g.pause))e.preventDefault()}
function result(){
 const win=g.done==='win',first=win&&snapshot.fresh
 scene('result',arts[stage],back()+`<div class="over">${missions[stage][0]} · ${g.rounds.map(r=>r.join(' : ')).join(' / ')}</div><h2>${win?'Победа':g.done==='draw'?'Ничья':'Поражение'}</h2><p>${win?['Огонь стихает. Среди пепла осталась одна зацепка. След ведёт в лабораторию.','Октавия спасена. Из кабинета маршала доносится звон разбитого стекла.','Огромная призрачная длань смыкается вокруг маршала. Разбитые витражи осыпаются на каменный пол. Мгновение спустя Шарль исчезает за оконным проёмом. Миллер скрывается.','Миллер обращается в бегство. Врата выстояли.'][stage]:g.reason||'Счёт дуэли · '+g.wins.join(' — ')}</p><p>${first?'Начислено в Гримуар　'+rewardLine(stage)+(data.won===4?trophy():''):win?'Награда уже получена. Повторный бой без начислений.':'Попробуй другую расстановку.'}</p><button class="gold" onclick="${win?data.won===4?'ending()':stage===3?'story(nextAct())':'story(stage+1)':'story(stage)'}">${win?'Далее':'Повторить'}　→</button> <button onclick="native.rewards()">Награды</button> <button onclick="journal()">Журнал</button>`)
}
function ending(){
 scene('result','scenes/IMG_0276.jpeg',back()+`<div class="over">Эпилог · Итоги оригинальной миссии</div><h2>Из осколков собираем целое</h2><p>Доктор исчезает в холодном небе над Цитаделью. За воротами катакомб слышен детский плач. Кто-то из беженцев начинает тихо произносить молитву.</p><p>Октавия Мендар и 1 500 беженцев спасены. Наступление остановлено. Местонахождение Фулько Миллера неизвестно.</p><p>Хольтер Хэйди и Шарль де Моррис-Тал погибли. Архивы уничтожены. Святыня Кегадора утрачена.</p><div class="over">Участники миссии</div><p>Эленвар, Пустельга, Эйден Рекс, Келгар Бранд, Люциус Люминель и Бэн.</p><em>Да сохранит нас Кегадор.</em>${trophy()}<button class="gold" onclick="native.rewards()">Открыть награды</button>`)
}
intro(0)
