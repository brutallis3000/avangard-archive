import {printedId,hasPrinted,modernMagic,reservePlan,reserveCommit,arc,spellIds,isSpell,order,epics,cards,divines,divine,legendary,rareIds,ordinaryIds,allIds,spec,profiles,row,sum,strength,deploy,capError,pick,lane,checkDeck,cost as supplyCost,carryOver,carryRating} from './rules.mjs'
const check=(v,msg='Действие недоступно. Обнови игру.')=>{if(!v)throw new Error(msg)}
const rand=n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n)
const draw=a=>a.splice(rand(a.length),1)[0]
const sample=(a,n)=>Array.from({length:n},()=>draw(a))
const cnt=(a,x)=>a.filter(v=>v===x).length
const kind=i=>divine(i)?3:legendary.includes(i)?2:rareIds.includes(i)||epics.includes(i)?1:0
const cost=i=>epics.includes(i)?250:[40,100,500,null][kind(i)]
const value=i=>epics.includes(i)?50:[5,20,100,300][kind(i)]
const count=(p,i)=>cnt(p.bag,i)
export const diamondIds=[24,72,104,105,106,107,108,113,114,115,116,117,118,119,120]
export const diamondPrice=6000
export const pantheonPrice=4000
const gold=(p,i)=>cnt(p.foils,i)
const diamond=(p,i)=>cnt(p.diamonds||[],i)
const plain=(p,i)=>Math.max(0,count(p,i)-gold(p,i)-diamond(p,i))
const diamondExtra=(p,i)=>Math.max(0,diamond(p,i)-1)
const normalExtra=(p,i)=>Math.max(0,plain(p,i)-(gold(p,i)||diamond(p,i)?0:1))
const cardFinish=(p,i)=>{const v=p?.finishes?.[i];return !p?0:v===0?0:v===1&&gold(p,i)?1:v===2&&diamond(p,i)?2:diamond(p,i)?2:gold(p,i)?1:0}
const dup=(p,i)=>count(p,i)-1
const extra=(p,i)=>Math.max(0,gold(p,i)-1)
const income=(p,i)=>value(i)*(normalExtra(p,i)+3*extra(p,i)+5*diamondExtra(p,i))
const drop=(p,i,variant=0)=>{
 check(allIds.includes(i)&&dup(p,i)>0,'Последнюю копию нельзя отдать')
 if(variant===2){check(diamondExtra(p,i)>0,'Последняя алмазная копия защищена');p.diamonds.splice(p.diamonds.indexOf(i),1)}
 else if(variant){check(extra(p,i)>0,'Последняя золотая копия защищена');p.foils.splice(p.foils.indexOf(i),1)}
 else check(normalExtra(p,i)>0,'Нужен обычный дубликат')
 p.bag.splice(p.bag.indexOf(i),1)
}
const gift=(p,i,g=false,d=false)=>{p.bag.push(i);if(d)(p.diamonds??=[]).push(i);else if(g)p.foils.push(i)}
const mutantPool=[27,185,186,187,188,189,190]
// Patch 55 launch gift: one entitlement per account present at the 21 Dec 2026 snapshot.
const newSpellGiftMaxPlayer=625
const newSpellGiftAvailable=p=>p.me<=newSpellGiftMaxPlayer&&!p.newSpells55Claimed
const newSpellGiftIds=spellIds.filter(i=>i>=230&&i<=239)
export function pack(p,t,paid=false){
 check(![5,6].includes(t)||paid,'Этот набор доступен только в Лавке')
 const ids=[],take=pool=>ids.push(draw(pool.filter(i=>!ids.includes(i))))

 if(t==='lands')take(allIds.filter(i=>i>=141&&i<=157))
 if(t===6||rand(100)<3)take(divines)
 if(t===2)take(legendary)
 // Preserve the old pool size with three normal slots for former common knights.
 while(ids.length<5){
 const v=draw([...allIds.filter(i=>!divine(i)&&!epics.includes(i)&&!ids.includes(i)),0,0,0].slice(0,allIds.length))
 if(v)ids.push(v);else take(ordinaryIds)
 }
 const floor=t==='login'?0:t===1?2:1
 while(ids.filter(i=>kind(i)>0).length<floor){ids.splice(ids.findLastIndex(i=>kind(i)===0),1);take([...rareIds,...legendary])}
 if(t===4||rand(100)<5){
 const slot=ids.findLastIndex((i,k)=>kind(i)<2&&(t!=='lands'||k!==0))
 ids[slot<0?4:slot]=draw([...epics])
 }
 // A free event pack uses the normal reward-pack rarity roll. Guarantee a
 // mutant by replacing a matching-rarity slot only when none rolled naturally.
 if(t==='mutants'&&!ids.some(i=>mutantPool.includes(i))){
  const tier=i=>epics.includes(i)?'epic':kind(i)
  const eligible=ids.map((i,k)=>k).filter(k=>mutantPool.some(i=>tier(i)===tier(ids[k])))
  const k=eligible.length?draw(eligible):ids.findIndex(i=>!divine(i))
  // Extremely rare all-legendary/god roll: no mutant of that rarity exists.
  const pool=mutantPool.filter(i=>tier(i)===tier(ids[k]))
  ids[k]=draw(pool.length?pool:mutantPool.filter(i=>rareIds.includes(i)))
 }
 // One guaranteed card in the diamond pack, uniformly selected from the diamond pool.
 // Prefer replacing a common slot; the other four keep their original rolls.
 let guaranteed
 if(t===5){
  guaranteed=draw(diamondIds.slice())
  if(!ids.includes(guaranteed)){
   const slot=ids.findLastIndex(i=>kind(i)===0)
   ids[slot<0?4:slot]=guaranteed
  }
 }
 const diamonds=paid?ids.filter(i=>i===guaranteed||diamondIds.includes(i)&&rand(100)===0):[]
 const shine=ids.filter(i=>!diamonds.includes(i)&&rand(diamondIds.includes(i)&&paid?9900:10000)<100)
 if(t===3&&!shine.length)shine.push(draw(ids.filter(i=>!diamonds.includes(i))))
 for(const i of ids)gift(p,i,shine.includes(i),diamonds.includes(i))
 return {prize:ids,shine,diamondPrize:diamonds}
}
const jobs={
 heroes:['Разыграй 10 карт героев',10,20],
 links:['Активируй 5 связок',5,25],
 lands:['Разыграй 3 локации',3,20],
 margin:['Выиграй раунд с перевесом от 15',1,30],
 raven:['Победи Ворона',1,25],
 pvp:['Заверши 2 дуэли PvP',2,30],
 humble:['Победи без легендарных карт и богов в колоде',1,40],
 fallen:['Собери 4 павших на поле одновременно',1,25],
 support:['Сыграй 5 карт с усилением союзников',5,25],
 played:['Разыграй 12 карт из руки',12,20],
 cast:['Разыграй 3 заклинания',3,25],
 god:['Разыграй бога',1,20],
 rare:['Разыграй 4 редкие карты',4,25],
 elite:['Разыграй 2 эпические или легендарные карты (кроме богов)',2,25],
 front:['Разыграй 5 карт Авангарда',5,20],
 watch:['Разыграй 5 карт Дозора',5,20],
 hold:['Разыграй 5 карт Оплота',5,20],
 roundsWon:['Выиграй 3 раунда',3,25],
 closeRound:['Выиграй раунд с перевесом от 1 до 3',1,30],
 fieldThree:['Разыграй карты всех трёх рядов в одном раунде',1,25],
 defeated:['Уничтожь 2 карты противника своим ходом',2,30],
 highRound:['Набери 45 силы в завершённом раунде',1,25],
 godless:['Победи без бога в колоде',1,30],
 matchWin:['Одержи победу в дуэли',1,20],
 veteranWin:['Победи Ветерана, Ворона или Стаю',1,25],
 comeback:['Выиграй матч после поражения в первом раунде',1,35],
 sweep:['Одержи сухую победу 2:0',1,30],
 duels:['Заверши 2 дуэли',2,20],
 streak:['Выполни все три поручения',3,30],
 wins:['Одержи 5 побед в PvP',5,1,'packs'],
 games:['Заверши 15 дуэлей',15,150],
 combo:['Активируй 25 связок',25,100,'dust'],
 wRaven:['Одержи 5 побед над Вороном или Стаей',5,1,'packs'],
 wVictory:['Одержи 8 побед в дуэлях',8,1,'packs'],
 wComeback:['Трижды выиграй матч после поражения в первом раунде',3,1,'packs'],
 wPlayed:['Разыграй 100 карт из руки',100,150],
 wSpells:['Разыграй 18 заклинаний',18,150],
 wRows:['В 10 раундах разыграй карты всех трёх рядов',10,150],
 wDefeated:['Уничтожь 8 карт противника своими ходами',8,100,'dust'],
 wRounds:['Выиграй 12 раундов',12,100,'dust'],
 wClose:['Выиграй 4 раунда с перевесом от 1 до 3',4,100,'dust'],
 wHigh:['Набери 45 силы в 5 завершённых раундах',5,100,'dust'],
 daily:['Выполни 15 поручений',15,2,'packs']
}
const make=k=>({k,label:jobs[k][0],need:jobs[k][1],reward:jobs[k][2],unit:jobs[k][3]||'coins',n:0})
const support=[1,9,10,55,56,75,79,82,87,90,99,100,103,104,105,106,107,108,113,114,115,116,118,120]
const group=(i,t)=>cards[i][1]===t
const dailyGroups=[
 ['heroes','lands','played','cast','rare','elite','front','watch','hold'],
 ['links','margin','fallen','support','roundsWon','closeRound','fieldThree','defeated','highRound'],
 ['raven','pvp','humble','godless','matchWin','veteranWin','comeback','sweep','duels','god']
]
const weeklyGroups=[['wins','wRaven','wVictory','wComeback'],['games','wPlayed','wSpells','wRows'],['combo','wDefeated','wRounds','wClose','wHigh']]
const questEligible=p=>{
 const ids=[...new Set(p.bag)].filter(i=>cards[i]&&profiles[i]&&(i===0||allIds.includes(i)))
 const count=f=>ids.filter(f).length
 const units=ids.filter(i=>!isSpell(i))
 const rows=new Set(units.map(row))
 const damage=ids.some(i=>[4,6,14,22,27,47,67,74,89,108,134,186,189,191,196,173,174,175,177,179,181].includes(i))
 return k=>({
 heroes:ids.some(i=>group(i,'Герои')),fallen:count(i=>group(i,'Павшие'))>=4,
 lands:ids.some(i=>group(i,'Локации')),support:ids.some(i=>support.includes(i)),humble:count(i=>kind(i)<2)>=DECK_SIZE,
 links:ids.some(i=>links[i]?.some(j=>ids.includes(j))),combo:ids.some(i=>links[i]?.some(j=>ids.includes(j))),
 cast:ids.some(isSpell),wSpells:count(isSpell)>=2,god:ids.some(divine),rare:count(i=>rareIds.includes(i))>=2,
 elite:ids.some(i=>epics.includes(i)||legendary.includes(i)),front:units.filter(i=>row(i)===0).length>=3,
 watch:units.filter(i=>row(i)===1).length>=3,hold:units.filter(i=>row(i)===2).length>=3,
 fieldThree:rows.size===3,wRows:rows.size===3,defeated:damage,wDefeated:damage,godless:count(i=>!divine(i))>=DECK_SIZE
 }[k]??true)
}
const possible=p=>dailyGroups.flat().filter(questEligible(p))
function newDailies(p){
 const eligible=questEligible(p),previous=p.dailies?.filter(j=>j.k!=='streak').map(j=>j.k)||[]
 p.questPrevious=previous
 return [...dailyGroups.map(group=>{const pool=group.filter(eligible),fresh=pool.filter(k=>!previous.includes(k));return make(draw(fresh.length?fresh:pool))}),make('streak')]
}
function newWeek(p,week){
 const n=Math.floor(Date.parse(week+'T00:00:00Z')/604800000),eligible=questEligible(p)
 const previous=new Set((p.tasks||[]).map(t=>t.k))
 return [...weeklyGroups.map((group,index)=>{
  const pool=group.filter(eligible),fresh=pool.filter(k=>!previous.has(k)),choices=fresh.length?fresh:pool
  const preferred=group[(n+index*2)%group.length]
  return make(choices.includes(preferred)?preferred:choices[(n+index)%choices.length])
 }),make('daily')]
}
const period=now=>{const d=new Date(now+10800000),date=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return [date,d.toISOString().slice(0,10)]}
function refresh(p,now){
 const [day,week]=period(now)
 // Previous versions promised rarity protection on every saved pack.
 p.loginPacks??=0
 p.seals??=0
 if(p.week!==week){p.week=week;p.weekly=0;p.ravenPaid=false;p.tasks=newWeek(p,p.week)}
 if(p.day!==day){
 p.day=day;p.packs++;p.loginPacks++;p.roll=true;p.dailies=newDailies(p)
 }
}
function seal(p){
 if(p.sealDay===p.day)return
 const pool=divines.filter(i=>!count(p,i))
 if(!pool.length)return
 p.sealDay=p.day
 if(++p.seals<7)return
 const god=draw(pool)
 gift(p,god)
 p.seals=0
 p.lastSealGift={day:p.day,god}
 p.receipts.unshift({day:p.day,label:cards[god][0],n:1,unit:'god'})
 p.receipts.length=Math.min(16,p.receipts.length)
}
function pay(p,k,n){
 const j=[...p.dailies,...p.tasks].find(t=>t.k===k)
 if(!j||!n||j.n>=j.need)return
 j.n=Math.min(j.need,j.n+n)
 if(j.n===j.need){
 p[j.unit]+=j.reward
 p.receipts.unshift({day:p.day,label:j.label,n:j.reward,unit:j.unit})
 p.receipts.length=Math.min(16,p.receipts.length)
 if(p.dailies.includes(j)&&k!=='streak'){const x=book(p);x.jobs=(x.jobs||0)+1;seal(p);pay(p,'streak',1);pay(p,'daily',1)}
 }
}
const links={230:[111,140],233:[7,58,101],234:[111,140],235:[7,58,101],185:[27,186,187,188,189,190],188:[27,185,186,187,189,190],1:[9],2:[100],3:[44],4:[13],6:[7],7:[6],8:[38],9:[2],14:[94],15:[97],16:[30,4,36,80],17:[97],18:[12],20:[34,125],22:[14],23:[86],30:[2,16,66],31:[4,16,36,80],36:[32],37:[11,46],38:[8],40:[41],41:[40],44:[3],45:[3,4,7,9,13],47:[92],48:[97],49:[93],50:[56,2],52:[51],54:[79],65:[103],73:[70],76:[3],77:[75],83:[84],84:[83],88:[86],91:[24],92:[94],94:[92],100:[2],109:epics,135:[134],139:order.filter(v=>v!==139),110:[109],121:[24,44],122:[43],123:[19],125:[79],126:[68],128:[12,14],129:[31],130:[40,41],131:[85],141:[55,56],142:[25],143:[86,88,2],144:[83,84,85],145:[76],146:[79],147:[],148:[92,5],149:[4,5],150:[2,41],151:[81],152:[93],153:[90,53,91],154:[103],155:[85],156:[78],157:[77],158:[142],159:[5],160:[6,4]}
const rivals={5:[110],11:[70],12:[95],20:[79],21:order,37:[94],39:[104],42:[119],46:order,48:[26,27,95]}
function track(g){
 for(let side of [0,1]){
 const a=g.boards[side],b=g.boards[1-side],v=g.stats[side]
 if(a.filter(i=>group(i,'Павшие')).length>=4)v.fallen=1
 for(const i of a)for(const [pool,board,tag] of [[links,a,'a'],[rivals,b,'b']]){
 if(!pool[printedId(i)]?.some(j=>hasPrinted(board,j)))continue
 const key=g.rounds.length+'-'+tag+i
 if(!v.used.includes(key)){v.used.push(key);v.combo++;v.links++}
 }
 }
}
// Both hands must be locked before any card or pass can be played.
// Private replacements share the round's step so simultaneous confirmations work.
function lockHand(g,side,ids){
 check(g.prep&&!g.prep[side]&&!g.done&&g.b,'Замены уже завершены.')
 const hand=g.hands[side],stock=g.stocks[side]
 check(Array.isArray(ids)&&ids.length<=g.swaps[side]&&ids.length<=stock.length&&new Set(ids).size===ids.length&&ids.every(i=>hand.includes(i)),'Проверь выбранные карты.')
 const fresh=sample(stock,ids.length)
 ids.forEach((v,j)=>hand[hand.indexOf(v)]=fresh[j])
 stock.push(...ids)
 if(ids.length)g.stats[side].changed=true
 g.drawn[side]=fresh
 g.swaps[side]=0
 g.prep[side]=true
 if(g.prep.every(Boolean)){delete g.prep;g.step++}
}
// Evaluate both ends of a link. The catalog also has conditional links
// (row count, enemy cards), so use the real board for all move scoring.
const affinity=(i,j)=>Number(links[i]?.includes(j)||false)+Number(links[j]?.includes(i)||false)
function bond(i,others){return others.reduce((n,j)=>n+affinity(i,j),0)}
const cores=[
 [40,41,130,128],[83,84,144,85],[92,94,148,14],[3,44,121,45],
 [8,38,128,130],[2,100,150,143],[134,135,139,109],[55,56,141,50],
 [76,145,3,44],[86,88,143,23],[4,16,31,129],[85,131,155,144],[27,185,188,189],[191,196,200],[192,193,197,198],[194,195,199]
]
// Only games without supply1 may use these historical limits. Their predealt
// hands and reserve remain untouched when a guest joins an existing table.
function legacyCapError(ids){
 const caps=[[spellIds,4,'Заклинания'],[divines,1,'Боги'],[[...legendary,...divines],2,'Легендарные с богами'],[epics,3,'Эпические'],[rareIds,5,'Редкие'],[[0],1,'Личные']]
 const cap=caps.find(([pool,max])=>ids.filter(i=>pool.includes(i)).length>max)
 return cap?cap[2]+' · максимум '+cap[1]:''
}
// Reserve mandatory spells before drafting any other card. Test completion in
// this bot's actual pool, so a cheap spell outside its pool cannot strand it.
function finishBotDeck(deck,pool,reserve,drawCount,score){
 const available=[...deck,...reserve,...pool]
 const fit=i=>!capError([...deck,...reserve,i],available)
 for(let left=DECK_SIZE-deck.length-reserve.length;left>0;left--){
  const candidates=pool.filter(i=>!deck.includes(i))
  const options=sample(candidates,Math.min(candidates.length,drawCount))
  const choice=options.sort((a,b)=>score(b)-score(a)).find(fit)??candidates.find(fit)
  check(choice!=null,'В пуле соперника не хватает доступных карт.')
  deck.push(choice)
 }
 deck.splice(10,0,...reserve)
 check(checkDeck(deck).valid,'Проверь колоду соперника.')
 return deck
}
// The hard bot only knows its own core. No forced spell quota. Treat each
// spell as a bid against the units still available, discounting repeated roles.
const ravenPartners={
 230:[111,140],233:[7,58,101],234:[111,140],235:[7,58,101],
 173:[4,16,36,80],174:[13,160],175:[74,136],176:[138,159],
 177:[67,89],178:[78],179:[111,140],180:[7,58,101],
 181:[10,29,116],182:[91,64],183:[91,64],184:[74,136]
}
// Pick a patron first, then draft toward its actual effect.
const ravenThemes={
 24:[195,197,198,3,44,121,8,38,12,14,22,41,91,128,183],
 104:[236,194,199,45,23,129,75,56,141,83,84,144,131,155],
 105:[200,45,110,112,133,138,129,131,135,83,84,144],
 106:[235,2,86,88,100,103,143,150,50,28,29,97,99,101],
 107:[234,3,44,8,38,40,41,83,84,55,56,141,134,135],
 108:[239,191,196,4,6,22,27,47,74,136,134,186,189,16,36,80,175,184],
 113:[2,12,19,4,6,22,31,44,56,74,84,92,94,98,141],
 114:[231,232,239,4,16,36,80,31,30,129,13,173,174,175,176,179,181],
 115:[195,196,197,198,8,38,12,14,22,40,41,43,130,128,160,20,21],
 116:[233,236,193,197,198,50,60,61,109,110,112,137,138,85,91,29,181,184],
 117:[230,234,55,56,141,75,77,14,111,126,68,67,179,174],
 118:[233,235,192,197,7,10,29,51,58,101,127,85,137,6,22,141,83,84,144],
 119:[237,238,43,122,67,89,61,59,111,14,176,177,178,179],
 120:[55,56,141,75,77,40,41,130,3,44,76,92,94,148]
}
const ravenAdvanced=level=>level==='raven'||level==='flock'
const ravenBudget=(level,flock027=false)=>level==='flock'?(flock027?135:120):100
function buildRaven(level='raven',forcedGod,flock027=false){
 const budget=ravenBudget(level,flock027),god=forcedGod??draw(divines.slice())
 check(divine(god),'Неизвестный покровитель')
 const theme=ravenThemes[god],pool=allIds.filter(i=>!divine(i))
 const deck=[god],available=[god,...pool]
 const fit=i=>!checkDeck([...deck,i],available,budget).error
 const archetype=draw(cores.filter(c=>c.some(i=>theme.includes(i))||rand(3)===0))??draw(cores.slice())
 const themeUnits=theme.filter(i=>!isSpell(i))
 if(level==='flock'&&flock027){
  const priority=i=>profiles[i][1]+Math.min(7,bond(i,deck)*2.5)-.55*supplyCost(i)+rand(180)/100
  for(let n=0;n<5;n++){const i=themeUnits.filter(i=>!deck.includes(i)&&fit(i)).map(i=>[i,priority(i)]).sort((a,b)=>b[1]-a[1])[0]?.[0];if(i!=null)deck.push(i)}
  for(const i of archetype)if(!deck.includes(i)&&fit(i)&&bond(i,deck))deck.push(i)
 }else if(level==='flock'){
  for(const i of sample(themeUnits.slice(),3+rand(2)))if(fit(i))deck.push(i)
  for(const i of sample(archetype.slice(),2+rand(2)))if(!deck.includes(i)&&fit(i))deck.push(i)
 }else{
  // Preserve actual combinations instead of taking isolated themed cards.
  for(const i of archetype)if(fit(i))deck.push(i)
  for(let n=0;n<3;n++){
   const choices=themeUnits.filter(i=>!deck.includes(i)&&fit(i)).map(i=>[i,profiles[i][1]+2.7*bond(i,deck)-.65*supplyCost(i)+rand(400)/100]).sort((a,b)=>b[1]-a[1])
   if(choices.length)deck.push(choices[0][0])
  }
 }
 const openingCore=deck.slice(1),rowFocus=rand(3),style=rand(3),spellInterest=rand(5)
 while(deck.length<20){
  const remaining=budget-deck.reduce((n,i)=>n+supplyCost(i),0),slots=20-deck.length
  const ideal=remaining/slots
  const spellCount=deck.filter(isSpell).length
  const n=[0,1,2].map(r=>deck.filter(i=>!isSpell(i)&&row(i)===r).length)
  const score=i=>{
   const linked=Math.min(6,bond(i,deck)*2.1)
   const patron=theme.includes(i)?level==='flock'?5:3.2:0
   const core=archetype.includes(i)?1.5:0
   const price=supplyCost(i),spell=isSpell(i)
   const spellLinks=spell?ravenPartners[i]?.filter(v=>deck.includes(v)).length||0:deck.filter(isSpell).filter(v=>ravenPartners[v]?.includes(i)).length
   const base=spell?4.5+spellInterest*.8+spellLinks*1.6-spellCount*.9:profiles[i][1]+linked+Math.min(2,spellLinks)+(level==='raven'&&[59,61,74,6,22,47,85].includes(i)?2.5:0)
   const rowFit=spell?0:(style===0?Number(row(i)===rowFocus)*1.4:style===1?Math.max(0,3-n[row(i)])*.5:0)
   const over=level==='flock'&&order.includes(i)?Math.max(0,deck.filter(v=>order.includes(v)).length-1)*1.5+(i===109&&!theme.includes(i)?2:0):0
   return base+patron+core+rowFit+(level==='raven'?rand(280)/100-.45*Math.abs(price-ideal):rand(500)/100-1.6*Math.abs(price-ideal))-over
  }
  const candidates=pool.filter(i=>!deck.includes(i)&&(spellCount<4||!isSpell(i)))
  const options=sample(candidates.slice(),Math.min(candidates.length,level==='raven'?20:flock027?64:32))
  const sorted=(slots===1?candidates:options).map(i=>[i,score(i)]).sort((a,b)=>slots===1?supplyCost(b[0])-supplyCost(a[0])||b[1]-a[1]:b[1]-a[1])
  const choice=sorted.find(([i])=>fit(i))?.[0]??candidates.find(fit)
  check(choice!=null,'В пуле Ворона не хватает доступных карт.')
  deck.push(choice)
 }
 check(checkDeck(deck,undefined,budget).valid,'Проверь колоду Ворона.')
 // Random hand, guaranteed god, resurrection in reserve.
 const others=sample(deck.filter(i=>i!==god),19)
 const early=[...openingCore,...others.filter(i=>i!==183&&!openingCore.includes(i))].slice(0,9),late=others.filter(i=>!early.includes(i))
 return [...sample([god,...early],10),...late]
}
function reserveValue(i,hand){
 return (divine(i)?13:[59,61].includes(i)?11:isSpell(i)?5:profiles[i][1])+Math.min(6,bond(i,hand)*3)
}
function reserveBot(g,i,target){
 if(i!==60||!g.magic?.reserve616)return target
 const hand=g.hands[1].filter(x=>x!==60),stock=g.stocks[1]
 let best=null,delta=0
 for(const out of hand)for(const incoming of stock){
  const rest=hand.filter(x=>x!==out)
  const gain=reserveValue(incoming,rest)-reserveValue(out,rest)
  if(gain>delta){delta=gain;best=[out,incoming]}
 }
 return best
}
function ravenTurn(g){
 const board=arc(g),lead=board.score(1)-board.score(0),hand=g.hands[1]
 const passed=g.pass[0],enemyCount=g.hands[0].length,spare=hand.length-enemyCount
 const danger=g.wa>=1,finish=g.wb>=1,first=!g.rounds.length
 const pass=()=>move(g,'pass'),play=m=>move(g,'play',m.i,reserveBot(g,m.i,m.v))
 if(passed&&(lead>0||lead===0&&finish&&!danger))return pass()
 function choices(state,ids,side=1){
  const z=arc(state),before=z.score(1)-z.score(0),out=[]
  for(const i of ids){
   const targets=z.plans(side,i),rows=new Set()
   if(!targets.length&&!isSpell(i))targets.push(null)
   if(i===134&&z.duelTarget(side)!=null)targets.push('skipDamage')
   for(const v of targets){
    if(i===173&&v.length===3&&v[0]===v[1]&&v[1]===v[2])continue
    if(i===174){const r=z.pos(1-side,v);if(rows.has(r))continue;rows.add(r)}
    const guard=i===180||i===182
    const defense=guard&&!passed?z.protectionValue(i,v,before):0
    if(guard&&!defense&&!state.magic.supply1)continue
    const {held,states,dead,discard}=state.magic
    const next={...state,boards:state.boards.map(b=>b.slice()),magic:{
     spellTrial:state.magic.spellTrial,concentration:structuredClone(state.magic.concentration),moveCombo0:state.magic.moveCombo0,moveCombo1:state.magic.moveCombo1,
     copies048:state.magic.copies048,balance047:state.magic.balance047,rework046:state.magic.rework046,rw046ice0:state.magic.rw046ice0,rw046ice1:state.magic.rw046ice1,rw046command0:state.magic.rw046command0,rw046command1:state.magic.rw046command1,balance045:state.magic.balance045,ladron044:state.magic.ladron044,ladron058:state.magic.ladron058,godLab043:state.magic.godLab043,diplomacyUnique042:state.magic.diplomacyUnique042,rowAura042:state.magic.rowAura042,exhaustion031:state.magic.exhaustion031,balance030:state.magic.balance030,gods026:state.magic.gods026,summon025:state.magic.summon025,summonTest:state.magic.summonTest,ratAura:state.magic.ratAura,formationTest:state.magic.formationTest,auraTest:state.magic.auraTest,tokenPowerTest:state.magic.tokenPowerTest,gods024:state.magic.gods024,balance023:state.magic.balance023,directed022:state.magic.directed022,balance018:state.magic.balance018,balance017:state.magic.balance017,rows013:state.magic.rows013,knights019:state.magic.knights019,aura617:state.magic.aura617,balance614:state.magic.balance614,opened614:state.magic.opened614,balance613:state.magic.balance613,supply1:state.magic.supply1,pantheon55:state.magic.pantheon55,diplomacy54:state.magic.diplomacy54,balance53:state.magic.balance53,casts52:state.magic.casts52,held:held.map(m=>({...m})),states:states.map(m=>Object.fromEntries(Object.entries(m).map(([k,o])=>[k,{...o}]))),
     dead:dead.map(a=>a.slice()),discard:discard.map(a=>a.slice())}}
    const sim=arc(next)
    sim.apply(side,i,v,true)
    const margin=sim.score(1)-sim.score(0),gain=(margin-before)*(side?1:-1)
    const steal=i===61&&!state.magic.balance614&&z.diplomacyTargets(side).length>0
    const kills=next.magic.fx.deaths.filter(([s])=>s!==side)
    const denied=kills.reduce((n,[s,x])=>n+Math.min(2,(links[x]?.length||0)*.55)+([85,100,139].includes(x)?2:0),0)
    const cost=reserveValue(i,ids)
    const score=gain+defense*.65+carryRating(state,next,side,i,v)+(steal?6:0)+(passed?0:denied+(i===176?1.4:0))
    out.push({i,v,next,margin,cost,score})
   }
  }
  return out.sort((a,b)=>b.score-a.score||a.cost-b.cost)
 }
 const moves=choices(g,hand)
 if(!moves.length)return pass()
 if(passed){
  const win=moves.filter(m=>m.margin>0).sort((a,b)=>a.cost-b.cost||a.margin-b.margin)[0]
  if(win)return play(win)
  if(!danger&&lead< -26&&spare<=0)return pass()
 }else if(!danger){
  if(lead>=9&&spare<=0||lead>=6&&spare<0)return pass()
  if(lead< -10&&spare<=0&&moves[0].margin<=0||lead< -5&&spare<0&&hand.length<=7)return pass()
  if(first&&hand.length<=6&&lead>0&&spare<=0)return pass()
 }
 // Consider different cards even when many spells target the same row.
 const rank=m=>m.score+(passed?0:Math.min(5,bond(m.i,hand)*2.5))-
   (danger&&finish||passed?0:.32*m.cost)
 const seen=new Set(),short=moves.sort((a,b)=>rank(b)-rank(a)).filter(m=>!seen.has(m.i)&&seen.add(m.i)).slice(0,g.level==='flock'?6:4)
 let cheapest=Infinity,winning
 for(const m of short){
  const rest=hand.filter(i=>i!==m.i)
  // Plausible counters from public information only. No private draw or stock.
  const exposed=[...g.boards[0],...g.rounds.flatMap(r=>r.left),...g.magic.dead[0],...(g.spent?.[0]||[])].map(printedId).filter(i=>i<400)
  const replies=passed||!rest.length||!enemyCount?[]:choices(m.next,g.level==='flock'?g.hands[0]:[175,174,59, ...g.boards[0].flatMap(i=>links[i]||[]).slice(0,2),42]
   .filter((i,k,a)=>a.indexOf(i)===k&&!exposed.includes(i)&&allIds.includes(i)&&!(g.magic.supply1?capError:legacyCapError)([...new Set([...exposed,i])])),0)
  const reply=replies[0]
  const follow=choices(reply?.next??m.next,rest)
  if(passed)for(const f of follow)if(f.margin>0&&m.cost+f.cost<cheapest){cheapest=m.cost+f.cost;winning=m}
  const chain=follow[0]?.score||0
  const support=rest.some(i=>affinity(i,m.i)&&(!reply||reply.next.boards[1].includes(m.i)))
  const save=danger&&finish||passed?0:(first ? .36 : .24)
  m.plan=m.score-save*m.cost+.68*(chain-(reply?.score||0))+(support&&!passed?1:0)
 }
 if(winning)return play(winning)
 if(passed&&!danger&&spare<=0&&lead< -8&&!moves.some(m=>m.margin===0))return pass()
 const best=short.sort((a,b)=>b.plan-a.plan)[0]
 if(passed&&danger&&lead===0&&best.margin<=0&&hand.length===1)return pass()
 if(!danger&&!passed&&best.score<=0&&lead>0)return pass()
 return play(best)
}

