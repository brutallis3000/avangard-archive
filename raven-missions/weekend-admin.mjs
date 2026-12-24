import {sanitizeDraft,makeWeekend,openingAt,publicationAt,commandsFor,weekendAnnouncement,photoPlan} from './weekend.mjs';
import {confirmed,reserve,count,formatMsk} from './engine.mjs';
import {enqueue,closeMission} from './service.mjs';
const values=o=>Object.values(o??{});
function assertPhotos(s,d){for(const m of d.missions)if(m.photoId&&!Object.hasOwn(s.ravenPhotos??{},m.photoId))throw Error('Фото не найдено. Загрузите его заново.');}
function safeSession(s){return {id:s.id,title:s.title,branch:s.branch,status:s.status,seats:s.seats,prefilled:s.prefilled.length,confirmed:count(s),reserve:reserve(s).length,roster:[...s.prefilled,...confirmed(s).map(e=>e.name)],waiting:reserve(s).map(e=>e.name),commandPhrase:s.commandPhrase,opensAt:s.opensAt};}
export function adminView(s){return {drafts:values(s.drafts).sort((a,b)=>b.updatedAt-a.updatedAt),batches:values(s.batches).sort((a,b)=>(b.createdAt??b.publishedAt)-(a.createdAt??a.publishedAt)).map(b=>({...b,sessions:b.sessionIds.map(id=>s.sessions[id]).filter(Boolean).map(safeSession)})),legacy:values(s.sessions).filter(s=>!s.batchId).map(safeSession)};}
// The state update and outbox insert use the same CAS transaction.
export function queueDuePublications(s,now=Date.now()){
 let changed=false;
 for(const b of values(s.batches)){
  if(b.status!=='active'||b.publishStatus!=='scheduled'||b.publishAt>now)continue;
  enqueue(s,weekendAnnouncement(b.draft),{priority:true,batchPublishId:b.id});
  b.publishStatus='queued';changed=true;
 }
 return changed;
}
export function adminAction(s,action,payload={},now=Date.now()){
 s.drafts??={};s.batches??={};
 if(action==='save'){
  const draft=sanitizeDraft(payload.draft);assertPhotos(s,draft);const old=Object.hasOwn(s.drafts,draft.id)?s.drafts[draft.id]:null;
  if(Object.hasOwn(s.batches,draft.id))throw Error('Анонс уже опубликован.');
  if((old?.version??0)!==Number(payload.version??0))throw Error('Черновик изменён другим мастером. Обновите список.');
  if(!old&&Object.keys(s.drafts).length>=40)throw Error('Удалите ненужные черновики.');
  const record={...draft,version:(old?.version??0)+1,updatedAt:now};s.drafts[draft.id]=record;return {draft:record};
 }
 const id=String(payload.id??'');
 if(action==='deleteDraft'){const d=Object.hasOwn(s.drafts,id)?s.drafts[id]:null;if(!d)throw Error('Черновик не найден.');if(d.version!==Number(payload.version))throw Error('Черновик изменился. Обновите список.');delete s.drafts[id];return {};}
 if(action==='publish'){
  if(Object.hasOwn(s.batches,id))return {batch:s.batches[id],alreadyPublished:true};
  const d=Object.hasOwn(s.drafts,id)?s.drafts[id]:null;if(!d)throw Error('Сначала сохраните черновик.');if(d.version!==Number(payload.version))throw Error('Черновик изменился. Обновите список.');
  const p=makeWeekend(d,now);assertPhotos(s,p.draft);if(Object.keys(s.batches).length>=100)throw Error('Достигнут лимит архива теста.');
  // Avoid exact phrase conflicts at the same opening time (group can still have other future weekends).
  const conflict=values(s.sessions).some(old=>['open','scheduled'].includes(old.status)&&old.opensAt===p.opens&&p.sessions.some(n=>n.branch===old.branch));
  if(conflict)throw Error('На это время уже опубликована миссия того же Маршала. Соберите их в одном анонсе либо перенесите прежний набор.');
  const batch={id,draft:p.draft,sessionIds:p.sessions.map(x=>x.id),opensAt:p.opens,createdAt:now,publishAt:p.publishAt,publishedAt:null,publishStatus:p.publishAt>now?'scheduled':'queued',photoStatus:photoPlan(p.draft,p.announcement).photos.length?'pending':'none',status:'active'};s.batches[id]=batch;
  for(const session of p.sessions)s.sessions[session.id]=session;
  if(batch.publishStatus==='queued')enqueue(s,p.announcement,{priority:true,batchPublishId:id});delete s.drafts[id];return {batch};
 }
 const b=Object.hasOwn(s.batches,id)?s.batches[id]:null;if(!b)throw Error('Анонс не найден.');
 const list=b.sessionIds.map(i=>s.sessions[i]).filter(Boolean);
 if(action==='reschedule'){
  if(b.status!=='active'||list.some(s=>s.status!=='scheduled'||s.opensAt<=now))throw Error('Время можно менять только до открытия общей записи.');
  const pending=b.publishStatus==='scheduled';
  const next=sanitizeDraft({...b.draft,openDate:payload.openDate,openTime:payload.openTime,...(pending&&payload.publishDate&&payload.publishTime?{publishDate:payload.publishDate,publishTime:payload.publishTime}: {})},{strict:true,now});const at=openingAt(next);
  if(pending)b.publishAt=publicationAt(next,now);
  if(b.publishStatus==='queued'&&(s.deliveryUntil??0)>now)throw Error('Анонс сейчас отправляется. Повторите после отправки.');
  if(values(s.sessions).some(old=>old.batchId!==id&&['open','scheduled'].includes(old.status)&&old.opensAt===at&&list.some(n=>n.branch===old.branch)))throw Error('На это время уже есть другой набор того же Маршала.');
  b.draft=next;b.opensAt=at;for(const session of list)session.opensAt=at;
  if(b.publishStatus==='queued'){const pending=s.outbox.find(e=>e.batchPublishId===id);if(pending)pending.text=weekendAnnouncement(next);else enqueue(s,`🗓 Перенос открытия записи: ${b.draft.title}\nНовое время: ${formatMsk(at)}.`,{priority:true});}else if(b.publishStatus==='sent')enqueue(s,`🗓 Перенос открытия записи: ${b.draft.title}\nНовое время: ${formatMsk(at)}.`,{priority:true});return {batch:b};
 }
 if(action==='closeMission'){
  if(b.publishStatus!=='sent')throw Error('Закрыть запись можно только после публикации анонса.');
  const session=list.find(s=>s.id===payload.sessionId);
  if(!session)throw Error('Миссия не найдена в этом анонсе.');
  if(session.status==='closed')return {batch:b,alreadyClosed:true};
  if(b.status!=='active'||session.status!=='open')throw Error('Запись на эту миссию не открыта.');
  closeMission(s,session,now);return {batch:b};
 }
 if(action==='cancelBatch'||action==='closeBatch'){
  if(b.status!=='active')throw Error('Анонс уже закрыт или отменён.');
  if(b.publishStatus==='queued'&&(s.deliveryUntil??0)>now)throw Error('Анонс сейчас отправляется. Повторите после отправки.');
  const visible=b.publishStatus==='sent';
  if(!visible){s.outbox=s.outbox.filter(e=>e.batchPublishId!==id);b.publishStatus='cancelled';}
  if(action==='closeBatch'){
   for(const session of list)closeMission(s,session,now,{notify:visible});
   b.status='closed';
  }else{
   b.status='cancelled';for(const session of list)if(['open','scheduled'].includes(session.status)){session.status='cancelled';session.closedAt=now;}
   if(visible)enqueue(s,`❌ Анонс отменён: ${b.draft.title}.`,{priority:true});
  }
  return {batch:b};
 }
 if(action==='retryPhotos'){
  if(b.publishStatus!=='sent'||b.photoStatus!=='failed')throw Error('Нет неотправленных фотографий.');
  b.photoStatus='queued';enqueue(s,'Фото к анонсу',{priority:true,batchPhotoId:id});return {batch:b};
 }
 if(action==='retryPublish'){
  if(b.publishStatus!=='failed'||b.status!=='active')throw Error('Повтор доступен только для неотправленного активного анонса.');
  // Validate original published content, not future-time requirement (a delayed retry may be after opening).
  const announcement=weekendAnnouncement(b.draft);b.publishStatus='queued';enqueue(s,announcement,{priority:true,batchPublishId:id});return {batch:b};
 }
 throw Error('Неизвестное действие.');
}
