/* Read-only test-site overlay: never mutates db.json, drafts, or the user's localStorage. */
(()=>{
  const path='/raven-api/v1/rosters';
  let snapshot=new Map(),lastOk=0,queued=false;
  const make=(tag,cls,value)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=value;return n;};
  function sync(){
    const stale=Date.now()-lastOk>45_000;
    for(const card of document.querySelectorAll('article[data-raven-mission-id]')){
      const id=card.dataset.ravenMissionId;let m=snapshot.get(id);if(!m)continue;
      const box=card.querySelector('.mission-roster-box');if(!box)continue;
      const label=m.status==='cancelled'?'❌ Набор отменён':m.status==='scheduled'?'⏳ Запись по расписанию':m.status==='closed'?'🔒 Запись закрыта':m.confirmed>=m.seats?'🟡 Мест нет · резерв открыт':'🟢 Идёт набор';
      const fingerprint=JSON.stringify([m,stale]);if(box.dataset.ravenFingerprint===fingerprint)continue;
      box.dataset.ravenFingerprint=fingerprint;
      let live=box.querySelector('[data-raven-live]');if(!live){live=make('div','','');live.dataset.ravenLive='1';box.append(live);}
      live.replaceChildren(make('div','',`🐦‍⬛ Ворон · ${label}${stale?' · данные не обновляются':''}`));
      if(m.status==='scheduled')live.append(make('div','',`Открытие: ${new Date(m.opensAt).toLocaleString('ru-RU',{timeZone:'Europe/Moscow'})} МСК`));
      live.append(make('div','',`Подтверждено: ${m.confirmed}/${m.seats} · резерв: ${m.reserve}`));
      if(Array.isArray(m.roster))for(const name of m.roster)live.append(make('span','roster-pill guest',`👤 ${name}`));
      if(Array.isArray(m.waiting)&&m.waiting.length){live.append(make('div','','Резерв:'));m.waiting.forEach((name,i)=>live.append(make('div','',`${i+1}. ${name}`)));}
      live.style.cssText='margin-top:8px;padding-top:8px;border-top:1px solid currentColor;line-height:1.55;overflow-wrap:anywhere;';
      const head=box.querySelector('.mission-roster-head span:last-child');if(head)head.textContent=`${m.confirmed} / ${m.seats}`;
      const meta=card.querySelector('.mission-meta-grid .m-meta-cell:nth-child(4) strong');if(meta)meta.textContent=`${m.confirmed}/${m.seats}`;
      const status=card.querySelector('.mission-status-pill');if(status)status.textContent=label;
      // Old manually entered roster is a snapshot; do not duplicate it when the live names are shown.
      const manual=box.children[1];if(manual&&manual!==live)manual.hidden=Array.isArray(m.roster);
    }
  }
  function trigger(){if(queued)return;queued=true;queueMicrotask(()=>{queued=false;sync();});}
  async function refresh(){
    // Avoid background traffic for other sections of the archive.
    const board=document.getElementById('tab-missions');if(!board||!board.getClientRects().length||document.hidden)return;
    try{const r=await fetch(path,{cache:'no-store',signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('offline');const payload=await r.json();if(!Array.isArray(payload.missions))throw Error('invalid');snapshot=new Map(payload.missions.filter(m=>m&&typeof m.id==='string'&&Number.isInteger(m.seats)&&Number.isInteger(m.confirmed)&&Number.isInteger(m.reserve)).map(m=>[encodeURIComponent(m.id),m]));lastOk=Date.now();trigger();}
    catch{if(lastOk)trigger();}
  }
  const start=()=>{new MutationObserver(trigger).observe(document.body,{childList:true,subtree:true});refresh();setInterval(refresh,10_000);document.addEventListener('visibilitychange',refresh);};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