function startHands(g){
 if(!g.magic||!g.tactical)return
 g.swaps=g.stocks.map((stock,j)=>Math.min(stock.length,g.hands[j].length,g.rounds.length?1:2))
 g.prep=g.swaps.map(n=>!n)
 if(g.prep.every(Boolean)){delete g.prep;return}
 if(!g.level||g.prep[1])return
 if(g.level==='lesson'){lockHand(g,1,[]);return}
 const hand=g.hands[1]
 // Only own cards and public discard are used. No reserve order or enemy hand.
 const value=i=>ravenAdvanced(g.level)?(i===183&&!g.magic.discard[1].length?2:reserveValue(i,hand)):divine(i)?15:i===183?(g.magic.discard[1].length?8:2):isSpell(i)?6:
  profiles[i][1]+([4,6,22,47,59,61,74].includes(i)?2:0)
 const weak=hand.filter(i=>value(i)<=(g.level==='easy'?3:4)).sort((a,b)=>value(a)-value(b))
 lockHand(g,1,weak.slice(0,g.swaps[1]))
}
// A real practice table uses normal move(), lockHand(), arc() and round rules.
function lessonTable(w,p){
 const decks=[[38,8,2,18,15,175,104,3,7,10,12,16,20,1,6,9,13,17,19,23],
 [3,2,7,15,1,8,38,20,12,19,6,9,10,13,16,17,18,23,4,22]]
 const g={magic:modernMagic(),tactical:true,starter:p.me,opener:p.me,drawn:[[],[]],id:++w.seq,a:p.me,b:-1,level:'lesson',boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:p.me,step:0,hands:decks.map(d=>d.slice(0,10)),stocks:decks.map(d=>d.slice(10)),swaps:[2,2],stats:decks.map(stats),day:p.day}
 g.drawn=g.hands.map(h=>h.slice())
 w.games.push(g);startHands(g);return g
}
function lessonRobot(g){
 const r=g.rounds.length+1,plan=[[3,2],[7,15,1],[8,38,20]][r-1]||[]
 const played=(g.moves||[]).filter(v=>v[1]===r&&v[2]===1&&v[3]!=null).length
 const i=plan[played]
 if(i==null||!g.hands[1].includes(i))return move(g,'pass')
 const target=arc(g).options(1,i)[0]
 return move(g,'play',i,target)
}
function table(w,p,level){
 const g={magic:modernMagic(),tactical:true,starter:p.me,drawn:[[],[]],id:++w.seq,a:p.me,b:0,level,boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:p.me,step:0,hands:[],stocks:[],swaps:[2,2],stats:[],day:p.day}
 seat(g,p)
 if(ravenAdvanced(level)){
 const recentGods=(p.log||[]).filter(e=>e.level===level&&divine(e.ravenGod)).slice(0,2).map(e=>e.ravenGod)
 if(level==='flock')g.flock027=true
 const deck=buildRaven(level,draw(divines.filter(i=>!recentGods.includes(i))),g.flock027)
 g.raven010=true;g.b=-1;g.hands.push(deck.slice(0,10));g.stocks.push(deck.slice(10));g.stats.push(stats(deck))
 }else if(level){
 const pool=level==='easy'?[...ordinaryIds]:allIds.filter(i=>!isSpell(i)&&!divine(i))
 const easy=level==='easy',deck=easy?[175]:[draw([175,184]),174]
 const value=i=>profiles[i][1]+(!deck.some(j=>row(j)===row(i))?1:0)+([4,6,22,47,74].includes(i)?1.8:0)
 finishBotDeck(deck,pool,easy?[]:[180],easy?3:1,value)
 g.b=-1;g.hands.push(deck.slice(0,10));g.stocks.push(deck.slice(10));g.stats.push(stats(deck))
 }
 w.games.push(g)
 if(level&&g.magic){
  g.opener=g.starter=g.turn=rand(2)?g.a:g.b
  startHands(g)
 }
 return g
}
const stats=d=>({initial:d.slice(),cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0,plain:d.every(i=>kind(i)<2)})
function validateDeck(ids,bag,modern=true){
 check(Array.isArray(ids)&&ids.length===DECK_SIZE&&new Set(ids).size===DECK_SIZE,'Собери 20 разных карт.')
 if(!modern){
  check(ids.every(i=>Number.isSafeInteger(i)&&(i===0||allIds.includes(i))&&(!bag||bag.includes(i))),'Недоступная карта')
  const error=legacyCapError(ids)
  check(!error,error);return
 }
 const result=checkDeck(ids,bag)
 check(result.valid,result.error)
}
function seat(g,p){
 upgradePlayer(p)
 if(p.rev!=null)check(Array.isArray(p.bag))
 validateDeck(p.deck,p.bag,!!g.magic?.supply1)
 const pool=p.deck.slice(),hand=sample(pool,10)
 // Keep ten cards, one random opening slot is reserved for the deck's god.
 const godIndex=g.magic?.pantheon55?pool.findIndex(divine):-1
 if(godIndex>=0){
  const k=rand(hand.length),other=hand[k]
  hand[k]=pool[godIndex];pool[godIndex]=other
 }
 g.hands.push(hand);g.stocks.push(sample(pool,pool.length));if(g.tactical)g.drawn[g.hands.length-1]=hand.slice();g.stats.push(stats(p.deck))
}
// Only public board changes are recorded. Never persist a raw request or either hand.
function fieldValues(g){
 const z=g.magic&&arc(g)
 return g.boards.map((ids,s)=>new Map(ids.map(i=>[i,z?z.power(s,i):strength(i,ids,g.boards[1-s])])))
}
function recordMove(g,side,k,i,target,before){
 const z=g.magic&&arc(g),after=fieldValues(g),changes=[]
 for(let s=0;s<2;s++)for(const id of new Set([...before[s].keys(),...after[s].keys()])){
  const a=before[s].get(id),b=after[s].get(id)
  if(a!==b)changes.push([s,id,a??null,b??null])
 }
 const fx=k==='play'&&g.magic?.fx?.step===g.step+1?g.magic.fx:null
 const points=after.map((values,s)=>[...values.values()].reduce((a,b)=>a+b,z?z.initiative(s):0))
 const targets=fx?.targets||fx?.mended||(fx?.returned!=null?[fx.returned]:null)||fx?.volley||((fx?.v!=null)?[fx.v]:[])
 const hits=fx?.hits||[]
 const notes=[]
 if(target==='skipDamage'&&fx)notes.push(g.magic.rowAura042&&[17,68,93,188].includes(i)?'noShift':'skip')
 if(fx&&i===61&&g.magic.diplomacy54&&!targets.length)notes.push('noRecruit')
 if(fx&&([4,6,22,27,47,74].includes(i)||i===134&&g.magic.casts52||i===108&&g.magic.pantheon55)&&!hits.length&&!notes.length)notes.push('quiet')
 if(fx&&i===43&&!z.st(side,i).mute&&g.boards[1-side].includes(85)&&!z.st(1-side,85).mute)notes.push('light')
 const effect={targets,hits,notes,saves:fx?.saves||[],deaths:fx?.deaths||[]}
 if(fx?.rewards?.length)effect.rewards=fx.rewards
 if(fx?.ladronHits?.length)effect.ladronHits=fx.ladronHits
 if(fx?.shift)effect.shift=fx.shift
 if(fx?.shifts)effect.shifts=fx.shifts
 if(fx?.returns)effect.returns=fx.returns
 if(fx?.banished!=null)effect.banished=fx.banished
 if(fx?.retaliations)effect.retaliations=fx.retaliations
 if(fx?.summoned?.length)effect.summoned=fx.summoned
 ;(g.moves??=[]).push([g.step+1,g.rounds.length+1,side,k==='pass'?null:i,points,changes,effect])
}
function move(g,k,i,target){
 check(!g.prep,'Сначала завершите замену карт. Если кнопки нет, обнови Гримуар.')
 const side=g.turn===g.a?0:1,opp=1-side,h=g.hands[side],v=g.stats[side]
 check(!g.done&&!g.pass[side]&&g.b)
 const before=fieldValues(g)
 if(k==='pass')g.pass[side]=true
 else{
 check(h.includes(i))
 if(k==='swap'){
 const stock=g.stocks[side]
 check(g.swaps[side]>0&&stock.length&&(!g.magic||!g.boards.some(b=>b.length)))
 v.changed=true;g.swaps[side]--;h[h.indexOf(i)]=stock.pop()
 if(g.tactical)stock.unshift(i)
 g.step++;return
 }
 check(k==='play')
 const plan=reservePlan(g,side,i,target)
 if(i===60&&g.magic?.reserve616)target=null
 if(g.magic){arc(g).apply(side,i,target);if(isSpell(i))(g.spent??=[[],[]])[side].push(i)}
 else [g.boards[side],g.boards[opp]]=deploy(i,g.boards[side],g.boards[opp],g.rounds,side?'right':'left')
 h.splice(h.indexOf(i),1);if(reserveCommit(g,side,plan))v.changed=true;v.cards++;if(group(i,'Герои'))v.heroes++;if(group(i,'Локации'))v.lands++;if(support.includes(i))v.support++
 track(g);if(!h.length)g.pass[side]=true
 }
 recordMove(g,side,k,i,target,before)
 g.step++;g.swaps[side]=0
 if(g.pass.every(Boolean)){
 const [left,right]=g.boards,a=g.magic?arc(g).score(0):sum(left,right),b=g.magic?arc(g).score(1):sum(right,left)
 g.rounds.push({a,b,left,right,shared:!!g.tactical&&a===b})
 if(a>b||g.tactical&&a===b)g.wa++
 if(b>a||g.tactical&&a===b)g.wb++
 if(Math.abs(a-b)>=15)g.stats[a>b?0:1].margin=1
 if(g.tactical){
 if(g.rounds.length>=3||Math.max(g.wa,g.wb)>=2){g.done=true;return}
 g.drawn=g.hands.map((hand,j)=>{
 const stock=g.stocks[j],n=Math.min(3,10-hand.length,stock.length)
 // Shuffle the reserve between rounds, including cards returned by swaps.
 const cards=sample(stock,n)
 hand.push(...cards)
 return cards
 })
 const nextBoards=g.magic?.supply1?carryOver(g):[[],[]]
 if(g.magic&&!g.magic.supply1)for(let s of [0,1])g.magic.discard[s].push(...g.boards[s])
 if(g.magic?.casts52)g.magic.casts52=[0,0]
 g.pass=[false,false];g.boards=nextBoards
 g.swaps=g.stocks.map(stock=>Number(g.rounds.length===1&&stock.length>0))
 g.starter=g.turn=g.magic?(g.rounds.length===1?(g.opener===g.a?g.b:g.a):g.opener):a===b?(g.starter===g.a?g.b:g.a):a>b?g.a:g.b
 startHands(g)
 return
 }
 // Finish pre-4.0 tables under their original rules.
 g.pass=g.hands.map(h=>h.length===0)
 if(g.rounds.length===3||Math.max(g.wa,g.wb)===2||g.pass.every(Boolean)){g.done=true;return}
 g.boards=[[],[]];g.turn=g.pass[0]?g.b:g.pass[1]||a>b?g.a:g.b
 }else g.turn=g.pass[0]?g.b:g.pass[1]?g.a:side?g.a:g.b
}
// Expected margin without consuming randomness or seeing the other hand.
function botMargin(i,b,a,rounds){
 const [us,them]=deploy(i,b,a,rounds,'right',true)
 if(i===61){
  const targets=them.filter(v=>ordinaryIds.includes(v)&&profiles[v][1]<=4&&!us.includes(v))
  if(targets.length)return targets.reduce((acc,v)=>{
   const own=[...us,v],other=them.filter(z=>z!==v)
   return acc+sum(own,other)-sum(other,own)
  },0)/targets.length
 }
 return sum(us,them)-sum(them,us)
}
function magicBot(g){
 if(ravenAdvanced(g.level)&&g.tactical)return ravenTurn(g)
 const board=arc(g),lead=board.score(1)-board.score(0),hand=g.hands[1]
 const passed=g.pass[0],hard=g.level==='raven',easy=g.level==='easy'
 const mustWin=g.wa>0,spare=hand.length-g.hands[0].length
 const pass=()=>move(g,'pass')
 if(passed&&(lead>0||lead===0&&g.wb>g.wa))return pass()
 function choices(state,ids,first){
  const z=arc(state),before=z.score(1)-z.score(0),out=[]
  for(const i of ids){
   const targets=z.plans(1,i),rows=new Set()
   if(!targets.length&&!isSpell(i))targets.push(null)
   if(i===134&&z.duelTarget(1)!=null)targets.push('skipDamage')
   for(const v of targets){
    if(i===173&&v.length===3&&v[0]===v[1]&&v[1]===v[2])continue
    if(i===174){const r=z.pos(0,v);if(rows.has(r))continue;rows.add(r)}
    const guard=i===180||i===182
    const defense=guard&&first&&!passed?z.protectionValue(i,v,before):0
    if(guard&&!defense&&!state.magic.supply1)continue
    const next={...state,boards:state.boards.map(b=>b.slice()),magic:structuredClone(state.magic)}
    const sim=arc(next)
    sim.apply(1,i,v,true)
    const margin=sim.score(1)-sim.score(0),gain=margin-before
    const steal=i===61&&!state.magic.balance614&&z.diplomacyTargets(1).length>0
    const cost=divine(i)?13:[59,61].includes(i)?11:isSpell(i)?5:profiles[i][1]
    const score=gain+defense*.65+carryRating(state,next,1,i,v)+(steal?6:0)-(i===174&&gain<4?2:0)
    out.push({i,v,next,margin,cost,score})
   }
  }
  return out.sort((a,b)=>b.score-a.score||a.cost-b.cost)
 }
 const moves=choices(g,hand,true)
 const play=m=>move(g,'play',m.i,reserveBot(g,m.i,m.v))
 if(!moves.length)return pass()
 if(passed){
  const wins=moves.filter(m=>m.margin>0).sort((a,b)=>a.cost-b.cost||a.margin-b.margin)
  if(wins.length)return play(wins[0])
  if(!mustWin&&lead< -15&&spare<=0)return pass()
 }else if(!mustWin&&g.rounds.length<2){
  if(lead>=(easy?7:hard?14:11)&&spare<=0)return pass()
  if(!easy&&lead< -14&&spare<0&&moves[0].margin<=0)return pass()
 }
 // Forecast a second play from our own hand only, with bounded search.
 if(hard&&hand.length>1){
  const shortlist=moves.slice(0,4)
  for(const m of shortlist){
   const follow=choices(m.next,hand.filter(i=>i!==m.i),false)
   const finish=passed&&follow.filter(f=>f.margin>0).sort((a,b)=>a.cost-b.cost)[0]
   m.plan=finish?100-m.cost-finish.cost:m.score+.72*Math.max(0,follow[0]?.score||0)
  }
  shortlist.sort((a,b)=>b.plan-a.plan)
  if(shortlist[0].plan>0)return play(shortlist[0])
 }
 if(moves[0].score<=0)return pass()
 if(easy&&!passed)return play(draw(moves.filter(m=>m.score>=moves[0].score-2)))
 return play(moves[0])
}
function robot(g,capture){
 for(let k=0;!g.done&&!g.prep&&g.turn===-1;k++){
 check(k<32)
 if(capture)capture()
 if(g.level==='lesson'){lessonRobot(g);continue}
 if(g.magic){magicBot(g);continue}
 const [a,b]=g.boards,lead=sum(b,a)-sum(a,b),hand=g.hands[1]
 let x,stop=g.pass[0]&&lead>0
 if(g.level==='easy'){stop||=!g.pass[0]&&lead>=5;x=hand[rand(hand.length)]}
 else{
 const order=hand.map(i=>[i,botMargin(i,b,a,g.rounds)]).sort((u,v)=>u[1]-v[1])
 const ahead=order.find(v=>v[1]>0)
 stop||=g.rounds.length<2&&!g.wa&&((lead>=8&&hand.length<=g.hands[0].length)||(lead< -13&&!ahead&&b.length>=2&&hand.length<g.hands[0].length&&!g.pass[0]))
 x=(ahead||order.at(-1))?.[0]
 if(!stop&&g.level==='raven'){
 if(ahead)x=(order.find(([i,n])=>n>0&&!divine(i))||ahead)[0]
 else if(hand.length>1){
 const pairs=hand.flatMap(i=>hand.filter(j=>j!==i).map(j=>{const [f,opp]=deploy(i,b,a,g.rounds,'right',true),n=botMargin(j,f,opp,g.rounds);return [i,n>0?n+(divine(i)||divine(j)?100:0):1000-n]}))
 x=pairs.sort((l,r)=>l[1]-r[1]||Number(divine(l[0]))-Number(divine(r[0])))[0][0]
 }
 }
 }
 move(g,stop||x==null?'pass':'play',x)
 }
}
// Derived only from the authoritative public move log and completed rounds.
function questProgress(g,side,won=false){
 const m=(g.moves||[]).filter(v=>v[2]===side&&Number.isInteger(v[3])),ids=m.map(v=>v[3]),units=ids.filter(i=>profiles[i]&&!isSpell(i))
 const printed=i=>(i===29||i===127)?(g.magic?.rows013?1:2):profiles[i][3]
 const byRound=new Map()
 for(const v of m){if(!profiles[v[3]]||isSpell(v[3]))continue;const rows=byRound.get(v[1])||new Set();rows.add(printed(v[3]));byRound.set(v[1],rows)}
 const fieldThree=[...byRound.values()].filter(r=>r.size===3).length
 const scores=g.rounds.map(r=>side?[r.b,r.a]:[r.a,r.b]),roundsWon=scores.filter(([a,b])=>a>b).length,closeRound=scores.filter(([a,b])=>a>b&&a-b<=3).length,highRound=scores.filter(([a])=>a>=45).length
 const defeated=m.reduce((n,v)=>n+(v[6]?.deaths||[]).filter(d=>d[0]===1-side&&d[1]<400).length,0)
 const played=ids.length,cast=ids.filter(isSpell).length,matchWin=Number(won),comeback=Number(won&&scores[0]?.[0]<scores[0]?.[1]),sweep=Number(won&&scores.length===2&&roundsWon===2)
 const godless=Number(won&&g.stats[side].initial?.length===DECK_SIZE&&!g.stats[side].initial.some(divine))
 const veteranWin=Number(won&&['veteran','raven','flock'].includes(g.level)),countRow=r=>units.filter(i=>printed(i)===r).length
 return {played,cast,god:ids.filter(divine).length,rare:ids.filter(i=>rareIds.includes(i)).length,elite:ids.filter(i=>epics.includes(i)||legendary.includes(i)).length,front:countRow(0),watch:countRow(1),hold:countRow(2),roundsWon,closeRound,fieldThree,defeated,highRound,godless,matchWin,veteranWin,comeback,sweep,duels:Number(!!g.done||won),wRaven:Number(won&&['raven','flock'].includes(g.level)),wVictory:matchWin,wComeback:comeback,wPlayed:played,wSpells:cast,wRows:fieldThree,wDefeated:defeated,wRounds:roundsWon,wClose:closeRound,wHigh:highRound}
}
function finish(w,g,now,conceded=0){
 if(g.level==='lesson'){
 if(!conceded&&g.done&&g.rounds.length>=2&&g.stats[0].cards>=3){
  const p=w.players.find(p=>p.me===g.a)
  if(p){if(!book(p).baptism&&!p.awardCoins?.[151]){book(p).baptism=1;p.packs++;g.lessonReward=true} p.lesson='done';payHonors(p);p.rev++}
 }
 w.games=w.games.filter(x=>x!==g);return
 }
 const {id,a,b,level,wa,wb,rounds}=g
 const result=conceded?(conceded===a?b:a):wa===wb?0:wa>wb?a:b
 if(!level&&!conceded&&result&&g.stats.every(q=>q.cards>=3)&&rounds.length>=2&&g.day===new Date(now+10800000).toISOString().slice(0,10))settle(w,g,result,now)
 for(const p of w.players.filter(p=>[a,b].includes(p.me))){
 refresh(p,now)
 const side=p.me===a?0:1,v=g.stats[side],won=result===p.me
 const valid=!conceded&&g.stats.every(q=>q.cards>=3)&&rounds.length>=2&&g.day===p.day
 const packs=p.packs
 const flockPrize=valid&&won&&level==='flock'&&p.flockWeek!==p.week
 if(flockPrize){p.flockWeek=p.week;p.packs+=2;p.receipts.unshift({day:p.day,label:'Стая Воронов',n:2,unit:'packs'});p.receipts.length=Math.min(16,p.receipts.length)}
 const victoryCoins=valid&&won?(!level?30:level==='flock'?(flockPrize?0:20):level==='raven'?10:level==='veteran'?5:0):0
 if(victoryCoins){p.coins+=victoryCoins;if(level==='flock'){p.receipts.unshift({day:p.day,label:'Стая Воронов',n:victoryCoins,unit:'coins'});p.receipts.length=Math.min(16,p.receipts.length)}}
 if(valid){
 tacticRounds(p,g,side);challenges(p,g,side,won)
 if(!level)pay(p,'pvp',1)
 for(const k of ['heroes','links','lands','margin','fallen','support','combo'])pay(p,k,v[k])
 pay(p,'games',1)
 for(const [k,n] of Object.entries(questProgress(g,side,won)))pay(p,k,k==='duels'?1:n)
 if(won){
 if(v.plain)pay(p,'humble',1)
 if(level==='raven'){pay(p,'raven',1);if(!p.ravenPaid){p.ravenPaid=true;p.packs++}}
 if(!level){p.wins++;p.weekly++;pay(p,'wins',1);if(p.weekly===3)p.packs++}
 }
 }
 const entry={moves:g.moves,victoryCoins,id,a,b,level,bot:!!level,wa,wb,rounds,result,conceded:!!conceded,credited:!!valid,prize:p.packs>packs,running:p.wins,updated:new Date(now).toISOString()}
 if(ravenAdvanced(level)&&g.magic?.balance613&&Array.isArray(g.stats?.[1]?.initial)){entry.balanceVersion=g.raven010?'0.1.10':g.magic.knights019?'0.1.9':g.magic.aura617?'6.1.7':g.magic.reserve616?'6.1.6':g.magic.balance614?'6.1.4':'6.1.3';entry.ravenSpells=g.stats[1].initial.filter(isSpell).length;entry.ravenOS=checkDeck(g.stats[1].initial,undefined,ravenBudget(level,g.flock027)).spent;entry.ravenGod=g.stats[1].initial.find(divine);if(g.flock027)entry.flockVersion='0.1.27'}
 duelRecord(book(p),entry,p.me);p.log.unshift(entry);p.log.length=Math.min(80,p.log.length);p.rev++
 payHonors(p)
 if(level){g.wonPack=entry.prize;g.flockPrize=flockPrize;g.credited=entry.credited}
 // Save only the authenticated player's projection of the latest PvP table.
 // It is separate from active games and is never used to settle rewards.
 if(!level&&g.b&&p.me!==conceded){
  p.reviewTable=structuredClone({...project(g,p,w),done:true,preparing:false,credited:entry.credited,result,conceded:!!conceded})
 }
 }
 w.games=w.games.filter(x=>x!==g)
}
function project(g,p,w){
 const i=p.me===g.a?0:1,j=1-i
 const {id,a,b,boards,wa,wb,level,turn,rounds,step,pass,done,credited,wonPack}=g
 const rival=w.players.find(x=>x.me===(i?a:b))
 return {lessonReward:!!g.lessonReward,moves:g.moves,preparing:!!g.prep,locked:!!g.prep?.[i],magic:g.magic,flockPrize:!!g.flockPrize,opener:g.opener,id,a,b,boards,wa,wb,level,turn,rounds,step,pass,done,credited,wonPack,bot:!!level,tactical:!!g.tactical,drawn:g.drawn?.[i]||[],reserve:g.stocks[i].length,stock:g.stocks[i].slice().sort((a,b)=>a-b),spent:g.spent?.[i]||[],hand:g.hands[i],swaps:!g.prep&&g.magic&&g.boards.some(b=>b.length)?0:g.swaps[i],
 opponent:rival?display(rival):null,sizes:g.hands.map(h=>h.length),foeSize:g.hands[j]?.length||0,rivalFace:boards[j].includes(0)||(boards[i].includes(60)&&g.hands[j]?.slice(0,2).includes(0))?rival?.publicFace:null,foil:boards[j].filter(v=>cardFinish(rival,v)===1),diamond:boards[j].filter(v=>cardFinish(rival,v)===2),peek:boards[i].includes(60)?g.hands[j]?.slice(0,2):[],progress:{...g.stats[i],...questProgress(g,i)}}
}

