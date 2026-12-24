import { availableMissions, makeSession, nextThursday, thursdayDate, dateMsk, formatMsk, parse, target, displayName, signup, withdraw, count, rosterText, reserve, openDue, finalRosterMessages, filledRosterText } from './engine.mjs';

export const newState = ({publicNames=false, now=Date.now()}={})=>({version:1,createdAt:now,offset:null,lastUpdateAt:0,sessions:{},outbox:[],nextOutboxId:1,publicNames});
export const enqueue = (state,text,opts={})=>state.outbox.push({id:state.nextOutboxId++,text:String(text).slice(0,3900),...opts});
// The caller commits status and final outbox messages atomically.
export function closeMission(state,session,now,{notify=true}={}){
 if(!session||!['open','scheduled'].includes(session.status))return false;
 session.status='closed';session.closedAt=now;
 if(notify)for(const text of finalRosterMessages(session))enqueue(state,text);
 const b=session.batchId?state.batches?.[session.batchId]:null;
 if(b?.status==='active'&&b.sessionIds.every(id=>['closed','cancelled'].includes(state.sessions[id]?.status)))b.status='closed';
 return true;
}
const adminTypes=new Set(['missions','schedule','time','close','cancel','remove']);
const help='🐦‍⬛ Ворон Авангарда\nЗапись: ЗАПИШИТЕ НА ЦИТАДЕЛЬ / ЗАПИШИТЕ НА РАЗВЕДКУ / ЗАПИШИТЕ НА ОХОТУ / ЗАПИШИТЕ НА ДИПЛОМАТИЮ (или название/ID миссии)\nОтказ: ВЫПИШИТЕ НА ЦИТАДЕЛЬ\n/roster — составы и резерв.\nМастер: /missions, /schedule ID [ДД.ММ.ГГГГ] [ЧЧ:ММ] — четверг 18:00 МСК по умолчанию, /time ID ЧЧ:ММ — перенос, /close ID, /cancel ID, /remove ID (ответом на сообщение игрока).';
export function groupScope(msg,config){
  return !!msg && ['group','supergroup'].includes(msg.chat?.type) && String(msg.chat.id)===String(config.chatId) && (config.topicId==null||Number(msg.message_thread_id)===Number(config.topicId));
}
export function processUpdate(state,update,config,{now=Date.now(),db=null,sourceError=false}={}){
  if(!Number.isSafeInteger(update.update_id))return;
  if(state.offset!==null&&update.update_id<state.offset)return;
  state.offset=update.update_id+1;state.lastUpdateAt=now;
  openDue(state,now,text=>enqueue(state,text,{priority:true}));
  const msg=update.message;
  if(!groupScope(msg,config)||!msg.from||msg.from.is_bot||msg.sender_chat||!Number.isSafeInteger(msg.from.id)||!Number.isSafeInteger(msg.message_id)||!Number.isSafeInteger(msg.date)||msg.date*1000<Math.floor(state.createdAt/1000)*1000)return;
  const cmd=parse(msg.text,config.botName);if(!cmd)return;
  const reply=(text)=>enqueue(state,text,{replyTo:msg.message_id});
  const isMaster=config.gmIds.includes(String(msg.from.id));
  const visibleSessions=Object.fromEntries(Object.entries(state.sessions).filter(([id,s])=>!s.batchId||state.batches?.[s.batchId]?.publishStatus==='sent'));
  if(adminTypes.has(cmd.type)&&!isMaster){reply('Эта команда доступна только мастерам.');return;}
  if(cmd.type==='help'){reply(help);return;}
  if(cmd.type==='missions'){
    if(sourceError||!db){reply('Не удалось прочитать опубликованные миссии Маршала. Попробуйте позже.');return;}
    let list;try{list=availableMissions(db);}catch{reply('Источник миссий недоступен.');return;}
    reply(list.length?['📜 Активные миссии Маршала:',...list.map(m=>`${m.id} · ${m.branch} · ${m.title}\n${m.date} ${m.time} · мест ${m.seats||'?'} (занято у Маршала: ${m.prefilled.length})`),'Планирование: /schedule ID [ДД.ММ.ГГГГ] [ЧЧ:ММ]'].join('\n\n'):'У Маршала нет активных миссий со статусом «Идёт набор». Сначала опубликуйте анонс.');return;
  }
  if(cmd.type==='schedule'){
    const [id,first,second,...rest]=cmd.arg.split(/\s+/);
    if(!id||rest.length||(first?.includes(':')&&second)){reply('Формат: /schedule ID [ДД.ММ.ГГГГ] [ЧЧ:ММ]');return;}
    const date=first?.includes(':')?null:first;const time=(first?.includes(':')?first:second)||'18:00';
    if(sourceError||!db){reply('Не удалось прочитать опубликованные миссии Маршала. Набор не создан.');return;}
    try{
      const existing=Object.hasOwn(state.sessions,id)?state.sessions[id]:null;
      if(existing&&existing.status!=='scheduled')throw Error('Эта миссия уже открывалась. Создайте новый анонс для нового набора.');
      const m=availableMissions(db).find(m=>m.id===id);
      if(!m)throw Error('Миссия не найдена среди опубликованных активных анонсов Маршала.');
      const s=makeSession(m,date?thursdayDate(date,time):nextThursday(now,time),now);state.sessions[id]=s;
      reply(`🗓 ${existing?'Перенесено':'Запланировано'}: ${s.title}\nОткрытие: ${formatMsk(s.opensAt)}\nЛимит Маршала: ${s.seats}, уже занимают: ${s.prefilled.length}.\nБот сам объявит старт.`);
    }catch(error){reply(error.message);}return;
  }
  if(cmd.type==='time'){
    const [id,first,second,...rest]=cmd.arg.split(/\s+/);
    const s=Object.hasOwn(state.sessions,id)?state.sessions[id]:null;
    if(s?.batchId){reply('Общим анонсом управляйте через Ставку Маршалов.');return;}
    if(!s||s.status!=='scheduled'){reply('Перенос доступен только для запланированного набора.');return;}
    if(!first||rest.length||(first.includes(':')&&second)){reply('Формат: /time ID [ДД.ММ.ГГГГ] ЧЧ:ММ');return;}
    try{const date=first.includes(':')?dateMsk(s.opensAt):first;const time=first.includes(':')?first:second;if(!time)throw Error('Укажите новое время ЧЧ:ММ.');const opensAt=thursdayDate(date,time);if(opensAt<=now)throw Error('Новое время должно быть в будущем.');s.opensAt=opensAt;reply(`🗓 ${s.title}: новое открытие ${formatMsk(opensAt)}.`);}catch(e){reply(e.message);}return;
  }
  if(cmd.type==='roster'&&!cmd.arg){const arr=Object.values(visibleSessions).filter(s=>!['cancelled','closed'].includes(s.status));if(!arr.length)reply('Сейчас нет запланированных или открытых наборов.');else for(const s of arr)reply(rosterText(s));return;}
  // By title, branch, or unambiguous exact ID. Closed missions can be queried by ID.
  let matches=target(visibleSessions,cmd.arg);
  if(cmd.type==='roster'&&Object.hasOwn(visibleSessions,cmd.arg))matches=[visibleSessions[cmd.arg]];
  if(matches.length!==1){reply(matches.length?'Несколько миссий этой ветки — укажите ID:\n'+matches.map(s=>`${s.id} · ${s.title}${s.commandPhrase?' · ЗАПИШИТЕ НА '+s.commandPhrase:''}`).join('\n'):'Миссия не найдена среди действующих наборов.');return;}
  const s=matches[0];
  if(cmd.type==='roster'){reply(rosterText(s));return;}
  if(cmd.type==='close'||cmd.type==='cancel'){
    if(cmd.type==='close'){closeMission(state,s,now);return;}
    if(s.batchId){reply('Общим анонсом управляйте через Ставку Маршалов.');return;}
    s.status='cancelled';s.closedAt=msg.date*1000;
    reply('❌ Набор отменён.\n'+rosterText(s));return;
  }
  const at=msg.date*1000;
  if(cmd.type==='join'){
    const result=signup(s,{id:String(msg.from.id),name:displayName(msg.from),username:msg.from.username},at,msg.message_id);
    const label=s.title;
    if(result.code==='early')reply(`⏳ Запись на «${label}» ещё не началась. Старт: ${formatMsk(s.opensAt)}.`);
    else if(result.code==='closed')reply('Запись закрыта.');
    else if(result.code==='duplicate')reply(result.entry.status==='confirmed'?`Вы уже записаны на «${label}».`:`Вы уже в резерве на «${label}», позиция №${result.position}.`);
    else if(result.code==='confirmed')reply(count(s)===s.seats?filledRosterText(s,result.entry):`✅ ${result.entry.name}, запись на «${label}» подтверждена! Занято ${count(s)}/${s.seats}.`);
    else if(result.code==='reserve')reply(`🟡 ${result.entry.name}, все места на «${label}» заняты. Вы в резерве №${result.position}.`);
    return;
  }
  if(cmd.type==='leave'||cmd.type==='remove'){
    const id=cmd.type==='remove'?msg.reply_to_message?.from?.id:msg.from.id;
    if(!id){reply('Ответьте на сообщение игрока командой /remove ID.');return;}
    const result=withdraw(s,String(id),at);
    if(result.code==='closed')reply('Снятие записи сейчас недоступно.');
    else if(result.code==='missing')reply('Активная запись игрока не найдена.');
    else reply(`❎ Запись на «${s.title}» снята. Занято ${count(s)}/${s.seats}.`+(result.promoted?`\n✅ ${result.promoted.name}, вы переведены из резерва в основной состав!`:''));
    return;
  }
}
