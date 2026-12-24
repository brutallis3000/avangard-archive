import {sanitizeDraft,makeWeekend,openingAt,commandsFor,weekendAnnouncement} from './weekend.mjs';
import {confirmed,reserve,count,formatMsk} from './engine.mjs';
import {enqueue} from './service.mjs';
const values=o=>Object.values(o??{});
function safeSession(s){return {id:s.id,title:s.title,branch:s.branch,status:s.status,seats:s.seats,prefilled:s.prefilled.length,confirmed:count(s),reserve:reserve(s).length,roster:[...s.prefilled,...confirmed(s).map(e=>e.name)],waiting:reserve(s).map(e=>e.name),commandPhrase:s.commandPhrase,opensAt:s.opensAt};}
export function adminView(s){return {drafts:values(s.drafts).sort((a,b)=>b.updatedAt-a.updatedAt),batches:values(s.batches).sort((a,b)=>b.publishedAt-a.publishedAt).map(b=>({...b,sessions:b.sessionIds.map(id=>s.sessions[id]).filter(Boolean).map(safeSession)})),legacy:values(s.sessions).filter(s=>!s.batchId).map(safeSession)};}
export function adminAction(s,action,payload={},now=Date.now()){
 s.drafts??={};s.batches??={};
 if(action==='save'){
  const draft=sanitizeDraft(payload.draft),old=Object.hasOwn(s.drafts,draft.id)?s.drafts[draft.id]:null;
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
  const p=makeWeekend(d,now);if(Object.keys(s.batches).length>=100)throw Error('Достигнут лимит архива теста.');
  // Avoid exact phrase conflicts at the same opening time (group can still have other future weekends).
  const conflict=values(s.sessions).some(old=>['open','scheduled'].includes(old.status)&&old.opensAt===p.opens&&p.sessions.some(n=>n.branch===old.branch));
  if(conflict)throw Error('На это время уже опубликована миссия того же Маршала. Соберите их в одном анонсе либо перенесите прежний набор.');
  const batch={id,draft:p.draft,sessionIds:p.sessions.map(x=>x.id),opensAt:p.opens,publishedAt:now,publishStatus:'queued',status:'active'};s.batches[id]=batch;
  for(const session of p.sessions)s.sessions[session.id]=session;
  enqueue(s,p.announcement,{priority:true,batchPublishId:id});delete s.drafts[id];return {batch};
 }
 const b=Object.hasOwn(s.batches,id)?s.batches[id]:null;if(!b)throw Error('Анонс не найден.');
 const list=b.sessionIds.map(i=>s.sessions[i]).filter(Boolean);
 if(action==='reschedule'){
  if(b.status!=='active'||list.some(s=>s.status!=='scheduled'||s.opensAt<=now))throw Error('Время можно менять только до открытия общей записи.');
  const next=sanitizeDraft({...b.draft,openDate:payload.openDate,openTime:payload.openTime},{strict:true,now});const at=openingAt(next);
  if(values(s.sessions).some(old=>old.batchId!==id&&['open','scheduled'].includes(old.status)&&old.opensAt===at&&list.some(n=>n.branch===old.branch)))throw Error('На это время уже есть другой набор того же Маршала.');
  b.draft=next;b.opensAt=at;for(const session of list)session.opensAt=at;
  if(b.publishStatus==='queued'){const pending=s.outbox.find(e=>e.batchPublishId===id);if(pending)pending.text=weekendAnnouncement(next);else enqueue(s,`🗓 Перенос открытия записи: ${b.draft.title}\nНовое время: ${formatMsk(at)}.`,{priority:true});}else if(b.publishStatus==='sent')enqueue(s,`🗓 Перенос открытия записи: ${b.draft.title}\nНовое время: ${formatMsk(at)}.`,{priority:true});return {batch:b};
 }
 if(action==='cancelBatch'||action==='closeBatch'){
  if(b.status!=='active')throw Error('Анонс уже закрыт или отменён.');b.status=action==='cancelBatch'?'cancelled':'closed';for(const session of list)if(['open','scheduled'].includes(session.status)){session.status=b.status;session.closedAt=now;}
  enqueue(s,`${action==='cancelBatch'?'❌ Анонс отменён':'🔒 Запись закрыта'}: ${b.draft.title}.`,{priority:true});return {batch:b};
 }
 if(action==='retryPublish'){
  if(b.publishStatus!=='failed'||b.status!=='active')throw Error('Повтор доступен только для неотправленного активного анонса.');
  // Validate original published content, not future-time requirement (a delayed retry may be after opening).
  const p=makeWeekend(b.draft,b.publishedAt);b.publishStatus='queued';enqueue(s,p.announcement,{priority:true,batchPublishId:id});return {batch:b};
 }
 throw Error('Неизвестное действие.');
}