const DECK_SIZE=20
function expandDeck(cards,bag,starter=false){
 if(cards?.length!==16)return
 // SQL used to give a chronicle card in a starter slot. Keep it in the
 // collection, but fill that spot with a playable unit too. Never trim a
 // saved 20-card deck or an already dealt hand.
 if(starter)for(let k=cards.length-1;k>=0;k--)if([34,35].includes(cards[k]))cards.splice(k,1)
 for(let left=DECK_SIZE-cards.length;left>0;left--){
  const pool=ordinaryIds.filter(i=>!cards.includes(i))
  const collection=[...cards,...pool]
  const owned=pool.filter(i=>bag.includes(i))
  const choices=owned.length?owned:pool
  const legal=choices.filter(i=>!capError([...cards,i],collection))
  // Retain every existing pick in a migrated non-starter. If the original
  // choices alone prevent a legal deck, the player repairs it in the editor.
  const options=legal.length?legal:choices.sort((a,b)=>supplyCost(a)-supplyCost(b)).slice(0,1)
  const n=[0,1,2].map(r=>cards.filter(i=>row(i)===r).length)
  const min=Math.min(...options.map(i=>n[row(i)]))
  const id=pick(options.filter(i=>n[row(i)]===min))
  if(!bag.includes(id))bag.push(id)
  cards.push(id)
 }
}

