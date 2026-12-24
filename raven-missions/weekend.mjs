import {BRANCHES,JOIN_PHRASES,thursdayDate,moscowDate,formatMsk,makeSession,norm} from './engine.mjs';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE=/^\d{4}-\d{2}-\d{2}$/;
const TIME=/^\d{2}:\d{2}$/;
const text=(v,max)=>String(v??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g,'').trim().slice(0,max);
const oneLine=(v,max)=>text(v,max).replace(/\s+/g,' ');
export function isoToRu(s){if(!DATE.test(s))throw Error('Укажите дату в формате ГГГГ-ММ-ДД.');return s.split('-').reverse().join('.');}
export function openingAt(d){if(!TIME.test(d.openTime))throw Error('Укажите время открытия.');return thursdayDate(isoToRu(d.openDate),d.openTime);}
export function publicationAt(d,now=Date.now()){
 if(d.publishMode!=='scheduled')return now;
 const at=moscowDate(isoToRu(d.publishDate),d.publishTime);
 if(at<=now)throw Error('Дата и время публикации должны быть в будущем.');
 if(at>=openingAt(d))throw Error('Публикация должна быть раньше открытия записи.');
 return at;
}
export function sanitizeDraft(input,{strict=false,now=Date.now()}={}){
 if(!input||!UUID.test(String(input.id)))throw Error('Некорректный ID анонса.');
 if(!Array.isArray(input.missions)||input.missions.length<1||input.missions.length>BRANCHES.length)throw Error('В анонсе от одной до четырёх миссий: по одной на Маршала.');
 const d={id:String(input.id).toLowerCase(),title:oneLine(input.title,120)||'Миссии Авангарда',publishMode:input.publishMode==='scheduled'?'scheduled':'now',publishDate:oneLine(input.publishDate,10),publishTime:oneLine(input.publishTime,5),openDate:oneLine(input.openDate,10),openTime:oneLine(input.openTime,5)||'18:00',missions:input.missions.map((m,i)=>{
  const photoId=oneLine(m.photoId,36);if(photoId&&!UUID.test(photoId))throw Error('Некорректное фото. Загрузите изображение заново.');
  const art=photoId?'':oneLine(m.art,300);if(art){let u;try{u=new URL(art);}catch{throw Error(`Миссия ${i+1}: ссылка на арт должна начинаться с https://.`);}if(u.protocol!=='https:'||u.username||u.password)throw Error(`Миссия ${i+1}: требуется HTTPS-ссылка на арт.`);}
  const seats=Number(m.seats);if(!Number.isInteger(seats)||seats<1||seats>100)throw Error(`Миссия ${i+1}: количество мест 1–100.`);
  if(!BRANCHES.includes(m.branch))throw Error(`Миссия ${i+1}: выберите Маршала.`);
  return {branch:m.branch,title:oneLine(m.title,140),gm:oneLine(m.gm,80),date:oneLine(m.date,10),time:oneLine(m.time,5),seats,level:oneLine(m.level,60),cost:oneLine(m.cost,60),briefing:text(m.briefing,400),art,...(photoId?{photoId,photoName:oneLine(m.photoName,120)||'Фото'}:{})};
 })};
 if(new Set(d.missions.map(m=>m.branch)).size!==d.missions.length)throw Error('У каждого Маршала может быть только одна миссия в анонсе.');
 if(strict){const opens=openingAt(d);if(opens<=now)throw Error('Открытие записи должно быть в будущем.');for(const [i,m] of d.missions.entries()){
  if(!m.title||!m.gm||!m.date||!m.time)throw Error(`Миссия ${i+1}: укажите название, мастера, дату и время.`);
  if(moscowDate(isoToRu(m.date),m.time)<=opens)throw Error(`Миссия ${i+1}: дата игры должна быть после открытия записи.`);
 }}return d;
}
export function commandsFor(missions){if(new Set(missions.map(m=>m.branch)).size!==missions.length)throw Error('У каждого Маршала только одна миссия.');return missions.map(m=>JOIN_PHRASES[m.branch]);}
export function weekendAnnouncement(d){const commands=commandsFor(d.missions);const lines=[`⚔️ ${d.title.toUpperCase()}`,`Запись откроется: ${formatMsk(openingAt(d))}`, '━━━━━━━━━━━━━━━━'];for(const [i,m] of d.missions.entries()){
 lines.push(`МАРШАЛ · ${m.branch.toUpperCase()}`,`«${m.title}»`,`📅 ${isoToRu(m.date)} · ${m.time} МСК`,`🎲 Мастер: ${m.gm} · Мест: ${m.seats}`);
 if(m.level||m.cost)lines.push([m.level?'Уровень: '+m.level:'',m.cost?'Взнос: '+m.cost:''].filter(Boolean).join(' · '));
 if(m.briefing)lines.push(m.briefing);if(m.art)lines.push('Арт: '+m.art);lines.push('Фраза: ЗАПИШИТЕ НА '+commands[i],'');
 }lines.push('До открытия заявки не принимаются. После заполнения мест — резерв в порядке сообщений.');const result=lines.join('\n');if(result.length>3900)throw Error('Анонс слишком длинный для одного сообщения Telegram. Сократите описания или ссылки.');return result;}
export function makeWeekend(d,now=Date.now()){
 const clean=sanitizeDraft(d,{strict:true,now}),opens=openingAt(clean),commands=commandsFor(clean.missions);
 const publishAt=publicationAt(clean,now);const announcement=weekendAnnouncement(clean);const sessions=clean.missions.map((m,i)=>({...makeSession({...m,id:'msn_web_'+clean.id.replaceAll('-','')+'_'+(i+1),date:isoToRu(m.date),prefilled:[]},opens,now),batchId:clean.id,commandPhrase:commands[i]}));
 return {draft:clean,sessions,announcement,opens,publishAt};
}
export function openingAnnouncement(sessions){return ['⚔️ ЗАПИСЬ НА МИССИИ АВАНГАРДА ОТКРЫТА!',...sessions.map(s=>`• ${s.title} · ${s.seats-s.prefilled.length} мест\nЗАПИШИТЕ НА ${s.commandPhrase??JOIN_PHRASES[s.branch]}`),'После заполнения мест действует резерв.'].join('\n\n');}

export function photoPlan(d,announcement){
 const photos=d.missions.filter(m=>m.photoId).map(m=>({id:m.photoId,caption:m.branch.toUpperCase()+' — «'+m.title+'»'}));
 return {photos,inline:photos.length===1&&announcement.length<=1024};
}
