const missions=[
 ['Горящий архив','Пламя уничтожения',25,30,15,'Лёгкая','Над Цитаделью поднимается чёрный дым. Среди обугленных тел стражников Эленвар узнаёт знакомый запах.','За каждый занятый тобой ряд +1 к счёту. После каждой пары сыгранных карт вспыхивает случайный занятый ряд. Все карты этого ряда с обеих сторон теряют 1 силу до конца раунда.'],
 ['Последний эксперимент','Ожившие предметы',30,50,25,'Средняя','В разгромленной лаборатории доктор заносит металлическую руку над Октавией Мендар. Со стола срывается в воздух пара ножниц.','Защити Октавию. Две карты в твоём Оплоте дают +5 к счёту. Каждая пара оживших предметов даёт доктору +2.'],
 ['Последний долг маршала','Фулько Миллер',40,80,40,'Высокая','За считаные секунды Миллер преодолел шесть сотен футов. Когда вы ворвались в кабинет, Шарль де Моррис-Тал уже сражался за свою жизнь.','Шарль даёт +4, если ты ведёшь в Авангарде. Миллер получает +3 за перевес в Дозоре.'],
 ['Врата катакомб','Фулько Миллер',60,140,70,'Босс','За этими воротами укрылись полторы тысячи человек. Отступать больше некуда. Трое солдат просят впустить их. Один из них не оставляет следов на снегу.','Если у Миллера есть Заговор, он получает +2 и ещё +1 за каждую твою карту на поле с базовой силой от 6 (до +3 дополнительно). Каждые шесть выложенных карт выбирай между погоней и обороной. Погоня даёт +2 в раунде, но стоит 6 прочности. Оборона чинит 2. За каждое заклинание Миллера врата теряют 2. При разрушении ворот ты проигрываешь.'],
]
const suits=['Архив','Предмет','Заклинание','Заговор']
const miller=[
 ['Ожившая рукопись',4,1,0,'Получает +3 к силе, если у Доктора на поле есть карта «Пылающий фолиант».',has=>3*has(1)],
 ['Пылающий фолиант',5,2,0,'Получает +1 к силе за каждую другую карту Архива на поле Доктора, максимум +3.',(h,n)=>Math.min(n(0)-1,3)],
 ['Хранитель пепла',4,0,0,'Получает +2 к силе за каждый другой ряд Доктора с картой Архива.',(h,n,a)=>2*(new Set(a.filter(i=>suit(i)===0).map(row)).size-1)],
 ['Обвал стеллажей',4,2,0,'Получает +3 к силе, если в твоём Оплоте не меньше 2 карт.',(h,n,a,b)=>3*(lane(b,2).length>=2)],
 ['Хирургические ножницы',4,0,1,'Получает +3 к силе, если у Доктора на поле есть карта «Операционный стол».',h=>3*h(6)],
 ['Колба с эфиром',4,1,1,'Получает +2 к силе, если у Доктора на поле есть карта «Хирургические ножницы» или «Облако смерти».',h=>2*(h(4)||h(15))],
 ['Операционный стол',5,2,1,'Получает +1 к силе за каждый другой Предмет на поле Доктора, максимум +3.',(h,n)=>Math.min(3,n(1)-1)],
 ['Железный шкаф',6,0,1,'Получает +1 к силе, если в твоём Авангарде больше карт, чем в Авангарде Доктора.',(h,n,a,b)=>Number(lane(b,0).length>lane(a,0).length)],
 ['Набор инструментов',3,1,1,'Даёт +1 к силе первым трём другим Предметам на поле Доктора.'],
 ['Длань Бигби',5,0,2,'Получает +2 к силе, если на твоём поле есть карта с базовой силой от 6.',(h,n,a,b)=>2*b.some(i=>basePower[i]>=6)],
 ['Силовая стена',5,2,2,'Получает +2 к силе, если у Доктора на поле есть карта «Отилюков шар» или «Трещина во вратах».',h=>2*(h(14)||h(16))],
 ['Электрический разряд',4,1,2,'Получает +3 к силе, если твой Дозор занят.',(h,n,a,b)=>3*!!lane(b,1).length],
 ['Магический полёт',4,1,2,'Получает +1 к силе за каждый занятый Доктором ряд, включая свой.',(h,n,a)=>new Set(a.map(row)).size],
 ['Лжестраж',5,0,3,'Получает +2 к силе, если у Доктора на поле есть карта «Перехваченный ворон» или Фулько Миллер.',h=>2*(h(18)||(h(19)||h(20)))],
 ['Отилюков шар',4,2,2,'Получает +3 к силе, если у Доктора на поле есть карта «Длань Бигби».',h=>3*h(9)],
 ['Облако смерти',4,1,2,'Получает +1 к силе за каждую карту в твоём Авангарде, максимум +3.',(h,n,a,b)=>Math.min(3,lane(b,0).length)],
 ['Трещина во вратах',5,2,3,'Получает +2 к силе, если у Доктора на поле есть карта «Лжестраж».',h=>2*h(13)],
 ['Сердце некроматона',4,0,3,'Получает +2 к силе, если у Доктора на поле есть Предмет. Получает +2 к силе, если у Доктора на поле есть Фулько Миллер.',(h,n)=>2*!!n(1)+2*(h(19)||h(20))],
 ['Перехваченный ворон',4,1,3,'Получает +3 к силе, если у Доктора на поле есть карта «Хранитель пепла» или «Лжестраж».',h=>3*(h(2)||h(13))],
 ['Фулько Миллер — Доктор',6,0,3,'Акт III · Получает +1 к силе, если у Доктора на поле есть Предмет. Получает +1 к силе, если у Доктора на поле есть Заклинание.',(h,n)=>Number(n(1)>0)+Number(n(2)>0)],
 ['Фулько Миллер — Некроматон',6,0,3,'Акт IV · Получает +1 к силе за каждое Заклинание на поле Доктора, максимум +2. Получает +1 к силе, если у врат осталось 10 прочности или меньше.',(h,n,a,b,game)=>Math.min(2,n(2))+Number(game.gate<=10)],
 ['Подложный приказ',6,0,3,'Акты I и II · Получает +1 к силе, если у Доктора на поле есть карта Архива. Получает +1 к силе, если у Доктора на поле есть Предмет.',(h,n)=>Number(n(0)>0)+Number(n(1)>0)]
]
const first=profiles.length,doctor=miller.map((c,j)=>first+j),suit=i=>i<first||i===223||isSpell(i)||combat.isToken(i)?-1:miller[i-first][3]
const bossForms=[first+19,first+20]
const isBoss=id=>bossForms.includes(id)
function enemyDeck(k){
 const pile=shuffle([...doctor.slice(0,19),k<2?first+21:bossForms[k-2]])
 // Same shuffled slots as a regular deck. Keep the one boss in the opening ten.
 const pos=pile.findIndex(isBoss)
 if(pos>=10)[pile[pos],pile[pos-10]]=[pile[pos-10],pile[pos]]
 return pile
}
for(const [name,value,r,s,detail] of miller){
 names[profiles.length]=name
 cards.push([name,suits[s],null,'Из колоды Фулько Миллера.'])
 talents.push(suits[s]);desc.push(detail)
 profiles.push([suits[s],value,'',r,detail]);basePower.push(value)
}