function upgradePlayer(p){
 const original=p.deck.length===16?p.deck.slice():null
 if(original)expandDeck(p.deck,p.bag,p.bag.length===16&&original.every(i=>p.bag.includes(i)))
 for(const [i,slot] of (p.slots||[]).entries()){
  if(slot?.cards?.length!==16)continue
  if(i===p.activeSlot&&slot.cards.every((v,k)=>(original||p.deck)[k]===v))slot.cards=p.deck.slice()
  else expandDeck(slot.cards,p.bag)
 }
}
// Canonical practice replay. Only player decisions travel over the bridge.
function baptismReplay(trace){
 if(!Array.isArray(trace)||trace.length>14)return null
 const hand=[38,8,2,18,15,175,104,3,7,10],stock=[12,16,20,1,6,9,13,17,19,23]
 const g={a:1,b:-1,opener:1,tactical:true,magic:modernMagic(),boards:[[],[]],rounds:[],step:0}
 const score=()=>[arc(g).score(0),arc(g).score(1)]
 let mine=0,foe=0,passed=false,done=false,target=false
 const play=(side,id,v=null)=>{
  if(!side)hand.splice(hand.indexOf(id),1)
  arc(g).apply(side,id,v)
  g.step++
 }
 const plan=[[38,3],[8,2],[0,15],[2,7],[18,1],[0],[15,8],[175],[8,38],[104,20]]
 function options(n){
  if(done)return []
  if(n<plan.length)return [plan[n][0]]
  return [0,...hand.filter(id=>[3,7,10].includes(id))]
 }
 for(const [n,id] of trace.entries()){
  if(!options(n).includes(id))return null
  const reply=plan[n]?.[1]
  if(!id){
   const [a,b]=score()
   if(a>=b)mine++
   if(b>=a)foe++
   g.rounds.push({a,b,left:g.boards[0],right:g.boards[1]})
   done=Math.max(mine,foe)>=2||g.rounds.length===3
   if(done)continue
   g.boards=carryOver(g)
   g.magic.casts52=[0,0]
   hand.push(...stock.splice(0,Math.min(3,10-hand.length)))
   passed=false
  }else if(target){
   play(0,175,id)
   target=false
  }else if(id===175)target=true
  else play(0,id)
  if(reply)play(1,reply)
  if(n===1||n===9)passed=true
 }
 return {g,hand,options:options(trace.length),target,passed,score:score(),mine,foe,done}
}

