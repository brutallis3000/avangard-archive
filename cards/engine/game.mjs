import {storyLinks,storyPreview,isStory,playable,troop,order,epics,cards,divines,divine,legendary,rareIds,ordinaryIds,allIds,spec,profiles,row,sum,strength,deploy,capError,pick,lane} from './rules.mjs'
const check=(v,msg='Действие недоступно. Обнови игру.')=>{if(!v)throw new Error(msg)}
const rand=n=>Math.floor(crypto.getRandomValues(new Uint32Array(1))[0]/4294967296*n)
const draw=a=>a.splice(rand(a.length),1)[0]
const sample=(a,n)=>Array.from({length:n},()=>draw(a))
const cnt=(a,x)=>a.filter(v=>v===x).length
const kind=i=>divine(i)?3:legendary.includes(i)?2:rareIds.includes(i)||epics.includes(i)?1:0
const cost=i=>epics.includes(i)?250:[40,100,500,null][kind(i)]
const value=i=>epics.includes(i)?50:[5,20,100,300][kind(i)]
const count=(p,i)=>cnt(p.bag,i)
const gold=(p,i)=>cnt(p.foils,i)
const dup=(p,i)=>count(p,i)-1
const extra=(p,i)=>Math.max(0,gold(p,i)-1)
const income=(p,i)=>value(i)*(dup(p,i)+2*extra(p,i))
const drop=(p,i,foil=false)=>{
 check(allIds.includes(i)&&dup(p,i)>0,'Последнюю копию нельзя отдать')
 if(foil){check(extra(p,i)>0);p.foils.splice(p.foils.indexOf(i),1)}
 else check(count(p,i)>gold(p,i),'Нужен обычный дубликат')
 p.bag.splice(p.bag.indexOf(i),1)
}
const gift=(p,i,g=false)=>{p.bag.push(i);if(g)p.foils.push(i)}
export function pack(p,t){
 const ids=[],take=pool=>ids.push(draw(pool.filter(i=>!ids.includes(i))))

 if(t==='chronicle')take(allIds.filter(i=>cards[i][1]==='Хроника'))
 if(t==='lands')take(allIds.filter(i=>i>=141&&i<=157))
 if(rand(100)<3)take(divines)
 if(t===2)take(legendary)
 // Preserve the old pool size with three normal slots for former common knights.
 while(ids.length<5){
 const v=draw([...allIds.filter(i=>!divine(i)&&!epics.includes(i)&&!ids.includes(i)),0,0,0].slice(0,allIds.length))
 if(v)ids.push(v);else take(ordinaryIds)
 }
 const floor=t==='login'?0:t===1?2:1
 while(ids.filter(i=>kind(i)>0).length<floor){ids.splice(ids.findLastIndex((i,k)=>kind(i)===0&&(t!=='chronicle'||k!==0)),1);take([...rareIds,...legendary])}
 if(t===4||rand(100)<5){
 const slot=ids.findLastIndex((i,k)=>kind(i)<2&&(!['lands','chronicle'].includes(t)||k!==0))
 ids[slot<0?4:slot]=draw([...epics])
 }
 const shine=ids.filter(()=>rand(100)===0)
 if(t===3&&!shine.length)shine.push(ids[rand(5)])
 for(const i of ids)gift(p,i,shine.includes(i))
 return {prize:ids,shine}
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
 streak:['Выполни все три поручения',3,30],
 wins:['Одержи 5 побед в PvP',5,1,'packs'],
 games:['Заверши 15 дуэлей',15,150],
 combo:['Активируй 25 связок',25,100,'dust'],
 daily:['Выполни 15 поручений',15,2,'packs']
}
const make=k=>({k,label:jobs[k][0],need:jobs[k][1],reward:jobs[k][2],unit:jobs[k][3]||'coins',n:0})
const support=[...allIds.filter(isStory),1,9,10,55,56,75,79,82,87,90,99,100,103,104,105,106,107,108,113,114,115,116,118,120]
const group=(i,t)=>cards[i][1]===t
const possible=p=>{
 const ids=[...new Set(p.bag)]
 return Object.keys(jobs).slice(0,9).filter(k=>({
 heroes:ids.some(i=>group(i,'Герои')),fallen:ids.filter(i=>group(i,'Павшие')).length>=4,
 lands:ids.some(i=>group(i,'Локации')),support:ids.some(i=>support.includes(i)),humble:ids.filter(i=>kind(i)===0).length>=16,
 links:ids.some(i=>links[i]?.some(j=>ids.includes(j)))
 }[k]??true))
}
const period=now=>{const d=new Date(now+10800000),date=d.toISOString().slice(0,10);d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7);return [date,d.toISOString().slice(0,10)]}
function refresh(p,now){
 const [day,week]=period(now)
 // Previous versions promised rarity protection on every saved pack.
 p.loginPacks??=0
 p.seals??=0
 if(p.week!==week){p.week=week;p.weekly=0;p.ravenPaid=false;p.tasks=['wins','games','combo','daily'].map(make)}
 if(p.day!==day){
 p.day=day;p.packs++;p.loginPacks++;p.roll=true;p.dailies=[...sample(possible(p),3).map(make),make('streak')]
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
 if(p.dailies.includes(j)&&k!=='streak'){seal(p);pay(p,'streak',1);pay(p,'daily',1)}
 }
}
const links={1:[9],2:[100],3:[44],4:[13],6:[7],7:[6],8:[38],9:[2],14:[94],15:[97],16:[30,4,36,80],17:[97],18:[12],20:[34,125],22:[14],23:[86],30:[2,16,66],31:[4,16,36,80],36:[32],37:[11,46],38:[8],40:[41],41:[40],44:[3],45:[3,4,7,9,13],47:[92],48:[97],49:[93],50:[56,2],52:[51],54:[79],65:[103],73:[70],76:[3],77:[75],83:[84],84:[83],88:[86],91:[24],92:[94],94:[92],100:[2],109:epics,135:[134],139:order.filter(v=>v!==139),110:[109],121:[24,44],122:[43],123:[19],125:[79],126:[68],128:[12,14],129:[31],130:[40,41],131:[85],141:[55,56],142:[25],143:[86,88,2],144:[83,84,85],145:[76],146:[79],147:[],148:[92,5],149:[4,5],150:[2,41],151:[81],152:[93],153:[90,53,91],154:[103],155:[85],156:[78],157:[77],158:[142],159:[5],160:[6,4]}
const rivals={5:[110],11:[70],12:[95],20:[79],21:order,37:[94],39:[104],42:[119],46:order,48:[26,27,95]}
function track(g){
 for(let side of [0,1]){
 const a=g.boards[side],b=g.boards[1-side],v=g.stats[side]
 if(a.filter(i=>group(i,'Павшие')).length>=4)v.fallen=1
 for(const i of a)for(const [pool,board,tag] of [[links,a,'a'],[rivals,b,'b']]){
 if(!pool[i]?.some(j=>board.includes(j)))continue
 const key=g.rounds.length+'-'+tag+i
 if(!v.used.includes(key)){v.used.push(key);v.combo++;v.links++}
 }
 }
}
function table(w,p,level){
 const g={tactical:true,starter:p.me,drawn:[[],[]],id:++w.seq,a:p.me,b:0,level,boards:[[],[]],pass:[false,false],rounds:[],wa:0,wb:0,turn:p.me,step:0,hands:[],stocks:[],swaps:[2,2],stats:[],day:p.day}
 seat(g,p)
 if(level){
 const pool=level==='easy'?[...ordinaryIds]:allIds.filter(i=>!divine(i))
 const hand=level==='raven'?[divines[rand(divines.length)]]:[]
 const fits=i=>(!isStory(i)||hand.filter(isStory).length<2)&&!hand.includes(i)&&!capError([...hand,i])
 if(level!=='easy')for(let r=0;r<3;r++)for(let k of [0,1,2+rand(4)]){const choices=pool.filter(i=>row(i)===r&&spec[i]%6===k&&fits(i));if(choices.length)hand.push(draw(choices))}
 while(hand.length<10)hand.push(draw(pool.filter(fits)))
 const deck=hand.slice()
 while(deck.length<16)deck.push(draw(pool.filter(i=>(!isStory(i)||deck.filter(isStory).length<3)&&!deck.includes(i)&&!capError([...deck,i]))))
 g.b=-1;g.hands.push(hand);g.stocks.push(deck.slice(10));g.stats.push(stats(deck))
 }
 w.games.push(g);return g
}
const stats=d=>({cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0,plain:d.every(i=>kind(i)<2)})
function seat(g,p){
 check(!capError(p.deck),capError(p.deck))
 const pool=p.deck.slice();const hand=sample(pool,10);g.hands.push(hand);g.stocks.push(sample(pool,pool.length));if(g.tactical)g.drawn[g.hands.length-1]=hand.slice();g.stats.push(stats(p.deck))
}
function move(g,k,i){
 const side=g.turn===g.a?0:1,opp=1-side,h=g.hands[side],v=g.stats[side]
 check(!g.done&&!g.pass[side]&&g.b)
 if(k==='pass')g.pass[side]=true
 else{
 check(h.includes(i))
 if(k==='swap'){
 const stock=g.stocks[side]
 check(g.swaps[side]>0&&stock.length)
 g.swaps[side]--;h[h.indexOf(i)]=stock.pop()
 if(g.tactical)stock.unshift(i)
 g.step++;return
 }
 check(k==='play')
 check(playable(i,g.boards[side]),'Сначала сыграй союзника без Хроники. Боги не могут получать усиление.')
 ;[g.boards[side],g.boards[opp]]=deploy(i,g.boards[side],g.boards[opp],g.rounds,side?'right':'left')
 h.splice(h.indexOf(i),1);v.cards++;if(group(i,'Герои'))v.heroes++;if(group(i,'Локации'))v.lands++;if(support.includes(i))v.support++
 track(g);if(!h.length)g.pass[side]=true
 }
 g.step++;g.swaps[side]=0
 if(g.pass.every(Boolean)){
 const [left,right]=g.boards,a=sum(left,right),b=sum(right,left)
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
 g.pass=[false,false];g.boards=[[],[]]
 g.swaps=g.stocks.map(stock=>Number(g.rounds.length===1&&stock.length>0))
 g.starter=g.turn=a===b?(g.starter===g.a?g.b:g.a):a>b?g.a:g.b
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
  const targets=them.filter(v=>troop(v)&&ordinaryIds.includes(v)&&profiles[v][1]<=4&&!us.includes(v))
  if(targets.length)return targets.reduce((acc,v)=>{
   const own=[...us,v],other=them.filter(z=>z!==v)
   return acc+sum(own,other)-sum(other,own)
  },0)/targets.length
 }
 return sum(us,them)-sum(them,us)
}
function robot(g){
 for(let k=0;!g.done&&g.turn===-1;k++){
 check(k<32)
 const [a,b]=g.boards,lead=sum(b,a)-sum(a,b),hand=g.hands[1].filter(i=>playable(i,b))
 if(!hand.length){move(g,'pass');continue}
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
 const pairs=hand.flatMap(i=>hand.filter(j=>j!==i&&playable(j,[...b,i])).map(j=>{const [f,opp]=deploy(i,b,a,g.rounds,'right',true),n=botMargin(j,f,opp,g.rounds);return [i,n>0?n+(divine(i)||divine(j)?100:0):1000-n]}))
 if(pairs.length)x=pairs.sort((l,r)=>l[1]-r[1]||Number(divine(l[0]))-Number(divine(r[0])))[0][0]
 }
 }
 }
 move(g,stop||x==null?'pass':'play',x)
 }
}
function finish(w,g,now,conceded=0){
 const {id,a,b,level,wa,wb,rounds}=g
 const result=conceded?(conceded===a?b:a):wa===wb?0:wa>wb?a:b
 for(const p of w.players.filter(p=>[a,b].includes(p.me))){
 refresh(p,now)
 const side=p.me===a?0:1,v=g.stats[side],won=result===p.me
 const valid=!conceded&&g.stats.every(q=>q.cards>=3)&&rounds.length>=2&&g.day===p.day
 const packs=p.packs
 if(valid){
 if(!level)pay(p,'pvp',1)
 for(const k of ['heroes','links','lands','margin','fallen','support','combo'])pay(p,k,v[k])
 pay(p,'games',1)
 if(won){
 if(v.plain)pay(p,'humble',1)
 if(level==='raven'){pay(p,'raven',1);if(!p.ravenPaid){p.ravenPaid=true;p.packs++}}
 if(!level){p.wins++;p.weekly++;pay(p,'wins',1);if(p.weekly===3)p.packs++}
 }
 }
 const entry={id,a,b,level,bot:!!level,wa,wb,rounds,result,conceded:!!conceded,credited:!!valid,prize:p.packs>packs,running:p.wins,updated:new Date(now).toISOString()}
 p.log.unshift(entry);p.log.length=Math.min(80,p.log.length);p.rev++
 if(level){g.wonPack=entry.prize;g.credited=entry.credited}
 }
 w.games=w.games.filter(x=>x!==g)
}
function project(g,p,w){
 const i=p.me===g.a?0:1,j=1-i
 const {id,a,b,boards,wa,wb,level,turn,rounds,step,pass,done,credited,wonPack}=g
 const rival=w.players.find(x=>x.me===(i?a:b))
 return {id,a,b,boards,wa,wb,level,turn,rounds,step,pass,done,credited,wonPack,bot:!!level,tactical:!!g.tactical,drawn:g.drawn?.[i]||[],reserve:g.stocks[i].length,hand:g.hands[i],swaps:g.swaps[i],
 sizes:g.hands.map(h=>h.length),foeSize:g.hands[j]?.length||0,rivalFace:boards[j].includes(0)||(boards[i].includes(60)&&g.hands[j]?.slice(0,2).includes(0))?rival?.publicFace:null,foil:(rival?.foils||[]).filter(v=>boards[j].includes(v)),peek:boards[i].includes(60)?g.hands[j]?.slice(0,2):[],progress:g.stats[i]}
}
export function run(w,id,act,b={},now=Date.now()){
 check(Number.isSafeInteger(id)&&id>0)
 const player=n=>w.players.find(v=>v.me===n)
 const p=player(id)
 check(p)
 p.activeSlot??=0
 p.slots??=[{name:'Первая колода',cards:p.deck.slice()},null,null,null,null]
 delete p.pairs
 const legacyOffers=w.offers.filter(o=>o.want)
 if(legacyOffers.length)w.oldOffers=[...(w.oldOffers||[]),...legacyOffers]
 w.offers=w.offers.filter(o=>!o.want&&o.expires>now)
 const mine=()=>w.offers.filter(o=>o.owner===id)
 const held=i=>mine().filter(o=>o.give===i).length
 const free=i=>Math.max(0,dup(p,i)-extra(p,i)-held(i))
 const last=p.day;refresh(p,now)
 if(!p.tasks)p.tasks=['wins','games','combo','daily'].map(make)
 if(!p.dailies){p.roll=true;p.dailies=[...sample(possible(p),3).map(make),make('streak')]}
 let g=w.games.find(g=>[g.a,g.b].includes(id)),extraData={}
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
if(ticket&&['train','join','host','resume','selectDeck','deck'].includes(act))check(false,'Сначала отмени поиск в разделе «Дуэль».')
if(act!=='read'&&act!=='pulse'){
 check(b.rev===p.rev&&last===p.day,'Состояние изменилось. Нажми «Обновить».')
 p.rev++
 }
 switch(act){
 case 'read':break
 case 'queue': case 'pulse': case 'ready': case 'cancelQueue':{
 if(act==='queue'){
 check(!ticket&&!g&&!capError(p.deck))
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
 g=table(w,rival,null);g.b=id;seat(g,p);g.starter=g.turn=rand(2)?g.a:g.b;rival.rev++
 dropTicket(other);dropTicket(ticket);ticket=null
 }
 }else if(!ticket.peer){
 const next=queue.find(t=>!t.peer&&t!==ticket)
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
 check(pool.length);p.dailies[x]=make(draw(pool));p.roll=false;break}
 case 'buy':{
 check(Number.isInteger(x)&&x>=0&&x<5);const price=[200,400,1200,2000,800][x]
 check(Number.isInteger(x)&&price&&p.coins>=price,'Не хватает монет')
 p.coins-=price;extraData=pack(p,x);break}
 case 'loginPack':
 check(p.loginPacks>0&&p.packs>0,'Сегодняшний набор уже открыт')
 p.loginPacks--;p.packs--;extraData=pack(p,'login');break
 case 'chroniclePack':
 check(!p.chronicleGiftOpened,'Подарочный набор уже получен')
 p.chronicleGiftOpened=true;extraData=pack(p,'chronicle');break
 case 'landsPack':
 check(!p.landsGiftOpened,'Подарочный набор уже получен')
 p.landsGiftOpened=true;extraData=pack(p,'lands');break
 case 'pack':
 check(p.packs>p.loginPacks,'Наградных наборов нет')
 p.packs--;extraData=pack(p,0);break
 case 'create':{
 check(allIds.includes(x)&&cost(x)&&!count(p,x)&&p.dust>=cost(x),'Эту карту нельзя создать')
 p.dust-=cost(x);gift(p,x);break}
 case 'melt':{
 const ids=allIds.filter(i=>free(i)+extra(p,i)>0&&(!x||x===i))
 check(Number.isInteger(x)&&ids.length)
 let earned=0
 for(const i of ids){
 const n=x?1:free(i)+extra(p,i)
 for(let k=0;k<n;k++){
 const foil=!!x?y===1:extra(p,i)>0
 check(foil||free(i)>0,"Копия выставлена на аукцион")
 drop(p,i,foil);earned+=value(i)*(foil?3:1)
 }
 }
 check(earned===b.quote,'Стоимость изменилась. Проверь повторы.')
 p.dust+=earned;break}
 case 'selectDeck':
 case 'deck':{
 const slot=b.slot===undefined&&act==='deck'?p.activeSlot:b.slot
 check(Number.isInteger(slot)&&slot>=0&&slot<5,'Нет такого слота')
 const old=p.slots[slot]
 const d=act==='selectDeck'?old?.cards:b.deck;
 check(Array.isArray(d)&&d.length===16&&new Set(d).size===16&&d.every(i=>count(p,i))&&!capError(d),'Проверь состав колоды')
 if(act==='deck'){
 const name=b.name===undefined?old?.name:b.name
 check(typeof name==='string'&&name.trim().length>0&&name.length<=32&&!/[\x00-\x1f]/.test(name),'Введи название до 32 символов')
 p.slots[slot]={name:name.trim(),cards:d.slice()}
 }
 p.activeSlot=slot;p.deck=d.slice();break}
 case 'listLot':{
 check(allIds.includes(x)&&free(x)>0,'Для продажи нужен свободный обычный повтор.')
 check(mine().length<5,'Можно выставить до пяти карт.')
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
 case 'host':case 'train':{
 check(!g,"Сначала заверши текущую партию");check(act==='host'||['raven','easy','veteran'].includes(x))
 g=table(w,p,act==='host'?null:x);break}
 case 'join':{
 check(!g);g=w.games.find(g=>g.id===x&&!g.b&&g.a!==id);check(g)
 g.b=id;seat(g,p);g.starter=g.turn=rand(2)?g.a:g.b;player(g.a).rev++;break}
 case 'leave':check(g&&g.id===y)
 if(g.b)finish(w,g,now,id);else w.games=w.games.filter(t=>t!==g)
 g=null;break
 case 'play':case 'swap':case 'pass':{
 check(g&&g.id===y&&g.step===b.step&&g.turn===id)
 move(g,act,x);if(g.level)robot(g);else player(g.a===id?g.b:g.a).rev++
 if(g.done){finish(w,g,now);if(!g.level)g=null}
 break}
 default:check(false)
 }
 w.offers=w.offers.filter(o=>{const a=player(o.owner);return a&&dup(a,o.give)>0&&count(a,o.give)>gold(a,o.give)})
 const {log,publicFace,legacy,...data}=p,rows=log.filter(e=>b.log==='raven'?e.level==='raven':b.log==='local'?e.level&&e.level!=='raven':!e.level)
 const start=Math.max(0,Number(b.page)||0)*10
 return {...data,chronicleGiftAvailable:!p.chronicleGiftOpened,landsGiftAvailable:!p.landsGiftOpened,search:ticket?{...ticket,waiting:queue.filter(t=>!t.peer).length,now}:null,canResume:!!legacy,...extraData,gilt:[...new Set(p.foils)],market:[],lots:w.offers.map(o=>{const name=player(o.owner)?.publicFace?.name;return {...o,seller:name&&!name.includes("@")?name:"Игрок №"+o.owner,remaining:o.expires-now}}),lobby:w.games.filter(t=>!t.b&&t.a!==id).map(({id,a})=>({id,a})),
 battle:g?project(g,p,w):null,recent:log.filter(e=>!e.level).slice(0,4),
 matchlog:{total:rows.length,won:rows.filter(e=>e.result===id).length,draw:rows.filter(e=>!e.result).length,rows:rows.slice(start,start+10)},
 stock:allIds.map(i=>({i,cost:cost(i),value:value(i),normal:free(i),gold:extra(p,i),income:value(i)*(free(i)+3*extra(p,i))}))}
}