const mutant040=first+miller.length
if(mutant040!==223)throw Error("Campaign token ID collision")
cards.push(["Экспериментальный мутант","Призыв","/cards/summons/mutant.webp?v=028","Временное существо"])
profiles.push(["Призыв",1,"token",1,"Временное существо. Не входит в колоду, сброс или перенос между раундами. Максимум +2 силы от постоянных аур."])
names.push(cards[mutant040][0]);basePower.push(1);talents.push("Призыв");desc.push(profiles[mutant040][4])


const isSummon=i=>i===mutant040||combat.isToken(i)
const summonArt={400:"rat-swarm",401:"mutant",402:"necromechanical",403:"necromechanical",404:"cultist",405:"rat-swarm",406:"rat-swarm",407:"infected",408:"garrison",409:"necrofae-v2",410:"necrofae-v2",411:"forest-fae-v2",412:"forge-golem",413:"unborn-shadow",414:"unborn-shadow"}
for(const id of combat.tokenIds){
 const c=combat.summonCards[id],p=combat.summonProfiles[id];
 while(cards.length<id){const n=cards.length;cards.push(["—"+n,"","", ""]);profiles.push(["",0,"",0,""]);basePower.push(0);talents.push("");desc.push("");names.push("—"+n)}
 cards[id]=[c[0],c[1],"/cards/summons/"+summonArt[id]+".webp?v=028",c[3]]
 profiles[id]=[p[0],Math.max(1,p[1]-1),p[2],p[3],"Временное существо. Не входит в колоду, сброс или перенос между раундами. Максимум +2 силы от постоянных аур."]
 names[id]=c[0];basePower[id]=profiles[id][1];talents[id]=p[0];desc[id]=profiles[id][4]
}