export function run(w,id,act,b={},now=Date.now()){
 check(Number.isSafeInteger(id)&&id>0)
 const player=n=>w.players.find(v=>v.me===n)
 const p=player(id)
 check(p&&Array.isArray(p.bag))
 // Add-only catalogue acknowledgement on the authenticated account.
 if(Array.isArray(b.albumSeen)&&b.albumSeen.length<=16){
  const valid=i=>Number.isInteger(i)&&i>=185&&i<=200
  const seen=[...new Set([...(p.albumSeen||[]),...b.albumSeen].filter(valid))].sort((a,b)=>a-b)
  if(seen.length)p.albumSeen=seen
 }
 const firstVisit=!p.slots&&!p.honors&&!p.rev&&!p.log?.length&&!p.wins&&!p.lesson
 book(p)
 w.rankings??={}
 publishRank(w,p)
 p.activeSlot??=0
 p.slots??=[{name:'Первая колода',cards:p.deck.slice()},null,null,null,null]
 upgradePlayer(p)
 delete p.pairs
 const legacyOffers=w.offers.filter(o=>o.want)
 if(legacyOffers.length)w.oldOffers=[...(w.oldOffers||[]),...legacyOffers]
 w.offers=w.offers.filter(o=>!o.want&&o.expires>now)
 const mine=()=>w.offers.filter(o=>o.owner===id)
 const held=i=>mine().filter(o=>o.give===i).length
 const free=i=>Math.max(0,normalExtra(p,i)-held(i))
 const last=p.day;refresh(p,now)
 if(!p.tasks)p.tasks=newWeek(p,p.week)
 if(!p.dailies){p.roll=true;p.dailies=newDailies(p)}
 let g=w.games.find(g=>[g.a,g.b].includes(id)),extraData=firstVisit?{lesson:'new'}:{}
 const {x,y}=b

// A ticket belongs to one account. Pair IDs prevent stale confirmations.
const queue=w.queue??=[]
const dropTicket=q=>queue.splice(queue.indexOf(q),1)
function release(q){
 const other=queue.find(t=>t.id===q.peer)
 if(other){delete other.peer;delete other.until;delete other.ready;delete other.pair}
 dropTicket(q)
}
for(const q of [...queue]){
 if(!queue.includes(q))continue
 if(q.expires<=now||q.until<=now&&!q.ready){
 const other=queue.find(t=>t.id===q.peer)
 if(other&&!other.ready&&q.until<=now)dropTicket(other)
 release(q)
}
}
let ticket=queue.find(t=>t.id===id)
if(ticket?.direct&&['ready','pulse','queue'].includes(act))check(false,'Дождись ответа или отмени вызов.')
if(ticket&&['train','join','host','resume','selectDeck','deck'].includes(act))check(false,'Сначала отмени поиск в разделе «Дуэль».')
if(act!=='read'&&act!=='pulse'){
 check(b.rev===p.rev&&last===p.day,'Состояние изменилось. Нажми «Обновить».')
 p.rev++
 }
 switch(act){
 case 'dress':{
  const v=awards(p)
  check(Array.isArray(x)&&x.length===4&&x.slice(0,3).every((n,j)=>Number.isInteger(n)&&(n===-1||v.allowed[j][n]===true))&&typeof x[3]==='boolean'&&(!x[3]||v.crown),'Сначала открой соответствующие достижения.')
  p.regalia=x.slice();break}
 case 'challenge':{
  validateDeck(p.deck,p.bag)
  check(id!==x&&leaders(w).slice(0,3).some(t=>t.id===x),'Этот игрок уже вне тройки лидеров.')
  check(!g&&!ticket&&!w.games.some(t=>[t.a,t.b].includes(x))&&!queue.some(t=>t.id===x),'Один из игроков уже занят.')
  check(!queue.some(t=>t.direct===id||t.direct===x),'Уже есть активный вызов.')
  check(!p.nextInvite||now>=p.nextInvite,'Между вызовами должна пройти минута.')
  p.nextInvite=now+60000;queue.push({id,direct:x,token:++w.seq,expires:now+120000});break}
 case 'refuse':case 'accept':{
  const t=queue.find(t=>t.direct&&t.token===x&&[t.id,t.direct].includes(id))
  check(t,'Срок вызова истёк.')
  dropTicket(t)
  if(ticket===t)ticket=null
  if(act==='refuse')break
  const q=player(t.id)
  check(id===t.direct&&q&&!g&&!ticket&&!w.games.some(u=>[u.a,u.b].includes(q.me)),'Игрок занят или вызов устарел.')
  check(leaders(w).slice(0,3).some(t=>t.id===id),'Состав лидеров изменился.')
  refresh(q,now);g=table(w,q,null);g.b=id;seat(g,p);g.opener=g.starter=g.turn=rand(2)?g.a:g.b;startHands(g);q.rev++;break}

 case 'read':break
 case 'queue': case 'pulse': case 'ready': case 'cancelQueue':{
 if(act==='queue'){
 check(!ticket&&!g);validateDeck(p.deck,p.bag)
 ticket={id,start:now,expires:now+25000}
 queue.push(ticket)
 }
 if(!ticket){check(act==='pulse'||act==='cancelQueue','Время подтверждения вышло. Обнови дуэль.');break}
 if(act==='cancelQueue'){release(ticket);ticket=null;break}
 ticket.expires=Math.max(ticket.expires,now+25000)
 if(act==='ready'){
 check(ticket.peer&&ticket.pair===x&&ticket.until>now,'Подтверждение устарело.')
 ticket.ready=true
 const other=queue.find(t=>t.id===ticket.peer)
 if(other.ready){
 const rival=player(other.id)
 check(!g&&rival&&!w.games.some(m=>[m.a,m.b].includes(other.id)))
 refresh(rival,now)
 g=table(w,rival,null);g.b=id;seat(g,p);g.opener=g.starter=g.turn=rand(2)?g.a:g.b;startHands(g);rival.rev++
 dropTicket(other);dropTicket(ticket);ticket=null
 }
 }else if(!ticket.peer){
 const next=queue.find(t=>!t.direct&&!t.peer&&t!==ticket)
 if(next){
 const pair=++w.seq
 for(const item of [ticket,next])Object.assign(item,{pair,peer:item===ticket?next.id:id,until:now+30000,expires:now+32000,ready:false})
 }
 }
 break}

 case 'resume':{
 check(!g&&p.legacy)
 g=p.legacy;delete p.legacy
 g.id=++w.seq;g.stats=[stats(p.deck),stats([])];g.day=p.day
 w.games.push(g);break}
 case 'roll':{
 const j=p.dailies[x];check(Number.isInteger(x)&&x>=0&&x<3&&p.roll&&j.n<j.need)
 const pool=possible(p).filter(k=>!p.dailies.some(o=>o.k===k))
 const same=pool.filter(k=>dailyGroups.some(group=>group.includes(j.k)&&group.includes(k)))
 const candidates=same.length?same:pool,fresh=candidates.filter(k=>!p.questPrevious?.includes(k))
 check(candidates.length);p.dailies[x]=make(draw(fresh.length?fresh:candidates));p.roll=false;break}
 case 'buy':{
 check(Number.isInteger(x)&&x>=0&&x<7);const price=[200,400,1200,2000,800,diamondPrice,pantheonPrice][x]
 check(Number.isInteger(x)&&price&&p.coins>=price,'Не хватает монет')
 p.coins-=price;extraData=pack(p,x,true);extraData.packDust=30;p.dust+=extraData.packDust;break}
 case 'loginPack':
 check(p.loginPacks>0&&p.packs>0,'Сегодняшний набор уже открыт')
 p.loginPacks--;p.packs--;extraData=pack(p,'login');break
 case 'newSpellPack':{
 check(newSpellGiftAvailable(p),'Подарочный набор уже получен или недоступен')
 const prize=sample(newSpellGiftIds.slice(),5),shine=prize.filter(()=>rand(100)===0)
 for(const i of prize)gift(p,i,shine.includes(i))
 p.newSpells55Claimed=true;extraData={prize,shine,diamondPrize:[]};break}
 case 'spellPack':{
 check(!p.spellsClaimed,'Подарок уже получен')
 const prize=sample(spellIds.slice(),5),shine=prize.filter(()=>rand(100)===0)
 for(const i of prize)gift(p,i,shine.includes(i))
 p.spellsClaimed=true;extraData={prize,shine};break}
 case 'mutantPack':
 check(!p.mutantGiftOpened,'Подарочный набор уже получен')
 p.mutantGiftOpened=true;extraData=pack(p,'mutants');break
 case 'landsPack':
 check(!p.landsGiftOpened,'Подарочный набор уже получен')
 p.landsGiftOpened=true;extraData=pack(p,'lands');break
 case 'pack':
 check(p.packs>p.loginPacks,'Наградных наборов нет')
 p.packs--;extraData=pack(p,0);break
 case 'finishCard':{
 check(count(p,x)>0&&allIds.includes(x)&&[0,1,2].includes(y),'Недоступное оформление')
 check(y===0||y===1&&gold(p,x)>0||y===2&&diamond(p,x)>0,'Оформление не собрано')
 ;(p.finishes??={})[x]=y;break}
 case 'create':{
 check(allIds.includes(x)&&cost(x)&&!count(p,x)&&p.dust>=cost(x),'Эту карту нельзя создать')
 p.dust-=cost(x);gift(p,x);break}
 case 'melt':{
 const ids=allIds.filter(i=>free(i)+extra(p,i)+diamondExtra(p,i)>0&&(!x||x===i))
 check(Number.isInteger(x)&&ids.length&&(!x||[0,1,2].includes(y)))
 const plan=ids.map(i=>({i,n:x?[Number(y===0),Number(y===1),Number(y===2)]:[free(i),extra(p,i),diamondExtra(p,i)]}))
 let earned=0
 for(const {i,n} of plan){
  check(n[0]<=free(i)&&n[1]<=extra(p,i)&&n[2]<=diamondExtra(p,i),'Копия защищена или выставлена на аукцион')
  earned+=value(i)*(n[0]+3*n[1]+5*n[2])
 }
 check(earned===b.quote,'Стоимость изменилась. Проверь повторы.')
 for(const {i,n} of plan)for(let variant=0;variant<3;variant++)for(let k=0;k<n[variant];k++)drop(p,i,variant)
 p.dust+=earned;break}
 case 'lessonDeck':{
  check(!g&&!ticket&&Number.isInteger(b.slot)&&b.slot>=0&&b.slot<5&&!p.slots[b.slot])
  validateDeck(b.deck,p.bag)
  p.slots[b.slot]={name:'Боевое крещение',cards:b.deck.slice()}
  break
 }
 case 'baptism':{
  check(!g&&!ticket)
  const result=baptismReplay(b.trace)
  check(result?.done&&result.mine===2&&result.foe===1,'Заверши все три раунда.')
  if(!book(p).baptism&&!p.awardCoins?.[151]){
   book(p).baptism=1
   p.packs++
  }
  p.lesson='done'
  break
 }
 case 'selectDeck':
 case 'deck':{
 const slot=b.slot===undefined&&act==='deck'?p.activeSlot:b.slot
 check(Number.isInteger(slot)&&slot>=0&&slot<5,'Нет такого слота')
 const old=p.slots[slot]
 const d=act==='selectDeck'?old?.cards:b.deck;
 validateDeck(d,p.bag)
 if(act==='deck'){
 const name=b.name===undefined?old?.name:b.name
 check(typeof name==='string'&&name.trim().length>0&&name.length<=32&&!/[\x00-\x1f]/.test(name),'Введи название до 32 символов')
 p.slots[slot]={name:name.trim(),cards:d.slice()}
 }
 if(act==='deck')deckMarks(p,d);p.activeSlot=slot;p.deck=d.slice();break}
 case 'listLot':{
 check(allIds.includes(x)&&free(x)>0,'Для продажи нужен свободный обычный повтор.')
 check(Number.isSafeInteger(y)&&y>=2&&y<=999999,'Цена от 2 до 999 999 монет.')
 w.offers.push({id:++w.seq,owner:id,give:x,price:y,expires:now+72*3600000})
 break}
 case 'removeLot':case 'purchaseLot':{
 const lot=w.offers.find(o=>o.id===x)
 check(lot,'Лот уже снят, продан или истёк. Обнови аукцион.')
 if(act==='removeLot')check(lot.owner===id)
 else{
 const {price,give,owner}=lot
 const seller=player(owner)
 check(seller&&owner!==id&&price===y,'Проверь лот и цену.')
 check(Number.isSafeInteger(p.coins)&&p.coins>=price,'Не хватает монет Ворона.')
 const net=price-Math.ceil(price/10)
 check(Number.isSafeInteger(seller.coins+net))
 drop(seller,give);gift(p,give)
 p.coins-=price;seller.coins+=net;seller.rev++
 for(const account of [p,seller]){
 account.sales=[{lot:x,card:give,bought:account===p,amount:account===p?-price:net,date:now},...(account.sales||[])].slice(0,20)
 }
 }
 w.offers=w.offers.filter(o=>o!==lot)
 break}
 case 'trade':case 'withdraw':case 'offer':check(false,'Обмен заменён аукционом. Перезагрузи страницу.')
 case 'lessonStart':{
 check(!g&&!ticket,'Сначала заверши текущую партию и отмени поиск.');g=lessonTable(w,p);break}
 case 'host':case 'train':{
 check(!g,"Сначала заверши текущую партию");check(act==='host'||['raven','easy','veteran','flock'].includes(x))
 g=table(w,p,act==='host'?null:x);break}
 case 'join':{
 check(!g);g=w.games.find(g=>g.id===x&&!g.b&&g.a!==id);check(g)
 if(!g.magic&&p.deck.some(isSpell))throw Error("Для магии открой новый стол")
 if(g.hands[0].length+g.stocks[0].length===16){const owner=player(g.a),cards=[...g.hands[0],...g.stocks[0]];upgradePlayer(owner);expandDeck(cards,owner.bag);g.stocks[0].unshift(...cards.slice(16))}
 g.b=id;seat(g,p);g.opener=g.starter=g.turn=rand(2)?g.a:g.b;startHands(g);player(g.a).rev++;break}
 case 'leave':check(g&&g.id===y)
 if(g.b)finish(w,g,now,id);else w.games=w.games.filter(t=>t!==g)
 g=null;break
 case 'lockHand':{
 check(g&&g.b&&g.id===y&&g.step===b.step&&g.prep)
 lockHand(g,g.a===id?0:1,x)
 if(!g.prep){
  if(g.level)robot(g)
  else player(g.a===id?g.b:g.a).rev++
 }
 break}
 case 'play':case 'swap':case 'pass':{
 check(!g?.prep,'Заверши замены. Если кнопки нет, обнови Гримуар.')
 check(g&&g.id===y&&g.step===b.step&&g.turn===id)
 move(g,act,x,b.target)
 if(g.level){
  // Capture projected, public positions only. Never persist playback in the game.
  const capture=b.playback===true&&act!=='swap'?()=>{
   const frames=extraData.frames??=[]
   if(frames.length<12)frames.push(structuredClone(project(g,p,w)))
  }:null
  robot(g,capture)
 }else player(g.a===id?g.b:g.a).rev++
 if(g.done){finish(w,g,now);if(!g.level)g=null}
 break}
 default:check(false)
 }
 w.offers=w.offers.filter(o=>{const a=player(o.owner);return a&&dup(a,o.give)>0&&normalExtra(a,o.give)>0})
 for(const t of [...queue])if(t.direct&&(queue.some(u=>u.id===t.direct)||w.games.some(g=>[g.a,g.b].includes(t.direct))))dropTicket(t)
 for(const q of w.players)if(q.honors)publishRank(w,q)
 payHonors(p)
 const {log,publicFace,legacy,chronicle,completedActs,honors,awardCoins,reviewTable,...data}=p,shown=log.filter(e=>{const t=Date.parse(e.updated);return Number.isFinite(t)&&t>=now-86400000}),rows=shown.filter(e=>b.log==='raven'?ravenAdvanced(e.level):b.log==='local'?e.level&&!ravenAdvanced(e.level):!e.level)
 const start=Math.max(0,Number(b.page)||0)*10
 return {...data,finishedBattle:!g&&act!=='leave'&&Number.isSafeInteger(b.review)&&reviewTable?.id===b.review?reviewTable:null,hall:dossier(w,p,now),spellGiftAvailable:!p.spellsClaimed,newSpellGiftAvailable:newSpellGiftAvailable(p),landsGiftAvailable:!p.landsGiftOpened,mutantGiftAvailable:!p.mutantGiftOpened,search:ticket&&!ticket.direct?{...ticket,waiting:queue.filter(t=>!t.peer&&!t.direct).length,now}:null,canResume:!!legacy,...extraData,gilt:[...new Set(p.foils)],diamondOwned:[...new Set(p.diamonds||[])],market:[],lots:w.offers.map(o=>{const name=player(o.owner)?.publicFace?.name;return {...o,seller:name&&!name.includes("@")?name:"Игрок №"+o.owner,remaining:o.expires-now}}),lobby:w.games.filter(t=>!t.b&&t.a!==id).map(({id,a})=>({id,a})),
 battle:g?project(g,p,w):null,recent:shown.filter(e=>!e.level).slice(0,4),
 matchlog:{total:rows.length,won:rows.filter(e=>e.result===id).length,draw:rows.filter(e=>!e.result).length,rows:rows.slice(start,start+10)},
 stock:Array.from({length:cards.length-1},(_,j)=>j+1).map(i=>(!cards[i]||i>=400)?{i,cost:0,value:0,normal:0,gold:0,diamond:0,income:0}:({i,cost:allIds.includes(i)?cost(i):0,value:value(i),normal:free(i),gold:extra(p,i),diamond:diamondExtra(p,i),income:value(i)*(free(i)+3*extra(p,i)+5*diamondExtra(p,i))}))}
}

