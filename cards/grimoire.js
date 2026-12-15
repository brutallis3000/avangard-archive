(()=>{
const cards=[["Знамя героя","Личная","./static/av/00d64188a7ac40c111d5.webp","Личная карта. В дуэли соперник видит только знамя."],["Мэри О'Доран","Герои","./static/av/f5231749dfc1fd3a86d9.jpg","Эльф (Высший) • Монах (Путь Милосердия) • 3 ур. · Предыстория: Оккультист — «Подчинение Узлов»"],["Келгар Бранд","Герои","./static/av/caaf746569c38aec3ab0.jpg","Дварф (Холмовой, +1 ОЗ / ур.) • Жрец (Домен Кузни) • 3 ур. · Главный кузнец Цитадели. Пробил Бурю Аргиса «Посланием», присматривал за котёнком Лиссиль (Санни), продлевал «Нетленные останки» на Игмунде и выковал "],["Люциус Люминель","Герои","./static/av/25c0156064a1472462f9.jpg","Жрец • Высший эльф • Ветеран Аргиса · Вернулся живым из Аргиса после схватки лицом к лицу с Тризаром Книжником (чей клинок направлял ладрон Первого Солнца). Воскресил Бена в мертвецкой, а "],["Эйден Рекс","Герои","./static/av/5f32c23dbd159c44be47.jpg","Волшебник Прорицания • Ветеран Аргиса · Вернулся живым из Аргиса (потеряв фирменную шляпу и плащ). Закрыл сбор на туземскую турель (+400 ОС, итог 1000/1000) и пережил ночной кризис после пре"],["Ривер Марксон / Рейнфолл","Герои","./static/av/101dd9a55835e7a018cf.jpg","Паладин / Жрец Домена Бури · Уничтожил останки сэра Альдора, пережил кому после храма Цикады, инициатор Церкви Нового Начала. В «Очищении Краггарда» последней ячейкой усыпил Азала"],["Мемория Лайтвуд","Герои","./static/av/8ece9241faabf23a98a2.jpg","Паладин Клятвы Мести • Отрезана в Северном лесу (08.12) · Ушла на битву в Северный лес; 08.12 передала Келгару послание для Валентина и предупреждение: отряд отрезан у Матриарха некрофей, Герта заражена, а за"],["Валентин Лайтвуд","Герои","./static/av/62131559aa067eec0f3f.jpg","Воин Мистический Рыцарь • Ветеран Аргиса · Вернулся живым из Бури Аргиса и остался в Цитадели ждать супругу Меморию из Северного леса; вложил 100 ОС в туземскую турель."],["Бенедикт Своллоу","Павшие","./static/av/213f0c2d102573ca8ea2.jpg","Чародей / Колдун • Пал 15.11.2026 · Брат Ричарда Своллоу, владелец проклятого молота сэра Дорбана. Пал в бою с Искадзиллой."],["Альтаис «Пустельга» Ксенон","Герои","./static/av/973588a651cc72b93a4a.jpg","Бард Коллегии Очарования • Дроу • Ветеран Аргиса · Подчинила узлы в Предгорье и Мерид Поинте, получила протез ноги от Келгара и вернулась живой из Бури Аргиса вместе с Леди Джейрой. Остановил(а) предат"],["Гален Дженнер","Герои","./static/av/c19bff1a8a6ad8e8316b.jpg","Жрец Домена Жизни • Дварф (В отставке) · Медик Цитадели, введший проверки на псионическую заразу; ныне в отставке."],["Иерахим Терн","Павшие","./static/av/1198f78b2fb922190cdc.jpg","Паладин Клятвы Славы • Аасимар • Пал в «Очищении Краггарда» · Сражался в шахтах Краггарда против пехоты Барона и пал от «Огненного шара» мага Азалара Штайна. Оставил в таверне прощальное письмо-завещание товарища"],["Ада Фейбл","Павшие","./static/av/cf165c173b0c534c4624.jpg","Следопыт Наездник на Дрейке • Пала в логове Гелларда · В миссии «По берегам подземных рек» обнаружила конвейер некроматонов и заражение некротическими осами. Пожертвовала собой, чтобы трёхметровый некромат"],["Эленвар «Пепельный Ястреб»","Герои","./static/av/cf1f1a9c2521e046ba85.jpg","Друид Круга Дикого Огня • Ветеран Аргиса · Вернулся живым из Аргиса, открыл сбор на туземскую турель (1000/1000), участвовал в поисках беглого доктора Миллера, а на рассвете 11.12 магией огня о"],["Торн","Павшие","./static/av/985a7101f04e6a7d96b0.jpg","Чародей Теневой Магии • Пал (обратился в шелкопряда) · В третий раз коснулся Белого Дерева — покрылся хитином и утратил память и личность. При отходе из логова Гелларда рассеял ускорение врага и был утащен"],["Хуан Гарсия","Павшие","./static/av/53b1256fd38370614adb.jpg","Авантюрист · Инициатор сбора на Ставку Разведки, охотник на Розана."],["Жан-Пьер «Молоточек»","Герои","./static/av/2a81f5a73d9fb3de67da.jpg","Волшебник (Архимаг ВГМ) · Основатель Великой Гильдии Магов (ВГМ) в таверне «Багровое озеро»."],["Ники Гринлиф","Павшие","./static/av/86926106eb5135d234cb.jpg","Друид Круга Луны • Пала в «Очищении Краггарда» · Добыла 4 пакета разведданных и карту шахт Краггарда; прикрывала штурм ритуального зала и погибла вместе с Иерахимом от «Огненного шара» Азалара Штайна"],["Нюкта","Герои","./static/av/9992afd3aaf040a698f3.jpg","Жрица Домена Упокоения · Была парализована и схвачена Геллардом в логове некроматонов, но спасена ценой жизни Ады Фейбл. Помогает Келгару и Люциусу разгребать последствия пред"],["Элвар Вас'Сар","Павшие","./static/av/9e9ef43b371c4b45c685.jpg","Монах · "],["Эорин","Павшие","./static/av/28c788f3c7096988ac3e.jpg","Следопыт Охотник • Пала 21.11.2026 · Погибла в Форте Рассветный, спасая мирных жителей."],["Тирия","Павшие","./static/av/794251dfc520aa7939ef.jpg","Монах Пути Кенсэя • Пала 15.11.2026 · Погибла в бою с Рыцарями Ясного Взора."],["Мари «Швея»","Павшие","./static/av/74d0fe70fcc945676589.jpg","Колдунья Исчадия • Пала 15.11.2026 · Погибла в схватке с Искадзиллой."],["Зоран Зелёная Кровь","Павшие","./static/av/b9fa43f0d03e1a2fade6.jpg","Авантюрист • Пал 24.10.2026 · Погиб в миссии «Предатель?» в районе Долвика."],["Леди Джейра Фрайлет Рассветная","Союзники",0,"Богиня Жизни • В Цитадели • Состояние стабильное"],["Эльмар Гартман","Союзники",1,"Маршал Цитадели (Глава Второй Экспедиции)"],["Король Крыс","Боссы",2,"Хтоническая тварь стоков Цитадели"],["Владыка разлома","Боссы",3,"Последний противник Долгой ночи."],["Командный Пункт","Постройки",4,"Штаб Второй Экспедиции, где четыре Маршала планируют операции, распределяют контракты и координируют вылазки."],["Лазарет","Постройки",5,"Лазарет был полностью уничтожен во время предательства и диверсии доктора Фулько Миллера. Требует полного восстановления с нуля."],["Таверна «Багровое озеро»","Постройки",6,"Штаб Великой Гильдии Магов (ВГМ) и СтройОтряда, место отдыха после вылазок."],["Библиотека Свитков","Постройки",7,"Хранилище и мастерская магических свитков."],["Осколок Мардиты","Артефакты",8,"Реликвия Гримуара. Хранит память о первой вахте."],["Перо Ворона","Артефакты",9,"Реликвия Гримуара. Чернила проступают на свитке ещё до возвращения отряда."],["Падение форта","Хроника",10,"Эндшпиль. Падение Форта Рассветного · 14.12.2026"],["Бродячая чаща","Хроника",11,"В сердце бродячей чащи и Сопровождение к Форту · 14.09.2026"],["Финн Сильвер","Герои","./static/av/76d3fcac4c1d389a476f.jpg","Чародей Теневой Магии · Чародей теней и ювелир, прошедший Кричащие болота и Кисар."],["Мортимер Крауч","Герои","./static/av/f90b061545052e81dbed.jpg","Колдун Ведьмовского Клинка · Участник вылазок в Краггард и против Лесной сестры."],["Ричард Своллоу","Павшие","./static/av/f6180eb5b70daebd2de5.jpg","Оккультист • Пал 03.11.2026 · Пал при штурме анклава культа Джейры в Цитадели."],["Кселорин","Павшие","./static/av/bb8e6d77f9c2a5b373d9.jpg","Колдун / Воин • Пал 10.10.2026 · Погиб в схватке с кегадоровцами."],["Каскар Багровый","Павшие","./static/av/3176ad0aca2b29fd2203.jpg","Паладин Клятвы Мести • Пал 03.10.2026 · Пал в Улье Некрофей."],["Рагнар Каменный След","Павшие","./static/av/8dc672530649b0cf2d91.jpg","Воин Рыцарь Эха • Пал 03.10.2026 · Пал в Улье Некрофей."],["Розан Железный Клык","Павшие","./static/av/d7beec6fbd9823f84775.jpg","Варвар • Пал 27.09.2026 (Осквернён) · Пал и воскрес как Искажённый; упокоен в кислоте."],["Ингвар Улгорд","Павшие","./static/av/158e58ef710e4377b15e.jpg","Друид Круга Земли • Пал 11.09.2026 · Погиб при срыве ритуала Шибайлы."],["Лиссиль Люминель","Герои","./static/av/9c567c172622815e3bf5.jpg","Штормовой чародей • Сестра Люциуса (Воскрешена Джейрой) · Оставила котёнка Санни у комнаты Келгара и в одиночку ушла в Бурю Аргиса спасать брата и друзей. Погибла в бою, но Леди Джейра сочла её достойной воск"],["Эфос","Герои","./static/av/e181cac318ae46e9b78b.jpg","Боец Авангарда • Ветеран Аргиса и Звёздного Храма · Прошёл Катакомбы Звёздного Храма и смертельную миссию в Буре Аргиса, вернувшись в Цитадель живым вместе с Леди Джейрой."],["Рудра","Павшие","./static/av/589234cf6056ccc08f7d.jpg","Боец Авангарда • Пала в «Очищении Краггарда» · Ветеран «Тирании V» (лично перерубила сэра Килана и вынесла пленного сэра Термана из «Мантикоры-Северный»). В ритуальном зале под Краггардом прорвалас"],["Веспа","Герои","./static/av/ac93b8aca08bfdfede80.jpg","Колдун Архифеи · Пришла в замок вскоре после заключения соглашения с феями. В её белых волосах запутались сухие цветы и веточки. Часто бывает в компании фей, но о прир"],["Азалия","Герои","./static/av/a009abc4887c24908657.jpg","Следопыт • Убийца чудовищ · Училась читать карты, скрываться и вести переговоры. Верит, что даже самый искусный воин может стать музыкантом или художником. На Мардите хочет доказ"]];
const section=document.querySelector('#tab-cards'),root=section.attachShadow({mode:'open'});
root.innerHTML='<link rel="stylesheet" href="./cards/grimoire.css"><div></div><dialog></dialog>';
const ui=root.querySelector('div'),dialog=root.querySelector('dialog'),$=s=>root.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const base={bag:[1,3,7,9,13,16,19,25,30,3,9],deck:[1,3,7,9,16,30],packs:3,wins:0};
let s=base,faces=[],face=0,mode='Альбом',filter='Все',draft=null,bot=null,err='',busy=false,client,gameKey='',loading=true;
const marks=['☀ Свет','☾ Тень','✦ Искра'],talents=['Стойкость','Возмездие','Натиск'],desc=['Всегда 4 силы до преимущества знака.','3 силы. После проигранного раунда получает ещё 3.','5 силы. После выигранного раунда теряет 2.'];
const kind=i=>Math.floor(i/3)%3;
function power(i,j,prev){return [4,3+(prev===-1?3:0),5-(prev===1?2:0)][kind(i)]+((i-j+60)%3===1?3:0)}
const count=i=>s.bag.filter(v=>v===i).length;
const card=i=>i===0&&faces[face]?[faces[face].name,'Личная',faces[face].pic||cards[0][2],cards[0][3]]:cards[i];
const name=i=>esc(card(i)[0]),rarity=i=>!i?'Личная':i%10===0?'Легендарная':i%5===0?'Редкая':'Обычная';
const btn=(a,t,x='',off=false,cls='')=>`<button class="${cls}" data-a="${a}" data-x="${x}" ${off?'disabled':''}>${t}</button>`;
function tile(i,act='zoom',locked=false){
 const [title,type,img]=card(i);
 return `<button class="tile suit${i%3} ${i%5===0?'rare':''} ${locked?'locked':''}" data-a="${act}" data-x="${i}" aria-label="${esc(title)}">
 <span class="art" ${typeof img==='number'?`style="background-position:${img%4*100/3}% ${Math.floor(img/4)*50}%"`:''}>${typeof img==='string'?`<img src="${esc(img)}" alt="" referrerpolicy="no-referrer" loading="lazy">`:''}</span>
 <b class="power">${[4,3,5][kind(i)]}</b><span class="mark">${marks[i%3].split(' ')[0]}</span>
 <span class="label"><small>${type} ${i%5===0?'◆':''}</small><strong>${esc(title)}</strong><em>${talents[kind(i)]}</em></span>
 ${act==='zoom'?(locked?'<span class="tag">Не собрано</span>':count(i)>1?`<span class="tag">×${count(i)}</span>`:''):''}</button>`;
}
const grid=(ids,a='zoom')=>`<div class="grid">${ids.map(i=>tile(i,a,a==='zoom'&&!count(i))).join('')}</div>`;
const title=(t,r='')=>`<div class="line"><h2>${t}</h2>${r}</div>`;
const unique=()=>[...new Set(s.bag)].sort((a,b)=>a-b);
function show(html){dialog.innerHTML='<div class="close">'+btn('close','Закрыть ×')+'</div>'+html;if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function zoom(i){
 const h=card(i);
 show(`<div class="detail">${tile(i,'close')}<div><small>${rarity(i)} · ${marks[i%3]}</small><h2>${esc(h[0])}</h2><p>${esc(h[3])}</p><b>${talents[kind(i)]}</b><p>${desc[kind(i)]} Против знака «${marks[(i+2)%3]}» ещё +3.</p><p>${count(i)?'В коллекции ×'+count(i):'Пока нет в коллекции'}</p>${count(i)?btn('edit','В редактор колоды',i,false,'gold'):''}</div></div>`)
}
function album(){
 const all=cards.map((_,i)=>i).filter(i=>i||count(0)).sort((a,b)=>Number(!!count(b))-Number(!!count(a))||a-b);
 return title('Коллекция',`<select aria-label="Фильтр карт" id="filter">${['Все','Собраны','Повторы',...new Set(all.map(i=>card(i)[1]))].map(t=>`<option ${filter===t?'selected':''}>${t}</option>`).join('')}</select>`)+
 (count(0)?`<div class="line personal"><span>Знамя героя · одна карта в колоде</span>${faces.length?`<select id="face" aria-label="Портрет героя">${faces.map((c,i)=>`<option value="${i}" ${face===i?'selected':''}>${esc(c.name)}</option>`).join('')}</select>`:''}</div>`:'')+
 '<p>Нажми на карту, чтобы узнать её историю и эффект. Серые карты ещё предстоит собрать.</p>'+grid(all.filter(i=>filter==='Все'||filter==='Собраны'&&count(i)||filter==='Повторы'&&count(i)>1||filter===card(i)[1]))
}
function editor(){
 draft??=s.deck.slice();
 return title('Колода · '+draft.length+'/6',btn('save','Сохранить','',draft.length!==6,'gold'))+'<p>Выбери шесть разных карт. Нажми на карту в колоде, чтобы вернуть её в альбом. Текущая дуэль сохранит прежний состав.</p>'+grid(draft,'remove')+title('В запасе',btn('reset','Сбросить'))+grid(unique().filter(i=>!draft.includes(i)),'add')
}
const opts=ids=>ids.map(i=>`<option value="${i}">${name(i)}</option>`).join('');
function market(){
 if(!s.me)return title('Обмен')+'<p>Обмен доступен после входа. На рынок можно выставить только повторы.</p>'+btn('login','Войти');
 let dup=unique().filter(i=>i&&count(i)>1);
 return title('Обмен',btn('read','Обновить'))+'<p>Последняя копия и личная карта останутся у тебя. Новое предложение заменит старое. Пока сделка не состоялась, карты остаются у владельцев.</p>'+
 (dup.length?`<div class="line box"><label>Отдаю <select id="give">${opts(dup)}</select></label><label>Ищу <select id="want">${opts(cards.map((_,i)=>i).filter(Boolean))}</select></label>${btn('offer','Предложить','','','gold')}</div>`:'<p>Повторов пока нет. Открой набор.</p>')+
 (s.market||[]).map(o=>`<div class="line box"><span>${o.owner===s.me?'Ты':'Игрок №'+o.owner} · отдаёт <b>${name(o.give)}</b> за <b>${name(o.want)}</b></span>${o.owner===s.me?btn('withdraw','Снять'):btn('ask',count(o.want)>1?'Обменять':'Нет повтора',o.id,count(o.want)<2)}</div>`).join('')+(!s.market?.length?'<p>На рынке пока нет предложений.</p>':'')
}
function history(g){
 return g.rounds.map(([a,b,x,y],i)=>{
 const mine=g.a===s.me||g.bot;
 return `<div class="record"><small>${i+1}</small><span>${name(mine?a:b)}</span><b>${mine?x:y} · ${mine?y:x}</b><span>${(mine?b:a)===0?'Знамя героя':name(mine?b:a)}</span></div>`
 }).reverse().join('')
}
function duel(){
 const g=bot||s.battle;
 if(g){
 if(!g.b)return title('Стол №'+g.id,btn('leave','Закрыть стол'))+'<p>Ждём соперника. Отправь другу ссылку на игру и номер стола. Он сможет присоединиться в разделе «Дуэль».</p>'+btn('copy','Скопировать ссылку');
 const seat=g.bot||s.me===g.a,done=g.done;
 return title((g.bot?'Тренировка с Вороном':'Стол №'+g.id)+' · '+(seat?g.wa:g.wb)+' : '+(seat?g.wb:g.wa),btn(g.bot?'stop':'quit',done?'К столам':g.bot?'Завершить':'Сдаться'))+
 (done?`<h2>${g.wa===g.wb?'Ничья':g.wa>g.wb?'Победа!':'Ворон победил'}</h2>`:g.chosen!=null?'<p>Твой ход скрыт. Ждём соперника…</p>'+btn('read','Проверить ход'):`<p>Раунд ${g.rounds.length+1} · выбери карту. Повторно сыграть её в этой дуэли нельзя.</p>${grid(g.hand,g.bot?'botplay':'play')}`)+history(g)
 }
 return title('Дуэль',btn('read','Обновить'))+'<p>Выиграй три раунда или веди по счёту после пяти. Соперник выбирает карту вслепую. За дуэль карты не списываются.</p><div class="line">'+btn('train','Против Ворона')+(s.me?btn('host','Открыть стол','','','gold'):btn('login','Войти для PvP'))+'</div>'+
 (s.lobby||[]).map(r=>`<div class="line box">Стол №${r.id} · игрок №${r.a}${btn('join','Присоединиться',r.id)}</div>`).join('')+
 (s.recent||[]).map(r=>`<details><summary>Стол №${r.id} · ${r.result===s.me?'Победа':r.result===0?'Ничья':'Поражение'} · ${r.a===s.me?r.wa:r.wb} : ${r.a===s.me?r.wb:r.wa}</summary>${history(r)}</details>`).join('')
}
function paint(){
 const open=$('details.rules')?.open;
 ui.innerHTML=`<section class="banner"><small>Вторая экспедиция　 /　 Издание I</small><h1>Гримуар Мардиты</h1>
 <div class="line"><span>${unique().filter(Boolean).length} / 48 карт　 ·　 ${s.wins} побед</span>${btn('pack','Открыть набор · '+s.packs,'',!s.packs||loading,'gold')}</div></section>
 <div class="tabs">${['Альбом','Колода','Дуэль','Обмен'].map(t=>btn('page',t,t,false,mode===t?'active':'')).join('')}</div>
 <div class="line status"><small>${loading?'Проверяем кабинет…':s.me?'Игрок №'+s.me+' · Один набор каждый день в 00:00 МСК':'Гостевая игра · прогресс до перезагрузки'}</small>${s.me?btn('read','↻ Обновить'):btn('login','Войти')}</div>
 ${err?`<p class="notice" role="status">${esc(err)}</p>`:''}
 <details class="rules" ${open?'open':''}><summary>Как играть · ☀ Свет сильнее ✦ Искры, ✦ Искра сильнее ☾ Тени, ☾ Тень сильнее ☀ Света</summary>
 <p>Преимущество знака даёт +3. Побеждает большая сила. При равенстве никто не получает очко. После ничьей эффекты победы и поражения сбрасываются.</p><p>Стойкость даёт 4 силы. Возмездие даёт 3, после поражения 6. Натиск даёт 5, после победы 3. Ворон выбирает случайную карту из своей руки. В дуэли с игроком оба хода раскрываются вместе.</p>
 <p>В наборе 5 разных карт, минимум одна редкая или легендарная. Редкость отмечена ромбом. Персональная карта выдаётся за согласованного героя. Для героев без портрета используется герб. Наборы бесплатные, очки снабжения и листы героев не затрагиваются.</p></details>
 ${mode==='Колода'?editor():mode==='Обмен'?market():mode==='Дуэль'?duel():album()}
 <footer><a href="#night">Архив · Долгая ночь</a></footer>`
}
function reveal(ids){show('<small>Издание I · пять карт</small><h2>Новый набор</h2>'+grid(ids)+btn('close','В альбом','','','gold'))}
function pick(a){return a.splice(Math.floor(Math.random()*a.length),1)[0]}
function practice(i){
 const g=bot,j=pick(g.foe),last=g.rounds.at(-1),v=last?Math.sign(last[2]-last[3]):0,a=power(i,j,v),b=power(j,i,-v);
 g.rounds.push([i,j,a,b]);g.hand=g.hand.filter(k=>k!==i);if(a>b)g.wa++;if(b>a)g.wb++;g.done=Math.max(g.wa,g.wb)===3||g.rounds.length===5;
}
async function rpc(act='read',payload={},silent=false){
 if(busy)return;busy=true;const old=JSON.stringify(s);
 if(!silent)err='';
 try{
 client=window.getNightClient()||await waitForRootSupabase();
 if(!client)throw Error('Кабинет временно недоступен. Доступна тренировка.');
 const {data:{session}}=await client.auth.getSession();
 if(!session){if(gameKey){s=structuredClone(base);faces=[];gameKey='';draft=null;bot=null;face=0}return}
 if(gameKey&&session.user.id!==gameKey){s=structuredClone(base);faces=[];draft=null;bot=null;face=0;gameKey='';act='read'}
 const {data,error}=await client.rpc('av_cards',{act,payload:{rev:s.rev,...payload,faces:!silent&&act==='read'?'yes':'no'}});
 if(error)throw error;
 gameKey=session.user.id;
 if(!silent&&act==='read'){
 faces=(data.heroes||[]).map(h=>({...h,pic:h.portrait||db.heroes.find(k=>k.cabinetCharId===h.id)?.img}));
 if(face>=faces.length)face=0;
 }
 delete data.heroes;s=data;
 if(act==='deck'){draft=null;err='Колода сохранена.'}
 if(act==='pack'){mode='Альбом';filter='Все';reveal(s.prize)}
 if(act==='play'&&!s.battle)mode='Дуэль';
 }catch(e){err=e.message||'Нет связи. Обнови Гримуар.'}
 finally{busy=false;loading=false;if(!silent||old!==JSON.stringify(s)||err)paint()}
}
root.onchange=e=>{if(e.target.id==='filter'){filter=e.target.value;paint()}if(e.target.id==='face'){face=+e.target.value;paint()}};
root.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-a]');if(!b)return;
 const a=b.dataset.a,i=Number(b.dataset.x);
 if(a==='close'){dialog.close();return}
 if(a==='zoom'){zoom(i);return}
 if(busy)return;
 err='';
 if(a==='page'){mode=b.dataset.x;if(s.me&&['Дуэль','Обмен'].includes(mode)){paint();return rpc()}}
 else if(a==='login'){window.openCabinetModal();return}
 else if(a==='edit'){dialog.close();mode='Колода';draft??=s.deck.slice();if(!draft.includes(i)&&draft.length<6)draft.push(i);else if(!draft.includes(i))err='Убери одну карту, затем выбери нужную в запасе.'}
 else if(a==='add'){if(draft.length===6)err='Сначала убери карту из колоды.';else draft.push(i)}
 else if(a==='remove')draft=draft.filter(x=>x!==i);
 else if(a==='reset')draft=null;
 else if(a==='save'){if(s.me)return rpc('deck',{deck:draft});s.deck=draft.slice();err='Учебная колода сохранена.'}
 else if(a==='pack'){
 if(s.me)return rpc('pack');
 if(!s.packs)return;const pool=cards.map((_,i)=>i).slice(1),ids=Array.from({length:5},()=>pick(pool));if(!ids.some(v=>v%5===0))ids[4]=5*(1+Math.floor(Math.random()*9));s.bag.push(...ids);s.packs--;mode='Альбом';filter='Все';reveal(ids)
 }
 else if(a==='train'){const pool=cards.map((_,i)=>i).slice(1);bot={bot:true,hand:s.deck.slice(),foe:Array.from({length:6},()=>pick(pool)),rounds:[],wa:0,wb:0,b:true}}
 else if(a==='botplay')practice(i);
 else if(a==='stop')bot=null;
 else if(a==='copy'){const link=location.origin+location.pathname+'#cards';try{await navigator.clipboard.writeText('Гримуар Мардиты · Дуэль · стол №'+s.battle.id+' '+link);err='Ссылка и номер стола скопированы.'}catch{err=link}}
 else if(a==='quit'){show('<h2>Сдаться?</h2><p>Сопернику будет засчитана победа.</p>'+btn('leave','Да, сдаться'));return}
 else if(a==='ask'){const o=s.market.find(v=>v.id===i);show('<h2>Подтвердить обмен?</h2><p>Отдаёшь '+name(o.want)+', получаешь '+name(o.give)+'.</p>'+btn('trade','Обменять',i));return}
 else if(a==='offer')return rpc(a,{x:+$('#give').value,y:+$('#want').value});
 else if(a==='play'||a==='leave'){dialog.close();return rpc(a,{x:i,y:s.battle.id,round:s.battle.rounds.length})}
 else {dialog.close();return rpc(a,{x:i})}
 paint()
});
section.addEventListener('reopen',()=>rpc());
let wasOpen=false;
setInterval(()=>{
 if(!section.classList.contains('active')||document.hidden||dialog.open||busy)return;
 const cabinet=document.querySelector('#cabinetModal.open');
 if(cabinet){wasOpen=true;return}
 if(wasOpen){wasOpen=false;rpc();return}
 if(s.me&&!bot&&mode==='Дуэль'&&!err)rpc('read',{},true)
},5000);
root.addEventListener('error',e=>{const el=e.target;if(el.tagName==='IMG'&&!el.dataset.fallback){el.dataset.fallback='1';el.src=cards[0][2]}},true);
s=structuredClone(base);paint();rpc().then(()=>{
 if(client?.auth)client.auth.onAuthStateChange((event,session)=>{
  if(event==='SIGNED_OUT'||event==='SIGNED_IN'&&session?.user?.id!==gameKey)setTimeout(()=>{dialog.close();rpc()},50);
 });
});
})();