for(const id of combat.newSpellIds){
 const c=combat.summonCards[id],p=combat.summonProfiles[id];
 cards[id]=c;profiles[id]=p;names[id]=c[0];basePower[id]=p[1];talents[id]=p[0];desc[id]=p[4]
}
const summonDescriptions={"5": "Снижает силу каждой карты противника в противоположном ряду на 1. Если на поле противника есть «Сэр Альдор Стремительный», получает +3 к силе. Иначе получает +1 к силе, если в своём ряду нет других самостоятельных карт.", "11": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт. Получает +2 к силе, если на поле противника есть Абрайл \"Барон\" Вольфгард.", "12": "Получает +2 к силе, если в своём ряду ровно 2 самостоятельные карты. Получает +2 к силе, если на поле противника есть «Геллард (Трёхметровый Некроматон)».", "17": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт. Получает +2 к силе, если на твоём поле есть «Ставка Разведки».", "19": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт.", "21": "Получает +2 к силе, если в своём ряду нет других самостоятельных карт или в противоположном ряду ровно 1 самостоятельная карта. Получает +2 к силе, если на поле противника есть рыцарь Ясного Взора.", "36": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт. Получает +2 к силе, если на твоём поле есть «Осколок Мардиты». Если «Волшебная стрела» наносит урон 2 разным картам, первый союзный маг получает +1 к силе до конца раунда. Если урон получили 3 карты, бонус равен +2.", "39": "Получает +2 к силе, если в своём ряду ровно 2 самостоятельные карты. Получает +2 к силе, если на поле противника есть «Кегадор, Второе Солнце».", "62": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт.", "68": "При выходе выманивает выбранного врага из Оплота в Дозор и наносит ему 1 урон. Получает +1 к силе, если в своём ряду нет других самостоятельных карт. Пропускает богов и боссов Хроник.", "81": "При выходе наносит по 1 урону первым двум врагам в Дозоре. Получает +1 к силе, если в своём ряду ровно 3 самостоятельные карты. Пропускает богов и боссов Хроник.", "93": "При выходе оттесняет первого врага из Авангарда в Дозор. Получает +2 к силе, если в своём ряду нет других самостоятельных карт. Пропускает богов и боссов Хроник.", "96": "Получает +2 к силе, если в своём ряду ровно 2 самостоятельные карты.", "105": "Даёт +4 к силе первым двум непризванным союзным картам, в чьих рядах нет других самостоятельных карт. Сам бог занимает место в ряду.", "107": "Даёт +4 к силе первой непризванной союзной карте в Дозоре. В Авангарде и Оплоте даёт +2 к силе первым двум непризванным союзным картам каждого ряда, если в этом ряду не меньше двух самостоятельных карт.", "110": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт. Получает +2 к силе, если в своём ряду есть другая самостоятельная карта, а на твоём поле есть «Сэр Мэритан Ясный».", "123": "Получает +3 к силе, если в своём ряду нет других самостоятельных карт. Получает +1 к силе, если на твоём поле есть «Элвар Вас'Сар».", "124": "Получает +2 к силе, если противоположный ряд занят, а в своём ряду не больше 2 самостоятельных карт.", "127": "Защищает свой ряд от снижения силы. Получает +2 к силе, если в своём ряду ровно 2 самостоятельные карты.", "131": "Получает +2 к силе, если в противоположном ряду 1 или 2 самостоятельные карты. Получает +2 к силе, если на твоём поле есть «Феодорикс Несущий Свет».", "134": "Получает +3 к силе против одной самостоятельной карты в противоположном ряду или +2 против двух самостоятельных карт. При выходе может нанести 1 урон единственной самостоятельной карте в противоположном ряду.", "157": "Получает +3 к силе, если на твоём поле есть «Магистр Виллиам Хилл». Получает +1 к силе, если в своём ряду нет других самостоятельных карт.", "162": "Получает +2 к силе, если в своём ряду ровно 2 самостоятельные карты.", "164": "Получает +3 к силе, если на поле противника есть рыцарь Ясного Взора или в противоположном ряду ровно 1 самостоятельная карта.", "194": "Получает +3 к силе, если в его ряду нет других самостоятельных союзных карт.", "26": "При выходе призывает одну Крысиную стаю силой 1 в свой ряд.", "67": "При выходе призывает Экспериментального мутанта силой 1 в свой ряд. При успешном Рассеивании магии первый из союзников (Фулько или Амидэль) получает переданную силу и ещё +1 до конца раунда.", "95": "При выходе призывает двух Некромеханических слуг силой 1. Получает +1 за каждую другую карту из группы Павшие, максимум +2.", "119": "При выходе призывает Культиста силой 2. Снижает силу первых двух карт противника с базовой силой от 5 на 3; с Ингваром или Хубертом — на 4.", "120": "При выходе призывает две Крысиные стаи силой 1. Даёт +2 первой самостоятельной союзной карте в ряду с не менее чем 3 существами.", "122": "При выходе призывает Заражённое существо силой 1. Получает +2 при наличии Ингвара Улгорда.", "125": "При выходе призывает Бойца гарнизона силой 2. Получает +2 при наличии Капитана Северина Крейна.", "130": "При выходе призывает двух Некрофей силой 1. Получает +2 при наличии Рагнара или Каскара.", "148": "При выходе призывает Лесную фею силой 1. Получает +2 при наличии Принцессы Мухоловки.", "1": null, "9": null, "10": null, "56": null, "79": null, "82": null, "87": null, "99": null, "103": null, "90": null, "100": null};

const balance030Descriptions={
   24:"Выбери обычную или редкую союзную карту с базовой силой до 6 из погибших или сброса. Возвращает её без урона; Павшим дополнительно даёт +2 силы. Даёт +1 первым двум самостоятельным союзникам с базовой силой до 5, Павшим — +2 вместо +1. Эффекты при выходе не повторяются.",
   59:"При выходе выбери и казни обычную или редкую карту противника в любом ряду. Не действует на богов и призванных существ. Игнорирует щит и магическую защиту.",
   100:"Даёт +1 силы каждой другой союзной постройке и Келгару.",
   118:"Даёт +5 силы первому защитнику ряда и +3 первым двум самостоятельным союзникам в защищённых рядах. Если таких союзников меньше двух, оставшиеся бонусы дают +2 самостоятельным союзникам вне защищённых рядов.",
   119:"При выходе призывает Культиста силой 2. Снижает силу первых трёх карт противника с базовой силой от 5 на 3; с Ингваром или Хубертом — на 4.",
   192:"При выходе получает щит 2. Выбранному союзнику в Авангарде даёт +1 силы и щит 3.",
   193:"Выбери самостоятельного союзника: исцеляет до 3 урона и даёт +2 силы.",
   194:"Получает +3 силы, если в своём ряду одна или две самостоятельные карты (включая себя); +1, если ровно три.",
   197:"Выбери союзника: даёт +2 силы и щит 2.",
   198:"Выбери до двух самостоятельных союзников: первый исцеляется на 3, второй — на 2; оба получают +2 силы."
  };
function synchronizedDescription(i,old){return (i===106?"При выходе призывает в свой ряд Кузнечного голема силой 2. Даёт +3 силы первым двум союзным постройкам. Даёт +2 силы первым двум самостоятельным союзникам, не являющимся постройками, в рядах с постройкой или големом.":balance030Descriptions[i]||summonDescriptions[i]||(Object.hasOwn(summonDescriptions,i)?old+" Аура усиливает максимум одно призванное существо.":old)).replace(/снижения силы/gi,"истощения").replace(/снижение силы/gi,"истощение").replace(/снижает силу/gi,m=>m[0]===m[0].toUpperCase()?"Снижает силу (истощение)":"снижает силу (истощение)") }

// Select rules synchronously for each request. Old saves keep their original powers.

function useCampaignRules(modern,supply1=true,patch613=true,patch614=true,patch616=true,patch617=true,patch019=true,patch013=true,patch017=true,patch018=true,patch022=true,patch023=true,patch024=true,fulko040=true,unified041=true,godLab043=true,balance045=true,rework046=true,balance047=true){
 const catalogue=modern?(unified041?combat.units:combat.legacyUnits):oldUnits
 catalogue.forEach((p,i)=>{
  if(modern)p=combat.cardProfile024(i,p,patch024); if(modern)p=combat.cardProfile023(i,p,patch023); if(modern)p=combat.cardProfile018(i,p,patch018); if(modern)p=combat.cardProfile017(i,combat.knightProfile019(i,p,patch019),patch017)
  if(modern&&!patch013&&(i===29||i===127))p=[...p.slice(0,3),2,...p.slice(4)]
  if(modern&&i===67&&!patch022)p=[p[0],4,p[2],p[3],'При выходе отключает способность выбранной обычной карты противника. При розыгрыше «Рассеивания магии» первый из союзников (Фулько Миллер или Амидэль) получает переданную силу и ещё +1 к силе до конца раунда.']
  if(modern&&i===68&&!patch022)p=[...p.slice(0,4),'При выходе выманивает первого врага из Оплота в Дозор и наносит ему 1 урон. Получает +1 к силе, если в своём ряду нет других карт. Пропускает богов и боссов Хроник.']
  if(modern&&i===67&&fulko040)p=[...p.slice(0,4),"При выходе призывает Экспериментального мутанта силой 1 в свой ряд. При розыгрыше «Рассеивания магии» первый активный союзник (Фулько Миллер или Амидэль) получает переданную силу и ещё +1 до конца раунда."]
  if(modern&&unified041)p=[i===24?"Благословение Рассвета":i===106?"Живая кузня":p[0],...p.slice(1,4),({"17": "При выходе может вернуть выбранного перемещённого союзника в родной ряд без урона. Получает +2 силы, если на твоём поле есть «Ставка Разведки». Не действует на богов, призванных существ и боссов.", "93": "При выходе может оттеснить выбранного врага из Авангарда в Дозор и нанести ему 1 урон. Получает +2 силы, если в своём ряду нет других самостоятельных карт. Не действует на богов, призванных существ и боссов.", "188": "При выходе может переместить выбранного врага на один ряд назад и нанести ему 1 урон: из Авангарда в Дозор или из Дозора в Оплот. Получает +1 силы, если на твоём поле есть другой Мутант Мардиты. Не действует на богов, призванных существ и боссов."}[i]||synchronizedDescription(i,p[4]))+([5, 7, 9, 10, 14, 25, 29, 35, 51, 55, 56, 58, 75, 79, 80, 82, 85, 90, 101, 103, 111, 126, 127, 137, 159] .includes(i)?" Постоянная аура ряда действует только в родном ряду.":"")]
  if(modern&&unified041&&godLab043&&{"108": "При выходе наносит 3 урона здоровым и 4 раненым врагам, до трёх целей. За каждую погибшую цель дополнительно наносит 2 урона слабейшему оставшемуся врагу, максимум два дополнительных удара. Даёт +2 силы первым двум союзным картам с атакующей способностью.", "113": "При выходе призывает две Тени Нерождённого силой 4. При первом последующем розыгрыше самостоятельной союзной карты с базовой силой до 4 включительно каждая живая Тень получает +1 силы.", "114": "При выходе активирует одну руну, а также по руне за каждое разыгранное в этом раунде заклинание и активного союзного мага на поле. В дальнейшем активирует руну при розыгрыше заклинания или мага. Каждая руна наносит 4 урона сильнейшему небожественному врагу. Максимум 4 руны за раунд.", "118": "Благословляет до трёх самостоятельных небожественных союзников в защищённых рядах, отдавая приоритет защитникам. Каждый получает +3 силы, исцеление 2 урона и защиту от гибели один раз. Благословение может сработать и при последующих розыгрышах карт."}[i])p=[...p.slice(0,4),{"108": "При выходе наносит 3 урона здоровым и 4 раненым врагам, до трёх целей. За каждую погибшую цель дополнительно наносит 2 урона слабейшему оставшемуся врагу, максимум два дополнительных удара. Даёт +2 силы первым двум союзным картам с атакующей способностью.", "113": "При выходе призывает две Тени Нерождённого силой 4. При первом последующем розыгрыше самостоятельной союзной карты с базовой силой до 4 включительно каждая живая Тень получает +1 силы.", "114": "При выходе активирует одну руну, а также по руне за каждое разыгранное в этом раунде заклинание и активного союзного мага на поле. В дальнейшем активирует руну при розыгрыше заклинания или мага. Каждая руна наносит 4 урона сильнейшему небожественному врагу. Максимум 4 руны за раунд.", "118": "Благословляет до трёх самостоятельных небожественных союзников в защищённых рядах, отдавая приоритет защитникам. Каждый получает +3 силы, исцеление 2 урона и защиту от гибели один раз. Благословение может сработать и при последующих розыгрышах карт."}[i]];
  if(modern&&unified041&&balance045){const desc045={"104": "Даёт +2 силы первой союзной карте помимо бога в каждом занятом ряду. Если заняты все три ряда, даёт им +4 вместо +2.", "108": "При выходе наносит 3 урона здоровым и 4 раненым врагам, до трёх целей. За каждую погибшую цель дополнительно наносит 2 урона слабейшему оставшемуся врагу, максимум два дополнительных удара. Даёт +3 силы первым двум союзным картам с атакующей способностью.", "114": "При выходе активирует одну руну, а также по руне за каждое разыгранное в этом раунде заклинание и активного союзного мага на поле. В дальнейшем активирует руну при розыгрыше заклинания или мага. Каждая руна наносит 3 урона сильнейшему доступному врагу. Максимум 4 руны за раунд.", "117": "Снижает силу первых трёх карт в Дозоре противника на 2 (на 3, если у тебя есть другая карта в Дозоре). Дополнительно снижает силу первой вражеской карты в Авангарде и первой в Оплоте на 1. Защита ряда отменяет снижение."};if(desc045[i])p=[...p.slice(0,4),desc045[i]]}
  if(modern&&unified041&&rework046){const desc046={"14": "При выходе наносит 1 урон слабейшему существу противника (кроме богов, призывов и сюжетных боссов). Если урон прошёл сквозь щит, накладывает Хрупкость. Мари «Швея» по-прежнему наносит 3 урона вместо 2, если Торн на поле.", "28": "После выхода Командного Пункта первая следующая сыгранная союзная карта в каждом из двух других рядов получает +2 силы до конца раунда. Не усиливает богов и призывы; каждый ряд срабатывает один раз за раунд.", "25": "Получает +2 силы. Даёт +3 первой союзной карте, кроме богов и призывов, в каждом другом ряду. При выходе лечит до 2 урона первой раненой союзной карте в каждом другом ряду (кроме богов и призывов). Постоянная аура ряда действует только в родном ряду.", "26": "При выходе призывает одну Крысиную стаю в свой ряд. Пока Король Крыс на поле, союзные Крысиные стаи получают +1 силы. Действует общий предел усиления призывов.", "95": "При выходе призывает двух Некромеханических слуг в свой ряд. Каждый получает +1 силы за каждую другую союзную карту группы «Павшие» на поле, максимум +2. Действует общий предел усиления призывов.", "194": "При выходе перемещается в ряд с наименьшим числом союзных карт, не считая богов и призывов. При равенстве сохраняет свой исходный ряд, если он среди наименее занятых; иначе первым выбирает Авангард. Получает щит на 2 урона. Если он один среди непризванных карт в своём ряду, получает +2 силы.", "65": "При выходе лечит до 2 урона у двух самых раненых союзников, кроме богов и призывов. Первые две другие союзные непризванные карты (кроме богов) в его ряду получают +2 силы. Получает +2 силы при наличии любой союзной постройки.", "159": "При выходе накладывает Хрупкость на первые две вражеские карты без Хрупкости, кроме богов, призывов и сюжетных боссов. Когда у врага срабатывает Хрупкость, Ривер получает +2 силы до конца раунда, максимум два раза за раунд.", "63": "При выходе, если до его розыгрыша противник вёл по счёту, получает +3 силы до конца раунда. Иначе даёт щит на 3 урона слабейшему союзнику, кроме богов и призывов; если подходящих союзников нет, щит получает сама.", "82": "Защищает свой исходный ряд от снижения силы, но не от урона. Первые две другие союзные непризванные карты (кроме богов) в этом ряду получают +1 силы. Постоянная аура ряда действует только в родном ряду."};if(desc046[i])p=[...p.slice(0,4),desc046[i]]}
  if(modern&&unified041&&combat.pre047[i]){
   if(balance047)p=catalogue[i]
   else if(patch019)p=combat.pre047[i]
  }
  profiles[i]=p
  talents[i]=p[0];basePower[i]=i===79&&!patch613?4:p[1];desc[i]=modern&&(!supply1||!patch613||i===61&&!patch614||i===60&&!patch616||(i===55||i===75)&&!patch617)?combat.legacyDescription(i,supply1):p[4]
 })
}
function campaign(game,boards=game.boards){
 return combat.campaign(game,boards,{profiles,basePower,row,cards,ordinaryIds,doctor,penaltyTargets,penalty,rowProtected,first,suit,miller})
}
useCampaignRules(true)
// Doctor cards follow the same rank-based modifiers as ordinary units.
function power(i,a,b,game=g){
 if(i<first||isSpell(i)||isSummon(i))return strength(i,a,b)
 const has=j=>a.includes(first+j),count=s=>a.filter(x=>suit(x)===s).length
 const tools=has(8)&&a.filter(x=>suit(x)===1&&x!==first+8).slice(0,3).includes(i)
 return strength(i,a,b)+Number(tools)+(miller[i-first][5]?.(has,count,a,b,game)||0)
}
const pick=a=>a[Math.floor(Math.random()*a.length)]
function shuffle(a){
 a=a.slice()
 for(let n=a.length-1;n>0;n--){let j=Math.floor(Math.random()*(n+1));[a[n],a[j]]=[a[j],a[n]]}
 return a
}
// Only newly started campaign games use these rules. Row protection blocks the penalty.
const weaknessNames=['Огненная ловушка','Мёртвая ткань','Блокада Цитадели','Подавление силы']
const weaknessRules=['Каждая твоя постройка теряет 3 силы.','Пока у доктора два или больше Предметов, первая твоя карта из группы «Павшие» теряет 3 силы.','Каждая твоя локация теряет 3 силы.','Пока у Миллера есть Заговор, первые две твои карты с базовой силой от 6 в раунде теряют по 4 силы. Две твои карты с базовой силой до 4 включительно дают +3 против Заговора один раз за раунд.']
function penalty(k,i){
 if(i>=first)return 0
 if(k===3)return basePower[i]>=6?4:0
 return cards[i][1]===['Постройки','Павшие','Локации'][k]?3:0
}
function penaltyTargets(g,[a,b]=g.boards){
 if(g.balance!==2)return []
 if(g.k===1&&b.filter(i=>suit(i)===1).length<2)return []
 if(g.k===3&&!b.some(i=>suit(i)===3))return []
 const vulnerable=a.filter(i=>penalty(g.k,i))
 return g.k===1?vulnerable.slice(0,1):g.k===3?vulnerable.slice(0,2):vulnerable
}
// Only public cards on the board count. Saved games keep their original scoring.
const pressureAt=[2,3,6,5]
function pressureBonus(g,[a,b]=g.boards){
 if(!g.pressure||b.length<2)return 0
 if(g.magic?.supply1)return combat.pressure(g.k,b.length,g.pressureVersion??1)
 const heavy=a.filter(i=>basePower[i]>=6).length
 const formation=b.length>=pressureAt[g.k]?(g.k===0?2:1):0
 return formation+Math.min(g.k===0?2:3,heavy)
}
function score(g,boards=g.boards){
 const z=g.magic?campaign(g,boards):null
 const [a,b]=boards
 const conspiracy=b.some(i=>suit(i)===3)
 const targets=penaltyTargets(g,boards)
 const values=boards.map((side,j)=>side.map(i=>{
  const loss=(g.burn[i]||0)+(j===0&&targets.includes(i)?penalty(g.k,i):0)
  return Math.max(0,(z?z.power(j,i):power(i,side,boards[1-j],g))-(combat.protectedRow(g,j,side,g.magic?.balance613?z.pos(j,i):row(i),row,rowProtected)||(g.magic&&!g.magic.balance613&&i===137)?0:loss))
 }))
 const ranks=boards.map((side,j)=>marks.slice(0,3).map((_,r)=>side.reduce((s,i,k)=>s+((z?z.pos(j,i):row(i))===r?values[j][k]:0),0)))
 let bonus=[0,0]
 if(!g.k)bonus=[new Set(a.map(row)).size,0]
 if(g.k===1)bonus=[5*(lane(a,2).filter(i=>!g.magic?.unified041||!isSummon(i)).length>=2),2*Math.floor(b.filter(i=>suit(i)===1).length/2)]
 if(g.k===2)bonus=[4*(ranks[0][0]>ranks[1][0]),3*(ranks[1][1]>ranks[0][1])]
 if(g.k===3)bonus=[g.chase+(g.balance===2&&conspiracy&&a.filter(i=>i<first&&basePower[i]<=4).length>=2?3:0),Number(conspiracy)*(g.balance===2?2:2+Math.min(3,a.filter(i=>basePower[i]>=6).length))]
 bonus[1]+=pressureBonus(g,boards)
 const support=a.filter(i=>!isSummon(i)).length>=3?g.support:0
 bonus[0]+=support
 const totals=ranks.map((rs,j)=>rs.reduce((x,y)=>x+y,bonus[j]))
 return {values,ranks,bonus,totals,support}
}
let g
// The original Miller aura callbacks consult the active field. A prediction
// must see the displaced ranks in its own copy, even while resolving deaths.
function previewCampaignMove(copy,id,target){
 const active=g
 try{
  g=copy
  campaign(copy).play(id,target,true)
  return score(copy).totals
 }finally{g=active}
}
function supportFor(k,deck){
 const base=deck.reduce((sum,i)=>sum+(isSpell(i)?5:basePower[i]),0)
 // In the archive and the lab, the Vanguard lends one point to a modest collection.
 const escort=(k===0||k===1)&&deck.length===20&&combat.checkDeck(deck).spent<=85
 return Number(escort)+Number(k>=1&&base<100)+Math.min([1,2,2,3][k],Math.max(0,Math.ceil((103-base)*.5)))
}
function start(k,deck){
 if(!valid(deck))throw Error('Нужны 20 разных карт')
 const stocks=[shuffle(deck),enemyDeck(k)]
 combat.opening(stocks[0])
 const support=supportFor(k,deck)
 g={k,catalogue:first,magic:combat.newMagic(),balance:2,pressure:true,pressureVersion:2,support,archive:[],stocks,hands:stocks.map(s=>s.splice(0,10)),rounds:[],wins:[0,0],starter:0,log:[],gate:20,turn:0,
 focus:pick([k,k,0,1,2,3]),risk:Math.random(),last:null}
 clearRound(g)
 redraw(g,2)
}
function redraw(g,count){
 // Judge combinations within Miller’s hand only, without looking at the next draw.
 const h=g.hands[1],stock=g.stocks[1]
 for(let n=0;n<count&&stock.length;n++){
  const value=side=>score(g,[[],side]).totals[1]
  const full=value(h)
  const options=h.filter(i=>!isBoss(i)).map(i=>[i,full-value(h.filter(x=>x!==i))])
  const worst=options.sort((a,b)=>a[1]-b[1])[0]
  if(!worst||worst[1]>5)break
  h[h.indexOf(worst[0])]=stock.pop()
  stock.unshift(worst[0])
 }
}
function clearRound(g){
 Object.assign(g,{boards:[[],[]],pass:[false,false],side:g.starter,swaps:g.rounds.length===0?2:g.rounds.length===1?1:0,fire:null,played:null,burn:{},chase:0,selected:null,choice:false,last:null})
}
function advance(g){
 if(g.done||g.choice)return
 if(!g.pass.every(Boolean)){
 if(!g.pass[1-g.side])g.side=1-g.side
 return
 }
 const [a,b]=score(g).totals
 g.archive.push({left:g.boards[0].slice(),right:g.boards[1].slice()});g.rounds.push([a,b])
 if(a>=b)g.wins[0]++
 if(b>=a)g.wins[1]++
 g.log.unshift('Раунд '+g.rounds.length+' · '+a+' — '+b)
 if(Math.max(...g.wins)>=2||g.rounds.length===3){
 g.done=g.wins[0]===g.wins[1]?'draw':g.wins[0]>g.wins[1]?'win':'loss'
 return
 }
 const keep=g.magic?.supply1?combat.carryOver(g,basePower):null
 if(g.magic){
  if(!keep)for(const side of [0,1])g.magic.discard[side].push(...g.boards[side].filter(i=>!isSummon(i)))
  g.magic.casts52=[0,0]
 }
 g.starter=a===b?1-g.starter:Number(b>a)
 g.hands.forEach((h,j)=>{
 g.stocks[j]=shuffle(g.stocks[j])
 const drawn=g.stocks[j].splice(0,Math.min(3,10-h.length));if(!j)g.drawn=drawn;h.push(...drawn)
 })
 clearRound(g)
 if(keep)g.boards=keep
 if(g.rounds.length===1)redraw(g,1)
 g.pause=true
}
function move(g,i,target){
 if(g.done||g.choice||g.pause)return
 const j=g.side,h=g.hands[j],who=j?missions[g.k][1]:'Ты'
 if(g.pass[j]||(i!==null&&!h.includes(i)))throw Error('Недоступный ход')
 const plan=j?null:combat.reservePlan(g,j,i,target)
 if(i===60&&g.magic?.reserve616)target=null
 if(!j){g.swaps=0;g.selected=null}
 if(i===null){g.pass[j]=true;g.log.unshift(who+' · пас')}
 else{
 g.turn++;g.fire=null;g.played=i
 if(j&&!g.magic?.unified041)g.boards[j].push(i)
 else if(g.magic){
  campaign(g).play(i,target,false,j)
  if(isSpell(i))(g.spent??=[]).push(i)
  const fx=g.magic.fx
  for(const id of fx.summoned||[])g.log.unshift("Призыв · "+names[id])
  for(const [id] of fx.hits)g.log.unshift('Урон · '+names[id])
  for(const [,id] of fx.deaths)g.log.unshift('Погибает · '+names[id])
  if(fx.shift){
   const [id,from,to]=fx.shift
   g.log.unshift('Перемещение · '+names[id]+' · '+marks[from]+' → '+marks[to])
  }
  if(fx.v!=null&&!fx.hits.length&&!fx.shift)g.log.unshift('Цель · '+names[fx.v])
 }else g.boards=deploy(i,...g.boards,g.archive,'left')
 h.splice(h.indexOf(i),1)
 if(combat.reserveCommit(g,j,plan)){g.changes=(g.changes||0)+1;g.log.unshift('Тактический резерв · замена одной карты')}
 if(!h.length)g.pass[j]=true
 if(j)g.last=i
 g.log.unshift(who+' · '+names[i]+' · '+marks[row(i)])
 const n=g.boards[0].length+g.boards[1].length
 if(!g.k&&g.turn%2===0&&g.boards.some(a=>a.length)){
 const all=g.boards.flat(),r=pick([...new Set(all.map(row))])
 g.fire=r
 for(const id of lane(all,r))g.burn[id]=(g.burn[id]||0)+1
 g.log.unshift('Пожар · '+marks[r]+' · −1')
 }
 if(g.k===3){
 if(j&&suit(i)===2){g.gate-=2;g.log.unshift('Заклинание · −2 воротам')}
 if(g.gate<=0){g.done='loss';g.reason='Врата разрушены.';return}
 if(g.turn%6===0)g.choice=true
 }
 }
 advance(g)
}
function retreat(chase){
 if(!g.choice)return
 g.choice=false
 if(chase){g.chase+=2;g.gate-=6;g.log.unshift('Погоня · +2 к силе, −6 воротам')}
 else {g.gate=Math.min(20,g.gate+2);g.log.unshift('Оборона · +2 воротам')}
 if(g.gate<=0){g.done='loss';g.reason='Врата разрушены.';return}
 advance(g)
}
function exchange(i){
 if(!g.swaps||g.side||g.pause||g.choice||!g.hands[0].includes(i)||!g.stocks[0].length)return
 g.swaps--;g.hands[0][g.hands[0].indexOf(i)]=g.stocks[0].pop()
 g.stocks[0].unshift(i);g.selected=null
}
// Decisions use only public board state and Miller's current hand.
function decide(g){
 const [a,b]=g.boards,h=g.hands[1],passed=g.pass[0],critical=g.wins[0]>0
 const margin=miller=>{let [x,y]=score(g,[a,miller]).totals;return y-x}
 const lead=margin(b)
 if(!h.length)return null
 // Once the player passes, Miller can chain spells to break the gate.
 const casts=Math.ceil(g.gate/2)
 const untilChoice=6-g.turn%6
 if(g.k===3&&(casts===1||passed&&casts<=untilChoice&&casts<=h.filter(i=>suit(i)===2).length)){
  const spell=h.find(i=>suit(i)===2)
  if(spell!=null)return spell
 }
 if(passed&&lead>0)return null
 // At match point, a tie also wins 2–1. Save cards when the player has passed.
 if(passed&&lead===0&&g.wins[1]>g.wins[0])return null
 // Close a short final hand at the gate before another retreat can repair it.
 // Only public hand size is used. A pass by the player cannot delay the breach.
 if(g.k===3&&critical&&!passed&&casts>1&&casts*2-1<=untilChoice&&
    casts<=h.filter(i=>suit(i)===2).length)return h.find(i=>suit(i)===2)
 // Bank cards for the decider instead of exhausting the hand while ahead 1–0.
 const gap=h.length-g.hands[0].length
 if(!critical&&g.wins[1]&&!passed&&(
    gap<0||gap===0&&lead< -4||gap===0&&lead>0&&h.length<7))return null
 const target=10+g.risk*5
 if(!passed&&!critical&&b.length&&(
 lead>=target&&h.length<=g.hands[0].length||
 lead< -11&&b.length>=2&&gap<=0))return null
 const options=h.map(i=>{
 const after=[...b,i],next=margin(after)
 const combo=Math.max(0,...h.filter(x=>x!==i).map(x=>margin([...after,x])-next-basePower[x]))
 const synergy=combo*[.5,.65,.8,.85][g.k]
 const bias=(suit(i)===g.focus?0.7:0)+(suit(i)===g.k ? .55 : 0)
 const utility=next+synergy+bias+(g.k===3&&suit(i)===2?1.6:0)
 return {i,next,utility}
 })
 // In a deciding round play the strongest reply when only one card can save it.
 if(critical&&!passed&&g.hands[0].length<=1&&lead<=0){
  return options.sort((x,y)=>y.next-x.next||y.utility-x.utility)[0].i
 }
 const winners=options.filter(x=>x.next>0||x.next===0&&g.wins[1]>g.wins[0])
 if(passed&&winners.length){
  winners.sort((x,y)=>x.next-y.next)
  return g.k===0?pick(winners.slice(0,2)).i:winners[0].i
 }
 // After a pass, calculate real two-card finishes including row bonuses.
 // Keep a decisive pair when it wins the match or prevents elimination.
 if(passed&&h.length>=2&&(critical||g.wins[1]||gap>=1)){
  let best=null
  for(const {i} of options)for(const j of h){
   if(i===j)continue
   const end=margin([...b,i,j])
   if(end<=0)continue
   const cost=basePower[i]+basePower[j]
   if(!best||cost<best.cost)best={i,cost}
  }
  if(best)return best.i
 }
 if(passed&&!critical&&lead<=0){
  const budget=Math.max(1,gap+(g.wins[1]?0:1))
  if(lead+budget*8<0||margin([...b,...h])<0)return null
 }
 // Gumbel sampling gives every legal play a chance, favouring stronger combinations.
 const temp=[1.6,1.05,.72,.56][g.k]
 return options.map(x=>[x.i,x.utility-temp*Math.log(-Math.log(Math.random()))]).sort((a,b)=>b[1]-a[1])[0][0]
}
function formationText(thresholds){
 // Each threshold grants a point. Describe the total at each attainable level,
 // including ties (two points unlocked together) and a fight without pressure.
 const counts=thresholds.map(n=>Math.max(2,n)).sort((a,b)=>a-b)
 if(!counts.length)return 'В этом акте натиск не действует.'
 const levels=[...new Set(counts)]
 const parts=levels.map((first,j)=>{
  const last=levels[j+1]-1
  const bonus=counts.lastIndexOf(first)+1
  const n=last%100
  const cards=n>=11&&n<=14?'карт':n%10===1?'карту':n%10>=2&&n%10<=4?'карты':'карт'
  const amount=j===levels.length-1?first+' и более карт':(last===first?first:first+'–'+last)+' '+cards
  return '+'+bonus+' за '+amount
 })
 return 'Противник получает '+parts.join(', ')+' на своей стороне поля.'
}
function pressureLevels(k,version){
 return (version===2?combat.formations:combat.previousFormations)[k]
}
function pressureText(k,supply1=true,version=2){
 if(supply1)return formationText(pressureLevels(k,version))
 const extra=k===0?'При двух своих картах противник получает +2':'При '+['двух','трёх','шести','пяти'][k]+' своих картах противник получает +1'
 return extra+'. Пока у него хотя бы две карты на поле, каждая твоя карта с базовой силой от 6 даёт ему ещё +1 (до +'+(k===0?2:3)+').'
}
function missionRule(k,modern=true){
 const rule=missions[k][7]
 if(!modern)return rule
 return (k===3?'Заговор даёт Миллеру +2. '+rule.slice(rule.indexOf('Каждые шесть')):rule)
}
function riskPanel(k,deck){
 const affected=deck.filter(i=>penalty(k,i))
 const list=affected.map(i=>i===0?'Знамя героя':cards[i][0]).join(', ')
 return '<div style="border-left:2px solid #d5ab68;padding:8px 14px;margin:12px 0;background:#131d29;line-height:1.45"><strong style="color:#f5cf90">Акт '+roman[k]+' · '+weaknessNames[k]+'</strong><br>'+weaknessRules[k]+' Защита ряда отменяет штраф.<br><b>Натиск</b> · '+pressureText(k)+
  (affected.length?'<details><summary style="cursor:pointer;color:#f5cf90">Под угрозой · '+affected.length+' из '+deck.length+'</summary>'+list+'</details>':'<br>В колоде нет уязвимых карт.')+'</div>'
}