const missions=['Горящий архив','Последний эксперимент','Последний долг маршала','Врата катакомб'].map(t=>[t])
 const list=[],add=(id,name,task,goal=1)=>list.push({id,name,task,goal,cat:Math.floor(list.length/10)})
 const tiers=(id,task,goals,names)=>goals.forEach((v,i)=>add(id,names[i],task,v))
 const acts=['Пепел помнит','Октавия жива','Долг уплачен','Полторы тысячи душ']
 acts.forEach((name,i)=>add('act'+i,name,'Победить в акте «'+missions[i][0]+'»'))
 add('chapter','Да сохранит нас Кегадор','Пройти все четыре акта',4)
 tiers('wins','Выиграть дуэли в приключении',[5,15,30],['Вторая экспедиция','Ветеран Цитадели','Хранитель летописи'])
 add('return','Заноза','После поражения победить в том же акте следующим боем')
 add('run','Без привала','Выиграть четыре боя PvE подряд',4)
 missions.forEach((m,i)=>add('clean'+i,['Сухой пергамент','Стерильно','Без права на ответ','Неприступная твердыня'][i],'Выиграть «'+m[0]+'» со счётом 2–0'))
 missions.forEach((m,i)=>add('turn'+i,['Из искры','Побочный эффект','Последний приказ','Второе дыхание'][i],'Уступить первый раунд и выиграть «'+m[0]+'»'))
 add('variety','Четыре пути','Победи в PvE четырьмя колодами. У любых двух — не больше 15 общих карт из 20.',4)
 add('tour','Сквозь огонь','Победить в актах I–IV по порядку без поражений',4)
 ;[
 ['edge','На волоске','Выиграть раунд с перевесом в одно очко'],
 ['ten','Веский довод','Выиграть раунд с перевесом от 10 очков'],
 ['tie','Равновесие','Закончить раунд вничью'],
 ['three','Сомкнуть строй','Выиграть раунд, заняв все три ряда'],
 ['single','Узкий проход','Выиграть раунд с картами только в одном ряду'],
 ['few','Малая дружина','Выиграть раунд тремя картами или меньше'],
 ['heavy','Тяжёлая поступь','Набрать за раунд 50 очков'],
 ['spare','Козырь в рукаве','Выиграть бой, сохранив хотя бы две карты в руке'],
 ['steady','Сдано верно','Выиграть бой без замен'],
 ['switch','Перетасовка','Использовать три замены в одном бою'],
 ['def','Щиты вверх','Выбрать оборону во Вратах'],
 ['chase','По пятам','Выбрать погоню во Вратах'],
 ['both','Смена караула','Выбрать и оборону, и погоню в одном бою'],
 ['wall','Каменная воля','Выбрать оборону трижды за бой'],
 ['hold','Бастион','Выиграть с прочностью ворот от 14'],
 ['risk','На честном слове','Победить с прочностью ворот от 1 до 4'],
 ['nohunt','Дальше ни шагу','Победить во Вратах без погони'],
 ['hunt','За маршалом','Победить во Вратах с погоней'],
 ['collapse','Грохот камня','Увидеть разрушение ворот'],
 ['repair','Каменщик','После разрушения ворот выиграть следующий бой во Вратах']
 ].forEach(a=>add(...a))
 const pairs=[[0],[60,61],[31,103],[63],[67],[12,14],[36,74],[50,80],[21,39],[77,144]]
 pairs.forEach((a,i)=>add('ally'+i,['Под знаменем','Памяти героев','Тыл Цитадели','После спасения','Чужая форма','Среди павших','Два клинка','Звёздная пара','Договор','Старые знакомые'][i],'Выиграть раунд с картами на столе · '+a.map(j=>cards[j][0]).join(' и ')))
 ;[
 ['save','Переписчик','Сохранить изменённый состав колоды'],
 ['plain','Земные дела','Сохранить колоду без богов и легендарных карт'],
 ['double','Две легенды','Сохранить колоду с двумя легендарными картами'],
 ['balance','Военный совет','Сохранить колоду с шестью или более картами каждого ряда'],
 ['vanguard','Передовой отряд','Сохранить колоду с восемью картами Авангарда или больше'],
 ['banner','Без знамени','Победить в PvE без личной карты в колоде'],
 ['low','Народное ополчение','Выиграть в PvE без легендарных карт и богов'],
 ['oct','Врач в строю','Сохранить колоду с Октавией'],
 ['ful','Смена стороны','Сохранить колоду с Фулько'],
 ['gold','Золотой союз','Выиграть в PvE с Октавией и Фулько в колоде']
 ].forEach(a=>add(...a))
 tiers('pvp','Победить в зачётных PvP-дуэлях',[1,10,50],['Первая кровь','Десять зарубок','Клинок арены'])
 tiers('rivals','Победить разных соперников в PvP',[2,4,6],['Новая встреча','На все стороны','Знакомые лица'])
 tiers('series','Победить подряд в PvP',[3,5,7,10],['Опасный противник','Гроза Цитадели','Непобеждённый','Бич Авангарда'])
 tiers('kills','Получить награду за прерванные серии',[1,10,30],['Охотник за головами','Палач Цитадели','Чёрная печать'])
 tiers('big','Прервать серию не короче указанной',[5,7,10,15],['Падение грозы','Все смертны','Убийца легенд','Конец эпохи'])
 add('targets','Книга имён','Получить награды за разных чемпионов',3)
 add('legend','Живая легенда','Выиграть подряд в PvP',15)
 add('duel','Схватка титанов','Сбить серию, самому находясь в розыске')
 tiers('birds','Победить Ворона',[1,5,20,50],['Чёрное перо','Гнездо','Стая','Хозяин башни'])
 tiers('flock','Победить Ворона подряд',[3,7],['Три пера','Семь печатей'])
 add('revenge','Карканье стихло','Взять реванш у Ворона сразу после поражения')
 add('sweep','Крылья сложены','Победить Ворона 2–0')
 add('rally','Перехватить инициативу','Победить Ворона после проигранного первого раунда')
 add('equal','Птичья ничья','Сыграть с Вороном вничью')
 tiers('jobs','Завершить ежедневные поручения',[1,5,15,30],['Первая весточка','Курьер','Доверенное лицо','Правая рука'])
 tiers('total','Открыть достижения из первых девяти разделов',[10,25,50,75,90],['Первые строки','Свиток','Фолиант','Большая хроника','Архивариус'])
 add('all','Мардита помнит','Открыть остальные достижения',99)
 const more=[
  ["lastPoint","Последний аргумент",20,"Выиграй матч с пустой рукой и перевесом ровно в 1 очко в последнем раунде."],
  ["tripleWin","По всему фронту",10,"Выиграй раунд, в котором у тебя в каждом ряду больше карт, чем у врага."],
  ["twiceOne","На тонкой грани",30,"Выиграй два раунда одного матча с перевесом от 1 до 3 очков в каждом."],
  ["cleanLead","Разгром",10,"Выиграй раунд с преимуществом минимум в 20 очков."],
  ["sixty","Полная мощь",20,"Набери минимум 60 силы в одном выигранном раунде."],
  ["tiny","Засада",10,"Выиграй раунд с одной или двумя картами против трёх или более."],
  ["empty","До последней карты",10,"Выиграй матч, не оставив карт в руке. Резерв не учитывается."],
  ["six","Запасной план",20,"Выиграй матч с четырьмя или более картами в руке."],
  ["twiceThree","Три знамени",20,"Выиграй два раунда одного матча, занимая все три ряда в каждом."],
  ["noChange","Верная рука",10,"Победи в матче 2–0 без замен. Автоматический добор разрешён."],
  ["pvp","Страж арены",20,"Доведи общее число зачётных побед над игроками до 25.",25],
  ["pvp","Сотник",50,"Доведи общее число зачётных побед над игроками до 100.",100],
  ["rematch10","Заклятый враг",20,"Победи одного и того же игрока 10 раз. Учитывается лучший результат против одного соперника.",10],
  ["weekRivals","Новые лица",20,"Победи трёх разных игроков за одну неделю. Неделя начинается в понедельник в 00:00 МСК.",3],
  ["daysPv","Завсегдатай",30,"Выиграй хотя бы одну PvP-дуэль в каждый из 7 разных дней по Москве. Дни могут идти с перерывами.",7],
  ["pSweep","Чистая работа",20,"Выиграй 5 дуэлей у игроков со счётом 2–0.",5],
  ["pRally","Несгибаемый",20,"Трижды победи игрока после проигранного первого раунда. Ничья в первом не подходит.",3],
  ["mortal","Смертный против богов",20,"Победи игрока с богом в колоде без бога в своей. Важен состав на старте."],
  ["pNoGod","Стальная воля",20,"Выиграй у игроков 10 матчей без богов в стартовом составе.",10],
  ["duelDays","Ветеран походов",50,"Победи игроков в 30 разных дней по Москве. Перерывы разрешены.",30],
  ["ashNoSwap","Неизменный план",10,"Победи в акте I без замен за весь бой."],
  ["doctorHuman","Своими силами",10,"Победи в акте II без богов в составе из 20 карт."],
  ["marshalSpare","Последний резерв",10,"Выиграй акт III с минимум тремя картами в руке на финише."],
  ["perfectGate","Непоколебимый",20,"Победи в акте IV с 20 очками прочности ворот на финише. Можно чинить ворота."],
  ["marshalTurn","Обратный приказ",20,"В акте III проиграй первый раунд и выиграй матч без единой замены."],
  ["plainActs","Без помощи свыше",30,"Выиграй каждый из четырёх актов без богов и легендарных карт. Порядок любой.",4],
  ["pureActs","Безупречный поход",30,"Выиграй каждый акт 2–0 без замен. Повторять акты можно.",4],
  ["wins","Закалённый огнём",20,"Набери 50 побед в кампании. Повторные прохождения учитываются.",50],
  ["wins","Летописец походов",30,"Набери 100 побед в кампании. Можно повторять один акт.",100],
  ["run","Долгий марш",30,"Победи в 8 боях кампании подряд. Ничья и поражение сбрасывают серию.",8],
  ["albumN","Собрание",10,"Собери 50 разных карт альбома.",50],
  ["albumN","Картотека",20,"Собери 80 разных карт альбома.",80],
  ["albumN","Большой архив",30,"Собери 120 разных карт альбома.",120],
  ["rareN","Редкий улов",10,"Собери 12 разных карт редкой категории.",12],
  ["epicN","Эпическая полка",20,"Собери 5 разных эпических карт.",5],
  ["legN","Совет легенд",20,"Собери 5 разных легендарных карт.",5],
  ["godN","Малый пантеон",20,"Собери 3 разных богов.",3],
  ["godN","Великий пантеон",50,"Собери 8 разных богов.",8],
  ["foilN","Золотой переплёт",10,"Собери золотые версии 5 разных карт.",5],
  ["foilN","Сокровищница",30,"Собери золотые версии 15 разных карт.",15],
  ["rBanner","Без герба",10,"Победи Ворона без личной карты в стартовой колоде."],
  ["rDays","Десять рассветов",30,"Победи Ворона в 10 разных дней по Москве. Дни могут идти с перерывами.",10],
  ["rPlain","Простая сталь",20,"Победи Ворона без богов и легендарных карт в колоде."],
  ["rDry","Без единой уступки",20,"Пять раз победи Ворона 2–0 без замен.",5],
  ["rPaths","Три школы",20,"Победи Ворона тремя составами. В любой паре максимум 15 общих карт из 20.",3],
  ["rTurn","Холодный расчёт",20,"Проиграй Ворону первый раунд и выиграй матч без замен."],
  ["rClose","Одним очком",20,"Выиграй у Ворона матч и его последний раунд ровно с перевесом в 1 очко."],
  ["rivalsMark","Разные знамена",30,"Победи 5 разных игроков без бога в своём стартовом составе.",5],
  ["jobs","Снабженец",20,"Заверши 60 ежедневных поручений. Недельные и бонус за три задания не считаются.",60],
  ["jobs","Интендант",30,"Заверши 100 ежедневных поручений. Недельные и бонус за три задания не считаются.",100],
  ["baptism","Боевое крещение",100,"Заверши обучение с Вороном.",1]
 ]
 more.forEach(([id,name,price,task,goal])=>add(id,name,task,goal))
 const honorPrices=[5,5,5,10,10,5,10,20,5,10,5,5,10,10,5,5,10,10,20,20,5,5,5,5,5,5,5,5,5,5,5,5,5,5,10,20,10,5,5,10,5,10,5,5,5,5,5,5,5,5,5,5,5,5,5,5,10,5,5,10,5,10,30,5,10,20,10,20,30,50,5,20,50,10,20,30,50,10,100,20,5,5,10,20,10,20,5,10,10,10,5,5,10,20,5,5,10,20,50,100,...more.map(a=>a[2])]
 const levels=[[3,'Опасный противник',30,0,0],[5,'Гроза Цитадели',50,15,0],[7,'Непобеждённый',100,30,0],[10,'Бич Авангарда',0,50,1],[15,'Живая легенда',0,100,1]]
 const reward=n=>levels.filter(a=>n>=a[0]).at(-1)
 const backs=['Печать Цитадели','Пламя Мардиты','Око Мардиты','Доктор Фулько','Чёрные перья','Кровавый след','Зимняя стража','Клятва маршала','Горящий архив','Печать Октавии','Полярная звезда','Багровая луна','Память павших','Роза ветров','Терновый венец']
 const frames=['Лунное серебро','Золото Цитадели','Воронёная сталь','Янтарь','Кровавый опал','Малахит','Северный лёд','Аметист','Розовое золото','Белое пламя']
 const titles=['Хранитель Гримуара','Бессмертный','Охотник за головами','Палач Цитадели','Убийца легенд','Живая легенда','Ветеран Цитадели','Архивариус','Непобеждённый','Бич Авангарда','Гроза Цитадели','Хозяин башни','Правая рука','Каменщик','Переписчик','Курьер','Опасный противник','Заноза','Хранитель летописи','Голос Мардиты','Новобранец Авангарда']
 const groups=[backs,frames,titles],labels=['Рубашки','Рамки','Титулы']
 const clues=[['10 достижений','50 достижений','100 достижений','Пройти главу','50 побед над Вороном','30 наград за серии',35,3,1,2,20,76,42,19,79],['25 достижений','75 достижений',10,25,70,43,14,86,60,80],['75 достижений','100 достижений',71,72,76,79,7,99,69,70,68,84,94,40,51,92,67,9,8,90,151]]
