import * as combat from './combat.mjs'
const collection={bag:[],gilt:[],hero:'Знамя героя'}
const {divines,divine,allIds,epics,order,legendary,rareIds,ordinaryIds,capError,isSpell}=combat
const cards=combat.cards.slice(),profiles=combat.units.slice()
const classic=false,isGold=i=>collection.gilt?.includes(i)
const marks=['◈ Авангард','➶ Дозор','♜ Оплот','✧ Магия']
const kind=i=>i,row=i=>i>=combat.units.length?g?.magic?.states[1][i]?.lane??profiles[i][3]:profiles[i][3]
const lane=(a,r)=>a.filter(i=>row(i)===r)
let basePower=profiles.map(p=>p[1]),talents=profiles.map(p=>p[0]),desc=profiles.map(p=>p[4])
// Frozen pre-spell rules for campaigns already in progress.
const oldUnits=[["Клятва Авангарда",8,"other2",0,"+2 за каждый другой занятый союзный ряд."],["Рука милосердия",5,"weak1",0,"Другим союзникам с базовой силой до 4 даёт +1. Ещё +1, если у тебя на поле есть «Альтаис «Пустельга» Ксенон»."],["Благословение кузни",5,"100",2,"+3, если на твоей стороне есть карта «Мастерские»."],["Свет Аргиса",5,"44",2,"+3, если на твоей стороне есть карта «Лиссиль Люминель»."],["Предвидение",4,"out2",1,"+1 за каждую карту перевеса противника в этом ряду, максимум +2. Эта карта тоже входит в подсчёт. Ещё +2, если у тебя на поле есть «Эленвар «Пепельный Ястреб»»."],["Клятва искупления",5,"storm2",0,"−1 каждой карте врага в противоположном ряду. Ривер получает +1, пока стоит один в своём ряду. Если у противника есть «Сэр Альдор Стремительный», Ривер получает +3 вместо +1, даже с союзниками в ряду."],["Клятва мести",4,"out3",0,"+1 за каждую карту перевеса противника в этом ряду, максимум +3. Эта карта тоже входит в подсчёт. Ещё +2, если у тебя на поле есть «Валентин Лайтвуд»."],["Мистическая защита",6,"guard",0,"Защищает свой ряд от снижения силы. Ещё +2, если у тебя на поле есть «Мемория Лайтвуд»."],["Братский пакт",6,"38",1,"+3, если на твоей стороне есть карта «Ричард Своллоу»."],["Голос Пустельги",5,"line1",0,"+1 другим союзникам своего ряда. Ещё +1, если у тебя на поле есть «Келгар Бранд»."],["Врач Цитадели",5,"heal",2,"+1 другим союзникам своего ряда с базовой силой до 5. Защищает свой ряд от снижения силы."],["Крылья славы",4,"solo3",0,"+3, пока стоит один в своём ряду. Ещё +2, если у противника на поле есть «Абрайл \"Барон\" Вольфгард»."],["Верный дрейк",4,"pair2",1,"+2, когда в своём ряду ровно две карты. Ещё +2, если у противника на поле есть «Геллард (Трёхметровый Некроматон)»."],["Дух дикого огня",5,"crowd2",2,"+2, если напротив хотя бы две карты. Ещё +2, если у тебя на поле есть «Эйден Рекс»."],["Паучий сумрак",4,"storm1",1,"−1 каждой карте врага в противоположном ряду. Ещё +1, если у тебя на поле есть «Лесная сестра»."],["Сбор на разведку",6,"97",0,"+3, если на твоей стороне есть карта «Ставка Разведки»."],["Совет архимага",6,"mages",1,"+2, если на поле есть союзный маг из списка: Эйден, Жан-Пьер, Финн или Эллара (кроме себя). Ещё +2, если у тебя на поле есть «Таверна «Багровое озеро»»."],["Лунный облик",5,"solo3",2,"+3, пока стоит один в своём ряду. Ещё +2, если у тебя на поле есть «Ставка Разведки»."],["На грани смерти",4,"dead2",0,"+2 за другого павшего героя на своей стороне (один раз). Ещё +2, если у тебя на поле есть «Ада Фейбл»."],["Шаг ветра",4,"solo3",0,"+3, пока стоит один в своём ряду."],["Последняя охота",5,"enemy79",1,"+2, если у тебя на поле есть «Форт Рассветный» или «Падение форта». Бонус даётся один раз. Ещё +2, если у противника на поле есть «Капитан Северин Крейн»."],["Путь кэнсэя",5,"duel2",0,"+2, если Тирия одна в своём ряду или напротив ровно одна карта. Бонус даётся один раз. Ещё +2, если у противника на поле есть любой рыцарь Ясного Взора."],["Нить исчадия",4,"out2",1,"+1 за каждую карту перевеса противника в этом ряду, максимум +2. Эта карта тоже входит в подсчёт. Ещё +1, если у тебя на поле есть «Торн»."],["Последнее поручение",5,"other1",2,"+1 за каждый другой занятый союзный ряд. Ещё +2, если у тебя на поле есть «Мэр Торбрам Камнеклад»."],["Воскрешение",11,"raise",0,"Возвращает первую сыгранную в прошлом раунде обычную карту своей стороны с базовой силой до 5, если её ещё нет на поле. Эффекты выхода не повторяются. Сила бога фиксирована."],["Верховное командование",8,"command",1,"+2 за каждый занятый союзный ряд, включая свой."],["Крысиная стая",4,"mass",2,"+1 за каждую другую карту своего ряда, максимум +3."],["Прорыв тьмы",4,"storm1",0,"−1 каждой карте врага в противоположном ряду."],["План экспедиции",4,"officer",2,"+3, если в строю есть союзный маршал."],["Перевязочная",4,"guard",2,"Защищает свой ряд от снижения силы."],["Круг основателей",10,"guild",2,"+2 за каждого союзника из Гильдии или СтройОтряда: Жан-Пьер, Келгар, Ропперт."],["Запас свитков",4,"mages",2,"+2, если на поле есть союзный маг из списка: Эйден, Жан-Пьер, Финн или Эллара (кроме себя)."],["Память первой вахты",6,"dead2",2,"+2 за другого павшего героя на своей стороне (один раз)."],["Предвестие",5,"scout",0,"+2, если в союзном Дозоре есть другая карта."],["Последний рубеж",5,"out2",1,"+1 за каждую карту перевеса противника в этом ряду, максимум +2. Эта карта тоже входит в подсчёт."],["Живые корни",6,"storm2",2,"−2 каждой карте врага в противоположном ряду. Ещё +2, если у тебя на поле есть хотя бы одна из карт «Принцесса Мухоловка», «Лесная сестра»."],["Огранка тени",4,"solo3",1,"+3, пока стоит один в своём ряду. Ещё +2, если у тебя на поле есть «Осколок Мардиты»."],["Проклятие клинка",5,"hunter2",1,"+2, если у тебя на поле есть «Иерахим Терн» или «Рудра» либо напротив стоит карта с базовой силой от 7. Бонус даётся один раз. Ещё +2, если у противника на поле есть «Лесная сестра»."],["Братская клятва",5,"8",2,"+3, если на твоей стороне есть карта «Бенедикт Своллоу»."],["Два пути",6,"pair2",0,"+2, когда в своём ряду ровно две карты. Ещё +2, если у противника на поле есть «Кегадор, Второе Солнце»."],["Месть за Улей",5,"hive",0,"+3 за Рагнара Каменного Следа в строю, ещё +1, если враг занял все ряды."],["Эхо Улья",5,"40",0,"+3, если на твоей стороне есть карта «Каскар Багровый»."],["Осквернённая ярость",4,"out3",0,"+2 за другого павшего на своей стороне или +1 за каждую карту перевеса противника в этом ряду (до +3). Действует больший бонус. Ещё +2, если у противника на поле есть «Шибайла»."],["Срыв ритуала",4,"seal",2,"−1 картам врага с базовой силой от 7."],["Шторм Люминелей",5,"3",1,"+3, если на твоей стороне есть карта «Люциус Люминель»."],["Звёздный ветеран",5,"other2",0,"+1 за каждый другой занятый союзный ряд. Ещё +1, если у тебя на поле есть хотя бы одна из карт «Люциус Люминель», «Эйден Рекс», «Валентин Лайтвуд», «Альтаис «Пустельга» Ксенон», «Эленвар «Пепельный Ястреб»»."],["Стойкость Краггарда",4,"ally2",1,"+2 при наличии другой союзной карты в этом ряду. Ещё +2, если у противника на поле есть любой рыцарь Ясного Взора."],["Очарование Архифеи",5,"storm1",2,"−1 каждой карте врага в противоположном ряду. Ещё +2, если у тебя на поле есть «Принцесса Мухоловка»."],["Чутьё на чудовищ",6,"hunter2",1,"+2, если у тебя на поле есть «Ставка Разведки» или напротив стоит карта с базовой силой от 7. Бонус даётся один раз. Ещё +2, если у противника на поле есть хотя бы одна из карт «Король Крыс», «Владыка разлома», «Геллард (Трёхметровый Некроматон)»."],["Староста Гремучей",5,"93",1,"+3, если на твоей стороне есть карта «Игмунд (Пал героем)»."],["Руки ремесленника",9,"craft",2,"+3 за союзную постройку, ещё +2 за Бринну или Келгара."],["Тёплый очаг",4,"guard",0,"Защищает свой ряд от снижения силы."],["Улов Мерид Поинта",5,"51",1,"+3, если на твоей стороне есть карта «Одда»."],["Убежище Подгорной",5,"ally2",2,"+2 при наличии другой союзной карты в этом ряду."],["Заместитель капитана",5,"79",0,"+3, если на твоей стороне есть карта «Капитан Северин Крейн»."],["Староста Краггарда",6,"line2",1,"+2 другим союзникам своего ряда."],["Закалка стали",4,"line1",2,"+1 другим союзникам своего ряда."],["Подъём ополчения",5,"mass",0,"+1 за каждую другую карту своего ряда, максимум +3."],["Пастырский оберег",4,"guard",1,"Защищает свой ряд от снижения силы."],["Великая охота",7,"hunt",2,"При выходе убирает сильнейшую по базовой силе обычную или редкую карту врага с поля."],["Последняя разведка",10,"spy",1,"Пока маршал на поле, видишь две карты в руке соперника или одну, если она последняя."],["Дипломатия",7,"convert",1,"При выходе переманивает случайную обычную карту с базовой силой до 4 с поля противника, которой у тебя ещё нет на поле."],["Первый разведчик",4,"solo3",1,"+3, пока стоит один в своём ряду."],["Полевой опыт",5,"other1",0,"+1 за каждый другой занятый союзный ряд."],["Летопись павших",6,"dead2",1,"+2 за другого павшего героя на своей стороне (один раз)."],["Снабжение отряда",6,"other2",2,"+2 за каждый другой занятый союзный ряд. Ещё +2, если у тебя на поле есть «Фермы»."],["Ударный труд",4,"works",0,"+2 при наличии союзной постройки."],["Внутренний враг",4,"ruin",1,"−2 каждой вражеской постройке."],["Скрытая тропа",4,"solo3",1,"+3, пока стоит один в своём ряду."],["Спасение Мирана",5,"ally2",0,"+2 при наличии другой союзной карты в этом ряду."],["Дань Восточного тракта",8,"tribute",1,"−1 каждой обычной карте противника."],["Зов пропасти",6,"out2",2,"+1 за каждую карту перевеса противника в этом ряду, максимум +2. Эта карта тоже входит в подсчёт."],["Приговор",6,"hunter2",0,"+2, если напротив есть карта с базовой силой от 7."],["Охрана Барона",5,"70",0,"+3, если на твоей стороне есть карта «Абрайл \"Барон\" Вольфгард»."],["Ядовитая метка",4,"storm1",2,"−1 каждой карте врага в противоположном ряду."],["Знамя ордена",6,"line2",0,"+2 другим союзникам своего ряда."],["Второй шанс",5,"3",0,"+3, если на твоей стороне есть карта «Люциус Люминель»."],["Десница магистра",5,"75",1,"+3, если на твоей стороне есть карта «Людвиг Фолькмар»."],["Суд инквизиции",5,"seal",0,"−1 картам врага с базовой силой от 7."],["Возвращение капитана",4,"line1",1,"+1 другим союзникам своего ряда."],["Мятеж гарнизона",8,"rebel",1,"−2 всем картам вражеского Авангарда."],["Дозор Трёх Сосен",5,"trio",0,"+3, если в ряду ровно три союзные карты."],["Приказ коменданта",4,"line1",1,"+1 другим союзникам своего ряда."],["Торговый договор",5,"84",2,"+3, если на твоей стороне есть карта «Ксандро»."],["Новая миссия",5,"83",0,"+3, если на твоей стороне есть карта «Леди Маргретта Марино»."],["Путеводный свет",7,"shieldAll",1,"Защищает все свои ряды от снижения силы."],["Совет Долвика",4,"works",2,"+2 при наличии союзной постройки."],["Дикие травы",5,"weak1",0,"Другим союзникам с базовой силой до 4 даёт +1."],["Жила Долвика",6,"86",1,"+3, если на твоей стороне есть карта «Мэр Торбрам Камнеклад»."],["Ядовитый настой",5,"storm1",2,"−1 каждой карте врага в противоположном ряду."],["Песнь Подгорной",9,"chorus",0,"+1 другим союзникам за пределами своего ряда."],["Молитва Джейре",5,"24",1,"+3, если на твоей стороне есть карта «Леди Джейра Фрайлет Рассветная»."],["Двор Северного леса",5,"94",2,"+3, если на твоей стороне есть карта «Лесная сестра»."],["Страж моста",5,"solo3",0,"+3, пока стоит один в своём ряду."],["Лесной договор",5,"92",1,"+3, если на твоей стороне есть карта «Принцесса Мухоловка»."],["Конвейер некроматонов",6,"dead3",2,"+3 за каждого союзного павшего героя, максимум +6."],["Последняя сделка",6,"pair2",0,"+2, когда в своём ряду ровно две карты."],["Сеть разведки",5,"scout",2,"+2, если в союзном Дозоре есть другая карта."],["Серебрение",4,"hunter2",2,"+2, если напротив есть карта с базовой силой от 7."],["Алхимический состав",4,"weak1",2,"Другим союзникам с базовой силой до 4 даёт +1."],["Цех Келгара",9,"forge",2,"+2 другим союзным постройкам и Келгару."],["Латная защита",5,"guard",2,"Защищает свой ряд от снижения силы."],["Крепостная стража",4,"ally2",2,"+2 при наличии другой союзной карты в этом ряду."],["Запасы экспедиции",5,"line1",2,"+1 другим союзникам своего ряда."],["Второе солнце",9,"sun",2,"Первым трём союзникам даёт +1 и уменьшает суммарный штраф каждого на 1. Сила бога фиксирована."],["Первый рассвет",11,"first",0,"+2 первым двум союзникам в рядах, где напротив не больше одной карты. Сила бога фиксирована."],["Наковальня мира",10,"smith",1,"+2 первым двум союзникам в Оплоте. Сила бога фиксирована."],["Свободный путь",10,"travel",2,"+2 первым двум союзникам вне своего ряда. Сила бога фиксирована."],["Багровая жатва",10,"blood",0,"+2 первым двум союзникам в рядах с численным перевесом противника. Сила бога фиксирована."],["Строй Тирании",8,"knight",0,"+3 за другого рыцаря Ясного Взора в строю."],["Стремительный натиск",8,"rush",0,"+3, пока в своём ряду нет других союзников. В строю с Мэританом сохраняет бонус."],["Гром у переправы",7,"storm1",1,"−1 каждой карте врага в Дозоре. +1 Дорбану, если вражеский Дозор занят и защищён от снижения силы."],["Неотступное терзание",7,"hunter2",2,"+3, если напротив есть карта с базовой силой от 7 или у врага есть бог в любом ряду. Бонус действует один раз."],["Равенство небес",9,"equal",2,"+1 первым четырём союзникам с базовой силой до 5. Сила бога фиксирована."],["Тайные письмена",10,"arcane",1,"+2 первым двум союзникам в Дозоре. Сила бога фиксирована."],["Несломленная клятва",10,"oath",0,"+2 первым двум союзникам в Авангарде. Сила бога фиксирована."],["Дар сострадания",10,"mercy",2,"Первым двум союзникам с базовой силой до 5 даёт +1 и уменьшает суммарный штраф каждого на 1. Сила бога фиксирована."],["Лик бури",10,"tempest",1,"−2 первым двум картам врага в Дозоре. Сила бога фиксирована."],["Камень основания",10,"stone",0,"+1 первым двум союзникам в Авангарде. Уменьшает суммарный штраф каждого из них на 1. Сила бога фиксирована."],["Кислотный мор",10,"acid",1,"−1 первым четырём картам врага с базовой силой от 5. Сила бога фиксирована."],["Подземное царство",9,"rats",0,"+1 первым четырём союзникам в рядах, где у тебя хотя бы три карты. Сила бога фиксирована."],["Возвращение отряда",6,"land0",0,"+2, если в Авангарде есть ещё один союзник. Ещё +2 за Лиссиль или Леди Джейру на твоей стороне."],["Сорванный призыв",7,"land1",0,"+2, если напротив есть карта с базовой силой от 7. Ещё +2 за союзного Ингвара Улгорда."],["Гул под землёй",7,"land2",1,"+3, пока это твоя единственная карта в Дозоре. Ещё +1 за союзного Элвара."],["Обходная тропа",7,"land3",2,"+3, если напротив есть враг, а в твоём Оплоте не больше двух карт, включая Врата."],["Последний гарнизон",6,"land4",2,"+1 за каждый занятый ряд соперника. Ещё +2 за союзного капитана Северина Крейна."],["Мёртвая вода",6,"land5",1,"−1 каждой карте врага в Дозоре. +2 к силе болот за Эдель на твоей стороне."],["Ветвь Белого Древа",7,"land6",2,"Защищает Оплот от снижения силы. +2 храму, если в твоём Оплоте ровно две карты."],["За гранью",6,"land7",0,"+2, если у тебя на поле есть павший герой. Ещё +2 за союзного Торна или Аду Фейбл."],["Врата созвездий",6,"land8",1,"+3, если заняты все три твоих ряда. Ещё +1 за союзную Библиотеку."],["Память ветеранов",6,"land9",0,"+1 за каждого павшего на твоей стороне, максимум +3. Ещё +2 за Рагнара или Каскара в строю."],["Закрытая бухта",7,"land10",1,"+2, если напротив одна или две карты. Ещё +2 за Феодорикса на твоей стороне."],["Замкнутая петля",8,"land11",2,"+3, если в обоих Оплотах поровну карт. Само озеро тоже считается."],["Запретный том",6,"tome",2,"+3, если враг занял все три ряда."],["Танец клинков",6,"dance",0,"+3, если напротив ровно одна карта."],["Баллада Румаля",6,"song",1,"+1 за каждый другой занятый союзный ряд. Ещё +2 за Румаля в строю."],["Час жатвы",6,"reap",0,"+1 за каждую карту напротив, до +3."],["Каменная поступь",7,"stone",2,"Силу Каргана нельзя снизить."],["Пепельная дуга",6,"ash",1,"+3, если напротив есть карта с базовой силой 7 или выше."],["Приговор",7,"judge",2,"+2 за другого рыцаря Ясного Взора в строю."],["Неотступная погоня",6,"chase",0,"+3, если напротив больше карт, чем в твоём ряду."],["Сорванный ритуал",6,"land",1,"+2 за союзного Альдрика Грейма или Бринну Айронбрайд. Ещё +2, если у противника Барон Вольфгард или Вердиктор."],["Из осколков — целое",6,"land",2,"+1 за каждую союзную постройку (до +3). Ещё +2 за Эльмара Гартмана."],["Освобождённые шахты",6,"land",0,"+2 за союзного Торбрама Камнеклада или Олафа. Ещё +2 за Келгара Бранда."],["Вольная гавань",6,"land",1,"+2 за союзную Маргретту Марино или Ксандро. Ещё +2 за Феодорикса."],["Падение Твердыни",7,"land",2,"+2, если у противника есть рыцарь Ясного Взора. Ещё +1 за союзного Бена."],["Грозовой рубеж",6,"land",1,"+2, если противник занял все три ряда. Ещё +2, если на любом поле есть Северин Крейн."],["Последний рубеж",6,"land",0,"+2, если есть союзная карта павшего. Ещё +2 против Мэритана или Альдора."],["Обитель феи",6,"land",2,"+2 за союзную Принцессу Мухоловку. Ещё +2 за Ривера Марксона."],["Шёлковые хроники",6,"land",1,"+2 за союзного Эйдена Рекса. Ещё +2 за Ривера Марксона."],["Глубинный разлом",7,"land",0,"+2 за союзного Келгара или Рагнара. Ещё +1, если напротив карта с базовой силой от 7."],["Стойкость дозора",6,"land",2,"+2, если в этом ряду не менее трёх союзных карт. Ещё +2 за Гарна Огурна."],["Подвиг Игмунда",6,"land",0,"+3 за союзного Игмунда. Ещё +1 против Дорбана или Гроделя."],["Спасённая песнь",6,"land",1,"+2 за союзного Вальтреса. Ещё +2 за Бенджамина или Ханну."],["Фиолетовый туман",6,"land",2,"+2 за союзные Фермы. Ещё +2 против Тризара Книжника."],["Осада на подступах",7,"land",0,"+2 за союзного Феодорикса. Ещё +1, если у противника рыцарь Ясного Взора."],["Кавалерийский заслон",6,"land",1,"+2 за союзного Хуберта Дайхарта. Ещё +2, если напротив больше карт, чем в этом ряду."],["Сложенное оружие",6,"land",2,"+3 за союзного Магистра Виллиама Хилла. Ещё +1, пока стоит одна в своём ряду."],["Клятва возмездия",5,"vengeance",0,"+2, если на твоей стороне есть павший герой. Ещё +1 за союзную Цитадель."],["Глас бури",4,"storm1",1,"−1 каждой карте врага в Дозоре. Ещё +2 к силе Ривер Рейнфолл, если на твоей стороне есть Ривер Марксон."],["Пламя Небес",5,"mentor",2,"+3 за союзную Меморию Лайтвуд. Ещё +1, если на твоей стороне есть Эйден Рекс."],["Зов стаи",6,"mission161",0,"+1 за каждую карту в противоположном ряду, максимум +3."],["Тайная встреча",5,"mission162",1,"+2, если в этом ряду с тобой ровно один союзник."],["Холод глубин",5,"mission163",2,"+2, если у противника есть карта с базовой силой от 6."],["Вызов рыцаря",5,"mission164",0,"+3, если у противника есть Рыцарь Ясного Взора или в противоположном ряду ровно одна карта."],["Цена призыва",5,"mission165",2,"+2, если у тебя есть Павший. Ещё +1, если на любой стороне есть Шибайла."],["Туман Аргиса",4,"mission166",1,"+3, если в противоположном ряду хотя бы две карты."],["Провал",5,"mission167",0,"+2, если вражеских карт в этом ряду больше, чем твоих."],["Вспышка",5,"mission168",1,"+1 за каждый занятый союзный ряд, максимум +3."],["Среди обломков",5,"mission169",1,"+2, если у тебя есть союзник в Авангарде и союзник в Оплоте."],["Штурм Долвика",5,"mission170",0,"+2, если на твоей стороне есть постройка или локация."],["Шёлковые нити",4,"mission171",2,"+1 за каждого другого союзника в своём ряду, максимум +3."],["У края пропасти",5,"mission172",2,"+3, если вражеский Авангард занят хотя бы двумя картами."]]
const rowProtected=(a,r)=>a.some(v=>v===85||([7,10,29,51,58,101,127].includes(v)&&row(v)===r))
function strength(i,ours,theirs,losses){
 if(divine(i))return basePower[i];
 // Board order is play order. A god never targets itself or another god.
 const among=(max,eligible)=>ours.filter(v=>!divine(v)&&eligible(v)).slice(0,max).includes(i)
 let shield=0;
 const r=row(i),power=basePower[i],n=lane(ours,r).length,q=lane(theirs,r).length,lanes=new Set(ours.map(row)).size,oplanes=new Set(theirs.map(row)).size;
 const dead=ours.filter(v=>v!==i&&[8,11,12,14,15,17,19,20,21,22,23,38,39,40,41,42,43,46,160].includes(v)).length,fallen=dead>0,watchers=ours.filter(v=>v!==i&&row(v)===1).length;
 const grouped=ours.filter(v=>[2,16,66].includes(v)).length,buildings=ours.filter(v=>[28,29,30,31,97,98,99,100,101,102,103].includes(v)).length,building=[28,29,30,31,97,98,99,100,101,102,103].includes(i),ordinary=ordinaryIds.includes(i),giants=lane(theirs,r).filter(v=>basePower[v]>=7).length;
 let total=power;
 switch(i){case 1:if([9].some(v=>ours.includes(v)))total+=1;break;
case 4:if([13].some(v=>ours.includes(v)))total+=2;break;
case 5:if(theirs.includes(110))total+=3;else if(!classic&&n===1)total++;break;
case 6:if([7].some(v=>ours.includes(v)))total+=2;break;
case 7:if([6].some(v=>ours.includes(v)))total+=2;break;
case 9:if([2].some(v=>ours.includes(v)))total+=1;break;
case 11:if([70].some(v=>theirs.includes(v)))total+=2;break;
case 12:if([95].some(v=>theirs.includes(v)))total+=2;break;
case 13:if([4].some(v=>ours.includes(v)))total+=2;break;
case 14:if([94].some(v=>ours.includes(v)))total+=1;break;
case 16:if([30].some(v=>ours.includes(v)))total+=2;break;
case 17:if([97].some(v=>ours.includes(v)))total+=2;break;
case 18:if([12].some(v=>ours.includes(v)))total+=2;break;
case 21:if(order.some(v=>theirs.includes(v)))total+=2;break;
case 22:if([14].some(v=>ours.includes(v)))total+=1;break;
case 23:if([86].some(v=>ours.includes(v)))total+=2;break;
case 35:if([92,94].some(v=>ours.includes(v)))total+=2;break;
case 36:if([32].some(v=>ours.includes(v)))total+=2;break;
case 37:if([94].some(v=>theirs.includes(v)))total+=2;break;
case 39:if([104].some(v=>theirs.includes(v)))total+=2;break;
case 42:if([119].some(v=>theirs.includes(v)))total+=2;break;
case 45:if([3,4,7,9,13].some(v=>ours.includes(v)))total+=1;break;
case 46:if(order.some(v=>theirs.includes(v)))total+=2;break;
case 47:if([92].some(v=>ours.includes(v)))total+=2;break;
case 48:if([26,27,95].some(v=>theirs.includes(v)))total+=2;break;
case 65:if([103].some(v=>ours.includes(v)))total+=2;break;}
 switch(i){case 44:case 76:if([3].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 38:if([8].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 91:if([24].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 8:if([38].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 41:if([40].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 3:if([44].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 52:if([51].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 73:if([70].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 77:if([75].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 54:if([79].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 84:if([83].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 83:if([84].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 88:if([86].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 94:if([92].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 49:if([93].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 92:if([94].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 15:if([97].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 2:if([100].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 45:total+=(classic?2:1)*(lanes-1);break;
case 121:total+=2*(n>=2)+2*(ours.includes(24)||ours.includes(44));break;
case 122:total+=2*(giants>0)+2*ours.includes(43);break;
case 123:total+=3*(n===1)+Number(ours.includes(19));break;
case 124:total+=3*(q>0&&n<=2);break;
case 125:total+=oplanes+2*ours.includes(79);break;
case 126:total+=2*ours.includes(68);break;
case 127:total+=2*(n===2);break;
case 128:total+=2*fallen+2*(ours.includes(12)||ours.includes(14));break;
case 129:total+=3*(lanes===3)+Number(ours.includes(31));break;
case 130:total+=Math.min(dead,3)+2*(ours.includes(40)||ours.includes(41));break;
case 131:total+=2*(q===1||q===2)+2*ours.includes(85);break;
case 133:total+=3*(oplanes===3);break;
case 134:total+=3*(q===1);break;
case 135:total+=lanes-1+2*ours.includes(134);break;
case 136:total+=Math.min(q,3);break;
case 138:total+=3*(giants>0);break;
case 139:total+=2*ours.some(v=>v!==i&&order.includes(v));break;
case 140:total+=3*(q>n);break;
case 132:total+=3*(q===n);break;
case 141:total+=2*Number(ours.includes(55)||ours.includes(56))+2*Number(theirs.includes(70)||theirs.includes(72));break;
case 142:total+=Math.min(buildings,3)+2*Number(ours.includes(25));break;
case 143:total+=2*Number(ours.includes(86)||ours.includes(88))+2*Number(ours.includes(2));break;
case 144:total+=2*Number(ours.includes(83)||ours.includes(84))+2*Number(ours.includes(85));break;
case 145:total+=2*Number(theirs.some(v=>order.includes(v)))+Number(ours.includes(76));break;
case 146:total+=2*Number(oplanes===3)+2*Number(ours.includes(79)||theirs.includes(79));break;
case 147:total+=2*Number(fallen)+2*Number(theirs.includes(109)||theirs.includes(110));break;
case 148:total+=2*Number(ours.includes(92))+2*Number(ours.includes(5));break;
case 149:total+=2*Number(ours.includes(4))+2*Number(ours.includes(5));break;
case 150:total+=2*Number(ours.includes(2)||ours.includes(41))+Number(giants>0);break;
case 151:total+=2*Number(n>=3)+2*Number(ours.includes(81));break;
case 152:total+=3*Number(ours.includes(93))+Number(theirs.includes(111)||theirs.includes(112));break;
case 153:total+=2*Number(ours.includes(90))+2*Number(ours.includes(53)||ours.includes(91));break;
case 154:total+=2*Number(ours.includes(103))+2*Number(theirs.includes(133));break;
case 155:total+=2*Number(ours.includes(85))+Number(theirs.some(v=>order.includes(v)));break;
case 156:total+=2*Number(ours.includes(78))+2*Number(q>n);break;
case 158:total+=2*Number(fallen)+Number(ours.includes(142));break;
case 159:total+=2*Number(ours.includes(5));break;
case 161:total+=Math.min(q,3);break;
case 162:total+=2*(n===2);break;
case 163:total+=2*theirs.some(v=>basePower[v]>=6);break;
case 164:total+=3*(theirs.some(v=>order.includes(v))||q===1);break;
case 165:total+=2*fallen+Number(ours.includes(119)||theirs.includes(119));break;
case 166:total+=3*(q>=2);break;
case 167:total+=2*(q>n);break;
case 168:total+=lanes;break;
case 169:total+=2*(ours.some(v=>row(v)===0)&&ours.some(v=>row(v)===2));break;
case 170:total+=2*(buildings>0||ours.some(v=>cards[v][1]==="Локации"));break;
case 171:total+=Math.min(n-1,3);break;
case 172:total+=3*(lane(theirs,0).length>=2);break;
case 160:total+=3*Number(ours.includes(6))+Number(ours.includes(4));break;
case 157:total+=3*Number(ours.includes(77))+Number(n===1);break;
case 0:case 65:if(true)total+=2*(lanes-1);break;
case 23:case 63:if(true)total+=lanes-1;break;
case 4:case 22:case 34:case 71:if(q>n)total+=classic?2:Math.min(q-n,2);break;
case 6:case 42:
 total+=classic?(q>n?3:0):Math.max(i===42&&fallen?2:0,Math.min(q-n,3));break;
case 11:case 17:case 19:case 36:case 62:case 68:case 93:if(n===1)total+=3;break;
case 12:case 39:case 96:if(n===2)total+=2;break;
case 13:if(q>=2)total+=2;break;
case 16:case 31:if([4,16,36,80].some(v=>v!==i&&ours.includes(v)))total+=2;break;
case 18:case 32:case 64:if(fallen)total+=2;break;
case 95:if(true)total+=3*Math.min(dead,2);break;
case 20:total+=classic?2*Math.min(giants,3):2*(ours.includes(125)||ours.includes(34))+2*theirs.includes(79);break;
case 21:if(q===1||(!classic&&n===1))total+=2;break;
case 25:if(true)total+=2*lanes;break;
case 26:case 57:if(true)total+=Math.min(n-1,3);break;
case 28:if([25,59,60,61].some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 30:if(true)total+=2*grouped;break;
case 33:case 97:if(watchers>0)total+=2;break;
case 37:if(giants>0||(!classic&&(ours.includes(11)||ours.includes(46))))total+=2;break;
case 48:if(giants>0||(!classic&&ours.includes(97)))total+=2;break;
case 111:if(q>0&&rowProtected(theirs,r))total++;break;
case 112:if(giants>0||theirs.some(divine))total+=3;break;
case 72:case 98:if(giants>0)total+=2;break;
case 40:if(true)total+=(classic?4:3)*Number(ours.includes(41))+(classic?2:1)*Number(oplanes===3);break;
case 46:case 53:case 69:case 102:if(n>=2)total+=2;break;
case 50:if(true)total+=3*Number(buildings>0)+2*Number([56,2].some(v=>v!==i&&ours.includes(v)));break;
case 66:case 86:if(buildings>0)total+=2;break;
case 81:if(n===3)total+=3;break;
case 109:if(epics.some(v=>v!==i&&ours.includes(v)))total+=3;break;
case 110:if(n===1 || [109].some(v=>v!==i&&ours.includes(v)))total+=3;break;}
 for(const j of ours){if(j===i)continue;const x=row(j);switch(j){case 1:case 87:case 99:if(power<=4)total+=1;break;
case 9:case 56:case 79:case 82:case 103:if(x===r)total+=1;break;
case 55:case 75:if(x===r)total+=2;break;
case 10:if(power<=5&&(classic||x===r))total+=classic?2:1;break;
case 90:if(x!==r)total+=classic?2:1;break;
case 100:if(building || i===2)total+=2;break;
case 104:if(among(3,()=>true)){total++;shield=1}break;
case 105:if(among(2,v=>lane(theirs,row(v)).length<=1))total+=2;break;
case 106:case 114:case 115:if(among(2,v=>row(v)===(j===106?2:j===114?1:0)))total+=2;break;
case 107:if(among(2,v=>row(v)!==x))total+=2;break;
case 108:if(among(2,v=>lane(theirs,row(v)).length>lane(ours,row(v)).length))total+=2;break;
case 113:if(among(4,v=>basePower[v]<=5))total++;break;
case 116:if(among(2,v=>basePower[v]<=5)){total++;shield=1}break;
case 118:if(among(2,v=>row(v)===0)){total++;shield=1}break;
case 120:if(among(4,v=>lane(ours,row(v)).length>=3))total++;break;}}
 const safe=i===137||rowProtected(ours,r);
 if(!safe)for(const j of theirs){const before=total,x=row(j);switch(j){case 14:case 27:case 47:case 74:case 89:case 111:case 126:case 159:if(x===r)total+=-1;break;
case 5:if(x===r)total-=classic?2:1;break;
case 35:if(x===r)total+=-2;break;
case 43:case 78:if(power>=7)total+=-1;break;
case 67:if(building)total+=-2;break;
case 70:if(ordinary)total+=-1;break;
case 80:if(r===0)total+=-2;break;
case 117:if(among(2,v=>row(v)===1))total-=2;break;
case 119:if(among(4,v=>basePower[v]>=5))total--;break;}
 if(shield&&before>total){const saved=Math.min(shield,before-total);total+=saved;shield-=saved}
 if(before>total)losses?.push([j,before-total])}
 return Math.max(0,total)
}

function deploy(i,own,other,past,side,preview=false){
 const a=[...own,i],b=other.slice();
 const strongest=ids=>ids.sort((x,y)=>basePower[y]-basePower[x]||x-y)[0];
 if(i===24){
  const revived=(past.at(-1)?.[side]||[]).find(v=>ordinaryIds.includes(v)&&basePower[v]<=5&&!a.includes(v));
  if(revived!=null)a.push(revived);
 }else if(i===59){
  const prey=strongest(b.filter(v=>ordinaryIds.includes(v)||rareIds.includes(v)||doctor.includes(v)));
  if(prey!=null)b.splice(b.indexOf(prey),1);
 }else if(i===61&&!preview){
  const recruit=pick(b.filter(v=>(ordinaryIds.includes(v)||doctor.includes(v))&&(classic||basePower[v]<=4)&&!a.includes(v)));
  if(recruit!=null){b.splice(b.indexOf(recruit),1);a.push(recruit)}
 }
 return [a,b]
}
const ids=[...new Set(collection.bag)],names=cards.map(c=>c[0])
names[0]=collection.hero
function valid(deck){
 return Array.isArray(deck)&&deck.length===20&&new Set(deck).size===20&&deck.every(i=>ids.includes(i))&&!capError(deck)
}
const missions=[
 ['Горящий архив','Пламя уничтожения',25,30,15,'Лёгкая','Над Цитаделью поднимается чёрный дым. Среди обугленных тел стражников Эленвар узнаёт знакомый запах.','За каждый занятый тобой ряд +1 к счёту. После каждой пары сыгранных карт вспыхивает случайный занятый ряд. Все карты этого ряда с обеих сторон теряют 1 силу до конца раунда.'],
 ['Последний эксперимент','Ожившие предметы',30,50,25,'Средняя','В разгромленной лаборатории доктор заносит металлическую руку над Октавией Мендар. Со стола срывается в воздух пара ножниц.','Защити Октавию. Две карты в твоём Оплоте дают +5 к счёту. Каждая пара оживших предметов даёт доктору +2.'],
 ['Последний долг маршала','Фулько Миллер',40,80,40,'Высокая','За считаные секунды Миллер преодолел шесть сотен футов. Когда вы ворвались в кабинет, Шарль де Моррис-Тал уже сражался за свою жизнь.','Шарль даёт +4, если ты ведёшь в Авангарде. Миллер получает +3 за перевес в Дозоре.'],
 ['Врата катакомб','Фулько Миллер',60,140,70,'Босс','За этими воротами укрылись полторы тысячи человек. Отступать больше некуда. Трое солдат просят впустить их. Один из них не оставляет следов на снегу.','Если у Миллера есть Заговор, он получает +2 и ещё +1 за каждую твою карту на поле с базовой силой от 6 (до +3 дополнительно). Каждые шесть выложенных карт выбирай между погоней и обороной. Погоня даёт +2 в раунде, но стоит 6 прочности. Оборона чинит 2. За каждое заклинание Миллера врата теряют 2. При разрушении ворот ты проигрываешь.'],
]
const suits=['Архив','Предмет','Заклинание','Заговор']
const miller=[
 ['Ожившая рукопись',4,1,0,'+3 с Пылающим фолиантом.',has=>3*has(1)],
 ['Пылающий фолиант',5,2,0,'+1 за другую карту Архива, до +3.',(h,n)=>Math.min(n(0)-1,3)],
 ['Хранитель пепла',4,0,0,'+2 за каждую занятую линию Архива кроме своей.',(h,n,a)=>2*(new Set(a.filter(i=>suit(i)===0).map(row)).size-1)],
 ['Обвал стеллажей',4,2,0,'+3, если в Оплоте игрока две карты или больше.',(h,n,a,b)=>3*(lane(b,2).length>=2)],
 ['Хирургические ножницы',4,0,1,'+3 с Операционным столом.',h=>3*h(6)],
 ['Колба с эфиром',4,1,1,'+2 с Ножницами или Облаком смерти.',h=>2*(h(4)||h(15))],
 ['Операционный стол',5,2,1,'+1 за другой предмет, до +3.',(h,n)=>Math.min(3,n(1)-1)],
 ['Железный шкаф',6,0,1,'+1, если в Авангарде игрока больше карт.',(h,n,a,b)=>Number(lane(b,0).length>lane(a,0).length)],
 ['Набор инструментов',3,1,1,'Даёт +1 первым трём другим предметам.'],
 ['Длань Бигби',5,0,2,'+2, если у игрока есть карта базовой силы 6 или выше.',(h,n,a,b)=>2*b.some(i=>basePower[i]>=6)],
 ['Силовая стена',5,2,2,'+2 с Отилюковым шаром или Вратами.',h=>2*(h(14)||h(16))],
 ['Электрический разряд',4,1,2,'+3, если Дозор игрока занят.',(h,n,a,b)=>3*!!lane(b,1).length],
 ['Магический полёт',4,1,2,'+1 за каждый занятый ряд доктора.',(h,n,a)=>new Set(a.map(row)).size],
 ['Лжестраж',5,0,3,'+2 с Вороном или Фулько.',h=>2*(h(18)||(h(19)||h(20)))],
 ['Отилюков шар',4,2,2,'+3 с Дланью Бигби.',h=>3*h(9)],
 ['Облако смерти',4,1,2,'+1 за каждую карту Авангарда игрока, до +3.',(h,n,a,b)=>Math.min(3,lane(b,0).length)],
 ['Трещина во вратах',5,2,3,'+2 с Лжестражем.',h=>2*h(13)],
 ['Сердце некроматона',4,0,3,'+2 с любым предметом и ещё +2 с Фулько.',(h,n)=>2*!!n(1)+2*(h(19)||h(20))],
 ['Перехваченный ворон',4,1,3,'+3 с Хранителем пепла или Лжестражем.',h=>3*(h(2)||h(13))],
 ['Фулько Миллер — Доктор',6,0,3,'Акт III · +1 за Предмет и +1 за Заклинание на своей стороне.',(h,n)=>Number(n(1)>0)+Number(n(2)>0)],
 ['Фулько Миллер — Некроматон',6,0,3,'Акт IV · +1 за каждое своё Заклинание, до +2. Ещё +1, пока у врат 10 прочности или меньше.',(h,n,a,b,game)=>Math.min(2,n(2))+Number(game.gate<=10)],
 ['Подложный приказ',6,0,3,'Акты I и II · +1 за карту Архива и +1 за Предмет (по одному разу).',(h,n)=>Number(n(0)>0)+Number(n(1)>0)]
]
const first=profiles.length,doctor=miller.map((c,j)=>first+j),suit=i=>i<first||i===223?-1:miller[i-first][3]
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

// Select rules synchronously for each request. Old saves keep their original powers.

function useCampaignRules(modern,supply1=true,patch613=true,patch614=true,patch616=true,patch617=true,patch019=true,patch013=true,patch017=true,patch018=true,patch022=true,patch023=true,patch024=true,fulko040=true){
 const catalogue=modern?combat.units:oldUnits
 catalogue.forEach((p,i)=>{
  if(modern)p=combat.cardProfile024(i,p,patch024); if(modern)p=combat.cardProfile023(i,p,patch023); if(modern)p=combat.cardProfile018(i,p,patch018); if(modern)p=combat.cardProfile017(i,combat.knightProfile019(i,p,patch019),patch017)
  if(modern&&!patch013&&(i===29||i===127))p=[...p.slice(0,3),2,...p.slice(4)]
  if(modern&&i===67&&!patch022)p=[p[0],4,p[2],p[3],'При выходе отключает способность выбранной обычной карты противника. При розыгрыше «Рассеивания магии» первый из союзников (Фулько Миллер или Амидэль) получает переданную силу и ещё +1 к силе до конца раунда.']
  if(modern&&i===68&&!patch022)p=[...p.slice(0,4),'При выходе выманивает первого врага из Оплота в Дозор и наносит ему 1 урон. Получает +1 к силе, если в своём ряду нет других карт. Пропускает богов и боссов Хроник.']
  if(modern&&i===67&&fulko040)p=[...p.slice(0,4),"При выходе призывает Экспериментального мутанта силой 1 в свой ряд. При розыгрыше «Рассеивания магии» первый активный союзник (Фулько Миллер или Амидэль) получает переданную силу и ещё +1 до конца раунда."]
  profiles[i]=p
  talents[i]=p[0];basePower[i]=i===79&&!patch613?4:p[1];desc[i]=modern&&(!supply1||!patch613||i===61&&!patch614||i===60&&!patch616||(i===55||i===75)&&!patch617)?combat.legacyDescription(i,supply1):p[4]
 })
}
function campaign(game,boards=game.boards){
 return combat.campaign(game,boards,{profiles,basePower,row,cards,ordinaryIds,doctor,penaltyTargets,penalty,rowProtected,first,suit,miller})
}
// Doctor cards follow the same rank-based modifiers as ordinary units.
function power(i,a,b,game=g){
 if(i<first||i===mutant040)return strength(i,a,b)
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
 if(g.k===1)bonus=[5*(lane(a,2).length>=2),2*Math.floor(b.filter(i=>suit(i)===1).length/2)]
 if(g.k===2)bonus=[4*(ranks[0][0]>ranks[1][0]),3*(ranks[1][1]>ranks[0][1])]
 if(g.k===3)bonus=[g.chase+(g.balance===2&&conspiracy&&a.filter(i=>i<first&&basePower[i]<=4).length>=2?3:0),Number(conspiracy)*(g.balance===2?2:2+Math.min(3,a.filter(i=>basePower[i]>=6).length))]
 bonus[1]+=pressureBonus(g,boards)
 const support=a.filter(i=>i!==mutant040).length>=3?g.support:0
 bonus[0]+=support
 const totals=ranks.map((rs,j)=>rs.reduce((x,y)=>x+y,bonus[j]))
 return {values,ranks,bonus,totals,support}
}
let g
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
  if(!keep)for(const side of [0,1])g.magic.discard[side].push(...g.boards[side].filter(i=>i!==mutant040))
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
 if(j)g.boards[j].push(i)
 else if(g.magic){
  campaign(g).play(i,target)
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
 if(chase)g.pursuits=(g.pursuits||0)+1;else g.defenses=(g.defenses||0)+1
 if(chase){g.chase+=2;g.gate-=6;g.log.unshift('Погоня · +2 к силе, −6 воротам')}
 else {g.gate=Math.min(20,g.gate+2);g.log.unshift('Оборона · +2 воротам')}
 if(g.gate<=0){g.done='loss';g.reason='Врата разрушены.';return}
 advance(g)
}
function exchange(i){
 if(!g.swaps||g.side||g.pause||g.choice||!g.hands[0].includes(i)||!g.stocks[0].length)return
 g.changes=(g.changes||0)+1;g.swaps--;g.hands[0][g.hands[0].indexOf(i)]=g.stocks[0].pop()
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
// A cached client may finish an encounter it understands. Starting a new
// encounter or viewing a version 2 board requires the matching score rules.
export function needsRefresh(snapshot,body){
 if(body.mutants015!==true)return true
 const state=snapshot.state,start=body.act==='start'
 if((start||state?.magic?.fulko040)&&body.fulko040!==true)return true
 if(!start&&!state?.magic?.supply1)return false
 if(body.supply1!==true)return true
 if((start||state?.magic?.gods024)&&body.gods024!==true)return true
 if((start||state?.magic?.balance023)&&body.balance023!==true)return true
 if((start||state?.magic?.directed022)&&body.directed022!==true)return true
 if((start||state?.magic?.balance018)&&body.balance018!==true)return true
 if((start||state?.magic?.balance017)&&body.balance017!==true)return true
 if((start||state?.magic?.rows013)&&body.rows013!==true)return true
 if((start||state?.magic?.knights019)&&body.knights019!==true)return true
 if((start||state?.magic?.aura617)&&body.aura617!==true)return true
 if((start||state?.magic?.balance614)&&body.balance614!==true)return true
 if((start||state?.magic?.balance613)&&body.balance613!==true)return true
 return (start||state?.pressureVersion===2)&&body.pressureVersion!==2
}
// Each request binds its own state synchronously. No shared state across awaits.
export function step(snapshot,b){
 const {act,x}=b
 g=combat.upgrade(snapshot.state)
 useCampaignRules(act==='start'||!!g?.magic,act==='start'||!!g?.magic?.supply1,act==='start'||!!g?.magic?.balance613,act==='start'||!!g?.magic?.balance614,act==='start'||!!g?.magic?.reserve616,act==='start'||!!g?.magic?.aura617,act==='start'||!!g?.magic?.knights019,act==='start'||!!g?.magic?.rows013,act==='start'||!!g?.magic?.balance017,act==='start'||!!g?.magic?.balance018,act==='start'||!!g?.magic?.directed022,act==='start'||!!g?.magic?.balance023,act==='start'||!!g?.magic?.gods024,act==='start'||!!g?.magic?.fulko040)
 if(act==='start'){
  ids.splice(0,ids.length,...new Set(snapshot.bag.filter(i=>i===0||allIds.includes(i))))
  if(!Number.isInteger(b.stage)||!missions[b.stage]||!valid(x))throw Error('Проверь колоду и выбранный акт.')
  const book=g?.honors||{}
  recordPaths(book)
  start(b.stage,x)
  Object.assign(g,{honors:book,usedDeck:x.slice(),changes:0,pursuits:0,defenses:0})
 }else{
  if(!g||g.done)throw Error('Бой завершён.')
  if(g.choice){
   if(act!=='retreat'||typeof x!=='boolean')throw Error('Выбери действие у ворот.')
   retreat(x)
  }else if(g.pause){
   if(act!=='next')throw Error('Раунд завершён.')
   g.pause=false
  }else if(g.side){
   if(act!=='bot')throw Error('Ход противника.')
   move(g,decide(g))
  }else if(act==='swap'&&g.swaps&&g.hands[0].includes(x))exchange(x)
  else if(act==='play'&&(x===null||Number.isInteger(x)))move(g,x,b.target)
  else throw Error('Ход недоступен.')
 }
 if(g.done)recordAdventure(g,g.usedDeck)
 return g
}
export function visible(snapshot){
 const {state:stored,...account}=snapshot
 const state=combat.upgrade(stored)
 if(!state)return {...account,state:null}
 g=state
 useCampaignRules(!!state.magic,!!state.magic?.supply1,!!state.magic?.balance613,!!state.magic?.balance614,!!state.magic?.reserve616,!!state.magic?.aura617,!!state.magic?.knights019,!!state.magic?.rows013,!!state.magic?.balance017,!!state.magic?.balance018,!!state.magic?.directed022,!!state.magic?.balance023,!!state.magic?.gods024,!!state.magic?.fulko040)
 const totals=score(state).totals
 const {stocks,hands,focus,risk,honors,usedDeck,...board}=state
 const peek=board.boards[0].includes(60)?hands[1].slice(0,2):[]
 return {...account,state:{...board,totals,peek,stock:stocks[0].slice().sort((a,b)=>a-b),stocks:stocks.map(s=>Array(s.length).fill(null)),hands:[hands[0],Array(hands[1].length).fill(null)]}}
}

// Keep alternatives: a later winning deck may fit only one of two similar builds.
export function recordPaths(book, deck) {
 if (book.variety >= 4 || (!deck && book.pathsVersion===2)) return
 const keys = new Set(book.decks || [])
 const fresh=deck && [...deck].sort((a,b)=>a-b).join(',')
 if (fresh && book.pathsVersion===2 && keys.has(fresh)) return
 if (fresh) keys.add(fresh)
 if (!keys.size) return
 const decks = [...keys].map(key=>key.split(',').map(Number))
 const compatible = decks.map((cards,i)=>{
  const ids = new Set(cards)
  const earlier = new Set()
  for (let j=0;j<i;j++) {
   let shared=0
   for (const id of decks[j]) if (ids.has(id) && ++shared>15) break
   if (shared<=15) earlier.add(j)
  }
  return earlier
 })
 let best=[]
 function search(candidates, chosen) {
  if (chosen.length>best.length) best=chosen
  while (best.length<4 && chosen.length+candidates.length>best.length) {
   const i=candidates.pop()
   search(candidates.filter(j=>compatible[i].has(j)), [...chosen,i])
  }
 }
 search(decks.map((_,i)=>i),[])
 book.pathsVersion=2
 book.variety=best.length
 book.decks=best.length===4?best.map(i=>decks[i].join(',')):[...keys]
}

function recordAdventure(b,d){
 const x=b.honors??={},k=b.k,w=b.done==="win"
 const pairs=[[0],[60,61],[31,103],[63],[67],[12,14],[36,74],[50,80],[21,39],[77,144]]
 const mark=(id,ok)=>{if(ok)x[id]=1}
 const plain=d=>!d.some(i=>legendary.includes(i)||divine(i))
  x.battles=(x.battles||0)+Number(w)
  x.chain=w?(x.chain||0)+1:0;x.run=Math.max(x.run||0,x.chain)
  x.path=w?k===x.path?k+1:k===0?1:0:0;x.tour=Math.max(x.tour||0,x.path)
  mark('return',w&&x.lost===k);x.lost=b.done==='loss'?k:-1
  if(w){
   if(d)recordPaths(x,d)
   if(d&&d.length===20){
    const noSwap=b.changes===0
    const cover=key=>{
     const done=x[key+'Done']??=[]
     if(!done.includes(k))done.push(k)
     x[key]=done.length
    }
    mark('ashNoSwap',k===0&&noSwap)
    mark('doctorHuman',k===1&&!d.some(divine))
    mark('marshalSpare',k===2&&b.hands[0].length>=3)
    mark('perfectGate',k===3&&b.gate===20)
    mark('marshalTurn',k===2&&noSwap&&b.rounds[0][0]<b.rounds[0][1])
    if(plain(d))cover('plainActs')
    if(noSwap&&b.wins[0]===2&&b.wins[1]===0)cover('pureActs')
   }
   mark('clean'+k,b.wins[1]===0&&b.wins[0]===2)
   mark('turn'+k,b.rounds[0]?.[0]<b.rounds[0]?.[1])
   mark('spare',b.hands[0].length>=2);mark('steady',b.changes===0)
   if(d){mark('banner',!d.includes(0));mark('low',plain(d));mark('gold',d.includes(63)&&d.includes(67))}
  }
  mark('switch',b.changes>=3)
  b.rounds.forEach(([a,z],i)=>{
   const l=b.archive[i].left,n=new Set(l.map(row)).size
   mark('edge',a-z===1);mark('ten',a-z>=10);mark('tie',a===z);mark('heavy',a>=50)
   if(a<=z)return
   mark('three',n===3);mark('single',n===1);mark('few',l.length<=3)
   pairs.forEach((p,j)=>mark('ally'+j,p.every(c=>l.includes(c))))
  })
  if(k===3){
   mark('def',b.defenses);mark('chase',b.pursuits);mark('both',b.defenses&&b.pursuits)
   mark('wall',b.defenses>=3);mark('hold',w&&b.gate>=14);mark('risk',w&&b.gate<=4)
   mark('nohunt',w&&!b.pursuits);mark('hunt',w&&b.pursuits);mark('collapse',b.gate<=0)
   mark('repair',w&&x.broken);x.broken=b.gate<=0
  }
}
