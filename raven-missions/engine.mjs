// Domain logic; no network, no production secrets, UTC internally.
export const BRANCHES = ['Цитадель', 'Охота', 'Разведка', 'Дипломатия'];
export const JOIN_PHRASES={Цитадель:'ЦИТАДЕЛЬ',Охота:'ОХОТУ',Разведка:'РАЗВЕДКУ',Дипломатия:'ДИПЛОМАТИЮ'};
const aliases = {цитадель:'Цитадель',цитадели:'Цитадель',охота:'Охота',охоту:'Охота',охоты:'Охота',разведка:'Разведка',разведку:'Разведка',разведки:'Разведка',дипломатия:'Дипломатия',дипломатию:'Дипломатия',дипломатии:'Дипломатия'};
export const norm = s => String(s ?? '').normalize('NFKC').toLowerCase().replace(/ё/g,'е').replace(/[«»"“”]/g,'').trim().replace(/\s+/g,' ').replace(/[.!?]+$/,'');
export const clean = (s,max=150) => String(s??'').replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,' ').trim().slice(0,max);
export function moscowDate(date,time='18:00') {
  const d=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(date), t=/^(\d{2}):(\d{2})$/.exec(time);
  if(!d||!t) throw new Error('Дата: ДД.ММ.ГГГГ, время: ЧЧ:ММ (МСК).');
  const [day,month,year]=d.slice(1).map(Number), [hour,min]=t.slice(1).map(Number);
  const local=new Date(Date.UTC(year,month-1,day,hour,min));
  if(year<2026||year>2100||hour>23||min>59||local.getUTCDate()!==day||local.getUTCMonth()!==month-1) throw new Error('Некорректная дата или время.');
  return local.getTime()-3*3600000;
}
export function nextThursday(now,time='18:00') {
  const shift=3*3600000, local=new Date(now+shift);
  const date=new Date(Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate()));
  date.setUTCDate(date.getUTCDate()+(4-date.getUTCDay()+7)%7);
  const fmt=d=>`${String(d.getUTCDate()).padStart(2,'0')}.${String(d.getUTCMonth()+1).padStart(2,'0')}.${d.getUTCFullYear()}`;
  let result=moscowDate(fmt(date),time);if(result<=now){date.setUTCDate(date.getUTCDate()+7);result=moscowDate(fmt(date),time);}return result;
}
export function thursdayDate(date,time='18:00'){const ms=moscowDate(date,time);if(new Date(ms+3*3600000).getUTCDay()!==4)throw Error('Запись открывается по четвергам. Выберите четверг.');return ms;}
export const dateMsk = ms=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',day:'2-digit',month:'2-digit',year:'numeric'}).format(ms);
export const formatMsk = ms => new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',dateStyle:'short',timeStyle:'short'}).format(ms)+' МСК';
export function availableMissions(db) {
  if(!Array.isArray(db?.missions)) throw new Error('Источник Маршала не содержит массива missions.');
  return db.missions.filter(m=>m.status==='open'&&BRANCHES.includes(m.branch)&&typeof m.id==='string'&&/^msn_[\w-]{1,96}$/.test(m.id)).map(m=>{
    const seats=/^\d+$/.test(String(m.seats).trim())?Number(m.seats):0;
    const roster=Array.isArray(m.roster)?m.roster:[];
    return {id:m.id,branch:m.branch,title:clean(m.title,200),date:clean(m.date),time:clean(m.time),gm:clean(m.gm),level:clean(m.level),cost:clean(m.cost),briefing:clean(m.briefing,800),seats,prefilled:roster.map(id=>clean(db.heroes?.find(h=>h.id===id)?.name??id,100)).filter(Boolean)};
  });
}
export function makeSession(m,opensAt,now) {
  if(!m||!m.title||!Number.isInteger(m.seats)||m.seats<1||m.seats>100||m.prefilled.length>=m.seats)throw new Error('У миссии должен быть целый лимит 1–100 и хотя бы одно свободное место.');
  if(!Number.isFinite(opensAt)||opensAt<=now||new Date(opensAt+3*3600000).getUTCDay()!==4)throw new Error('Открытие должно быть в будущий четверг.');
  return {...m,opensAt,status:'scheduled',entries:[],announced:false,closedAt:null};
}
export const confirmed = s=>s.entries.filter(e=>e.status==='confirmed');
export const reserve = s=>s.entries.filter(e=>e.status==='reserve');
export const count = s=>s.prefilled.length+confirmed(s).length;
export function openDue(state,now,enqueue) {
  const groups=new Map();
  for(const s of Object.values(state.sessions)) if(s.status==='scheduled'&&s.opensAt<=now){
    if(s.batchId&&state.batches?.[s.batchId]?.publishStatus!=='sent')continue;
    s.status='open';s.announced=true;
    if(s.batchId){const batch=groups.get(s.batchId)??[];batch.push(s);groups.set(s.batchId,batch);}
    else enqueue(s.testOnly?'🐦‍⬛ ТЕСТ ВОРОНА · НЕ ИГРОВАЯ МИССИЯ\nЗапись открыта: одно тестовое место.\nНапишите: ЗАПИШИТЕ НА ПРОВЕРКУ ВОРОНА\nВторой участник попадёт в резерв.\nОтказ: ВЫПИШИТЕ НА ПРОВЕРКУ ВОРОНА.\nРеальные миссии не затрагиваются.':announcement(s,state.publicNames));
  }
  for(const list of groups.values())enqueue(['⚔️ ЗАПИСЬ НА МИССИИ АВАНГАРДА ОТКРЫТА!',...list.map(s=>`• ${s.title} · ${s.seats-s.prefilled.length} мест\nЗАПИШИТЕ НА ${s.commandPhrase??JOIN_PHRASES[s.branch]}`),'После заполнения мест действует резерв.'].join('\n\n'));
}
export function parse(text,botName='') {
  const raw=String(text??'').trim();
  if(!raw||raw.length>500)return null;
  const slash=/^\/(missions|schedule|time|roster|close|cancel|help|remove)(?:@([A-Za-z0-9_]+))?(?:\s+([^]*))?$/i.exec(raw);
  if(slash){if(slash[2]&&slash[2].toLowerCase()!==botName.toLowerCase())return null;return {type:slash[1].toLowerCase(),arg:(slash[3]??'').trim()};}
  const m=/^(запишите|запиши|записаться|выпишите|выпиши|отпишите|отпиши|отмена записи)(?:\s+меня)?\s+на\s+(.+)$/iu.exec(raw);
  if(!m)return null;
  return {type:/^запи/iu.test(m[1])?'join':'leave',arg:m[2].trim()};
}
export function target(sessions,arg) {
  const a=norm(arg);const b=aliases[a];
  const list=Object.values(sessions).filter(s=>s.status!=='cancelled'&&s.status!=='closed');
  const explicit=list.filter(s=>norm(s.id)===a||norm(s.title)===a||(!b&&s.commandPhrase&&norm(s.commandPhrase)===a));
  if(explicit.length)return explicit;
  const branches=list.filter(s=>b&&s.branch===b&&!s.testOnly);
  const opened=branches.filter(s=>s.status==='open');
  return opened.length?opened:branches;
}
export function displayName(from){
  return clean([from.first_name,from.last_name].filter(Boolean).join(' '),100)||clean(from.username,100)||'Игрок';
}
export function signup(s,user,at,messageId) {
  if(at<Math.max(s.opensAt,s.publicationAt??0)||s.status==='scheduled')return {code:'early'};
  if(s.status!=='open')return {code:'closed'};
  const old=s.entries.find(e=>e.id===user.id&&e.status!=='left');
  if(old)return {code:'duplicate',entry:old,position:old.status==='reserve'?reserve(s).indexOf(old)+1:null};
  const username=/^[a-zA-Z0-9_]{1,32}$/.test(user.username??'')?user.username:null;
  const e={id:user.id,name:user.name,...(username?{username}:{}),at,messageId,status:count(s)<s.seats?'confirmed':'reserve'};
  s.entries.push(e);return {code:e.status,entry:e,position:e.status==='reserve'?reserve(s).length:null};
}
export function withdraw(s,id,at) {
  if(at<s.opensAt||s.status!=='open')return {code:'closed'};
  const e=s.entries.find(e=>e.id===id&&e.status!=='left');if(!e)return {code:'missing'};
  const was=e.status;e.status='left';e.leftAt=at;
  const promoted=was==='confirmed'?reserve(s)[0]:null;if(promoted)promoted.status='confirmed';
  return {code:'left',promoted};
}
export function announcement(s,publicNames=false){return [`⚔️ ПРИКАЗ МАРШАЛА · ${s.branch.toUpperCase()}`,s.title,`📅 ${s.date} · ${s.time}`,s.gm?`Мастер: ${s.gm}`:'',s.level?`Уровень: ${s.level}`:'',s.cost?`Взнос: ${s.cost}`:'',`👥 Свободно: ${s.seats-count(s)} из ${s.seats}`,`Запись открыта! Напишите: ЗАПИШИТЕ НА ${JOIN_PHRASES[s.branch]??s.branch.toUpperCase()}`,`Если одновременно несколько миссий: ЗАПИШИТЕ НА ${s.id}`,`Отказ: ВЫПИШИТЕ НА ${s.id}`,`Не успели — попадёте в резерв.`,publicNames?'Имена участников будут отображаться в составе на сайте.':''].filter(Boolean).join('\n');}
export function rosterText(s){return [`⚔️ ${s.title} · ${s.branch}`,`Состав: ${count(s)}/${s.seats}`,s.status==='scheduled'?`Начало: ${formatMsk(s.opensAt)}`:s.status==='open'?'Запись открыта':'Запись закрыта',...s.prefilled.map((n,i)=>`${i+1}. ${n} (у Маршала)`),...confirmed(s).map((e,i)=>`${s.prefilled.length+i+1}. ${e.name}`),`Резерв: ${reserve(s).length}`, ...reserve(s).map((e,i)=>`${i+1}. ${e.name}`)].join('\n');}
export function publicRoster(state){return Object.values(state.sessions).map(s=>({id:s.id,title:s.title,status:s.status,opensAt:s.opensAt,seats:s.seats,confirmed:count(s),reserve:reserve(s).length,...(state.publicNames?{roster:[...s.prefilled,...confirmed(s).map(e=>e.name)],waiting:reserve(s).map(e=>e.name)}:{})}));}