function duelRecord(x,e,id){
 if(!e.credited)return
 const win=e.result===id,opp=e.a===id?e.b:e.a
 if(e.level==='raven'){
  const first=e.rounds?.[0]
  if(win){
   x.birds=(x.birds||0)+1
   if((e.a===id?e.wb:e.wa)===0)x.sweep=1
   if(first&&(e.a===id?first.a<first.b:first.b<first.a))x.rally=1
   if(x.lastLost)x.revenge=1
  }
  if(!e.result)x.equal=1
  x.lastLost=!!e.result&&!win
  x.flight=win?(x.flight||0)+1:0;x.flock=Math.max(x.flight,x.flock||0)
 }else if(!e.bot&&!e.level){
  if(win){
   x.pvp=(x.pvp||0)+1
   x.people=[...new Set([...(x.people||[]),opp])].slice(0,6);x.rivals=x.people.length
   x.current=(x.current||0)+1;x.series=Math.max(x.current,x.series||0)
   x.victims=[...new Set([...(x.victims||[]),opp])].slice(0,2)
  }else if(e.result){x.current=0;x.victims=[]}
 }
}
function book(p){
 if(!p.honors){
  p.honors={}
  for(const e of [...(p.log||[])].reverse())duelRecord(p.honors,e,p.me)
  p.honors.pvp=Math.max(p.wins||0,p.honors.pvp||0)
 }
 return p.honors
}
const wanted=x=>x?.current>=3&&x.victims?.length>=2
function settle(w,g,result,now){
 const p=w.players.find(t=>t.me===result),q=w.players.find(t=>t.me===(g.a===result?g.b:g.a))
 if(!p||!q)return
 const x=book(p),y=book(q)
 if(!wanted(y))return
 const n=y.current
 x.big=Math.max(n,x.big||0)
 if(wanted(x))x.duel=1
 x.paid??={}
 if(now-(x.paid[q.me]??-Infinity)<86400000)return
 x.paid[q.me]=now;x.kills=(x.kills||0)+1;x.targets=Object.keys(x.paid).length
 const [,,coins,dust,packs]=reward(n)
 p.coins+=coins;p.dust+=dust;p.packs+=packs
 x.trophy={id:g.id,n,coins,dust,packs}
}
function deckMarks(p,d){
 const x=book(p)
 if([...d].sort().join()!==[...p.deck].sort().join())x.save=1
 if(!d.some(i=>legendary.includes(i)||divine(i)))x.plain=1
 if(d.filter(i=>legendary.includes(i)).length===2)x.double=1
 if([0,1,2].every(r=>lane(d,r).length>=6))x.balance=1
 if(lane(d,0).length>=8)x.vanguard=1
 if(d.includes(63))x.oct=1
 if(d.includes(67))x.ful=1
}
function awards(p){
 const a=p.completedActs||[],y=p.chronicle||{},v={...book(p),...y,chapter:a.length,wins:Math.max(a.length,y.battles||0)}
 for(const k of a)v['act'+k]=1
 v.legend=Math.max(v.legend||0,v.series||0)
 const owned=allIds.filter(i=>p.bag.includes(i))
 Object.assign(v,{albumN:owned.length,rareN:owned.filter(i=>rareIds.includes(i)).length,
  epicN:owned.filter(i=>epics.includes(i)).length,legN:owned.filter(i=>legendary.includes(i)).length,
  godN:owned.filter(divine).length,foilN:owned.filter(i=>p.foils.includes(i)).length})
 const progress=list.map((l,i)=>p.awardCoins?.[i+1]?l.goal:Math.min(l.goal,Number(v[l.id])||0))
 const total=n=>progress.slice(0,n).filter((t,i)=>t>=list[i].goal).length
 const initial=total(90)
 for(let i=94;i<99;i++)progress[i]=Math.min(list[i].goal,initial)
 progress[99]=total(99)
 const earned=n=>progress[n-1]>=list[n-1].goal
 const allowed=clues.map(row=>row.map(c=>typeof c==='number'?earned(c):c==='Пройти главу'?earned(5):c.includes('Вороном')?earned(84):c.includes('серии')?earned(73):total(100)>=parseInt(c)))
 return {progress,allowed,crown:earned(79)}
}
function publishRank(w,p){
 if(wanted(p.honors))w.rankings[p.me]=display(p)
 else delete w.rankings[p.me]
}
const leaders=w=>Object.values(w.rankings).sort((a,b)=>b.n-a.n||a.id-b.id)
const display=p=>({id:p.me,name:p.publicFace?.name&&!p.publicFace.name.includes('@')?p.publicFace.name:'Игрок №'+p.me,skin:p.regalia||[-1,-1,-1,false],n:p.honors?.current||0})
function dossier(w,p,now){
 const x=book(p)
 return {...awards(p),paid:p.awardCoins,self:display(p),trophy:x.trophy,leaders:leaders(w).map(q=>({...q,wait:Math.max(0,(x.paid?.[q.id]||0)+86400000-now)})),
 invites:w.queue.filter(t=>t.direct&&(t.id===p.me||t.direct===p.me)).map(t=>({from:t.id,to:t.direct,token:t.token,expires:t.expires}))}
}

// Keep a permanent receipt for each stable achievement number. The same
// versioned realm commit stores both the receipts and the updated wallet.
function payHonors(p){
 const paid=p.awardCoins??={}
 const {progress}=awards(p)
 let amount=0
 for(const [i,a] of list.entries()){
  if(progress[i]<a.goal||Object.hasOwn(paid,i+1))continue
  paid[i+1]=honorPrices[i]
  amount+=honorPrices[i]
 }
 if(amount){
  check(Number.isSafeInteger(p.coins+amount))
  p.coins+=amount
 }
 return amount
}
function ravenPaths(book, deck) {
 if (book.variety >= 3 || (!deck && book.pathsVersion===2)) return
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
  while (best.length<3 && chosen.length+candidates.length>best.length) {
   const i=candidates.pop()
   search(candidates.filter(j=>compatible[i].has(j)), [...chosen,i])
  }
 }
 search(decks.map((_,i)=>i),[])
 book.pathsVersion=2
 book.variety=best.length
 book.decks=best.length===3?best.map(i=>decks[i].join(',')):[...keys]
}
function challenges(p,g,side,won){
 if(!won||g.level&&g.level!=='raven')return
 const x=book(p),deck=g.stats[side].initial,foe=g.stats[1-side].initial
 const addOne=k=>x[k]=(x[k]||0)+1
 const unique=(k,v,cap)=>{
  const a=x[k+'Set']??=[]
  if(a.length<cap&&!a.includes(v))a.push(v)
  x[k]=Math.max(x[k]||0,a.length)
 }
 const rounds=g.rounds.map(r=>side?[r.b-r.a,r.right,r.left]:[r.a-r.b,r.left,r.right])
 const dry=(side?g.wa:g.wb)===0,noSwap=!!deck&&!g.stats[side].changed
 const close=rounds.at(-1)[0]===1,turn=rounds[0][0]<0
 if(!g.hands[side].length){x.empty=1;if(close)x.lastPoint=1}
 if(g.hands[side].length>=4)x.six=1
 if(rounds.filter(([diff])=>diff>0&&diff<=3).length>=2)x.twiceOne=1
 if(rounds.filter(([diff,a])=>diff>0&&a&&new Set(a.map(row)).size===3).length>=2)x.twiceThree=1
 if(dry&&noSwap)x.noChange=1
 if(g.level){
  unique('rDays',p.day,10)
  if(dry&&noSwap)addOne('rDry')
  if(turn&&noSwap)x.rTurn=1
  if(close)x.rClose=1
  if(deck?.length===20){
   if(!deck.includes(0))x.rBanner=1
   if(!deck.some(i=>kind(i)>=2))x.rPlain=1
   ravenPaths(x.rBook??={},deck);x.rPaths=x.rBook.variety
  }
  return
 }
 const opponent=side?g.a:g.b
 if((x.rematch10||0)<10){
  const vs=x.vs??={}
  vs[opponent]=(vs[opponent]||0)+1
  x.rematch10=Math.max(x.rematch10||0,vs[opponent])
 }
 if(x.rivalWeek!==p.week){x.rivalWeek=p.week;x.weekRivalsSet=[]}
 unique('weekRivals',opponent,3)
 unique('duelDays',p.day,30);x.daysPv=x.duelDays
 if(dry)addOne('pSweep')
 if(turn)addOne('pRally')
 if(deck&&!deck.some(divine)){
  addOne('pNoGod');unique('rivalsMark',opponent,5)
  if(foe?.some(divine))x.mortal=1
 }
}
function tacticRounds(p,g,side){
 if(g.level&&g.level!=='raven')return
 const x=book(p)
 for(const r of g.rounds){
  const [ours,theirs,a,b]=side?[r.b,r.a,r.right,r.left]:[r.a,r.b,r.left,r.right]
  if(ours<=theirs||!a||!b)continue
  if([0,1,2].every(k=>lane(a,k).length>lane(b,k).length))x.tripleWin=1
  if(ours-theirs>=20)x.cleanLead=1
  if(ours>=60)x.sixty=1
  if(a.length>=1&&a.length<=2&&b.length>=3)x.tiny=1
 }
}

// Export the same authoritative turn handler to the local regression suite.
export {move as applyDuelTurn, reserveBot,buildRaven,ravenTurn,lockHand,table,finish,refresh}