const rosterLabel=e=>/^[a-zA-Z0-9_]{1,32}$/.test(e.username??'')?'@'+e.username:clean(e.name,100)||'Игрок';
export function filledRosterText(s,last){
 const main=[...s.prefilled.map(n=>clean(n,100)),...confirmed(s).map(rosterLabel)];
 const header=['🐦‍⬛ ВОРОН АВАНГАРДА','⚔️ ОТРЯД УКОМПЛЕКТОВАН',s.branch.toUpperCase()+' — «'+clean(s.title,200)+'»',rosterLabel(last)+', последнее место подтверждено.','', 'Основной состав · '+main.length+'/'+s.seats+':'].join('\n');
 const footer='\n\nЗапись в резерв открыта. Заявки принимаются в порядке поступления.';
 let out=header, shown=0;
 for(const n of main){if(out.length+n.length+footer.length+100>3800)break;out+='\n• '+n;shown++;}
 if(shown<main.length)out+='\n… и ещё '+(main.length-shown)+' участников.';
 return out+footer;
}

// Final roster snapshot. Plain text, with complete FIFO reserve even if Telegram needs several messages.
export function finalRosterMessages(s){
 const header='🐦‍⬛ ВОРОН АВАНГАРДА\n⚔️ НАБОР ЗАВЕРШЁН\n\n'+s.branch.toUpperCase()+' — «'+clean(s.title,200)+'»';
 const continuation='🐦‍⬛ ВОРОН АВАНГАРДА\n'+s.branch.toUpperCase()+' — «'+clean(s.title,200)+'» · продолжение списка';
 const main=[...s.prefilled.map(n=>clean(n,100)),...confirmed(s).map(rosterLabel)];
 const waiting=reserve(s).map(rosterLabel);
 const lines=['','Основной состав · '+main.length+'/'+s.seats+':',...(main.length?main.map(n=>'• '+n):['— Нет участников']), '', 'Резерв · '+waiting.length+':',...(waiting.length?waiting.map(n=>'• '+n):['— Нет резервистов']), '',main.length?'Состав отряда утверждён. Да хранит вас Авангард.':'Отряд не сформирован. Набор закрыт.'];
 const messages=[];let current=header;
 for(const line of lines){if(current.length+line.length+1>3800){messages.push(current);current=continuation;}current+='\n'+line;}
 messages.push(current);return messages;
}
