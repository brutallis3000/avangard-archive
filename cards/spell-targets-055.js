/* Shared guided target selection for the ten spells, in duel and chronicles. */
window.MarditaSpellTargets=(()=>{
 const rows=['Авангард','Дозор','Оплот'],limits={230:3,231:4,232:3,233:6,234:2,236:3,238:3}
 function open({dialog,id,targets,side,z,cardName,title,description,onCast}){
  if(!targets.length)return
  let selected=[],ray=[targets[0],targets[0],targets[0]],dest=new Map(),submitted=false;
  const make=(tag,text)=>{const a=document.createElement(tag);if(text!=null)a.textContent=text;return a}
  const label=v=>cardName(v)+' · '+rows[z.pos(side,v)]+' · '+z.power(side,v)+' силы'
  dialog.replaceChildren();const wrapper=make('section');wrapper.style.cssText='max-width:560px;min-width:min(320px,80vw);padding:12px;display:grid;gap:12px;color:inherit';
  const heading=make('h2',title),info=make('p',description),hint=make('p');hint.setAttribute('aria-live','polite');
  const list=make('div');list.style.cssText='display:grid;gap:8px;max-height:45dvh;overflow:auto'
  const controls=make('div');controls.style.cssText='display:flex;gap:10px;justify-content:space-between;align-items:center'
  const confirm=make('button','Применить'),cancel=make('button','Отмена');confirm.className='gold';confirm.type=cancel.type='button';
  for(const b of [confirm,cancel])b.style.cssText='min-height:44px;padding:8px 14px;cursor:pointer'
  const single=[235,237].includes(id),sameRow=[230,232].includes(id),limit=single?1:limits[id]||3
  const get=()=>id===239?ray.slice():single?selected[0]:id===234?selected.map(v=>[v,dest.get(v)]):selected.slice()
  function refresh(){
   const n=id===239?ray.length:selected.length;
   confirm.disabled=submitted||!n||(id===234&&selected.some(v=>!dest.has(v)))
   hint.textContent=id===239?'Распредели три луча. Можно повторять цель.':id===234?'Выбери до двух союзников и их новые ряды. Порядок: +3, затем +2.':single?'Выбери одну карту.':('Выбрано '+n+' из '+limit+(sameRow?' · один ряд':'')+'. Порядок выбора сохраняется.')
   for(const node of list.querySelectorAll('input')){
    const v=+node.value,checked=selected.includes(v);node.checked=checked
    node.disabled=!checked&&!single&&(selected.length>=limit||sameRow&&selected.length&&z.pos(side,v)!==z.pos(side,selected[0]))
   }
   for(const node of list.querySelectorAll('select[data-dest]'))node.disabled=!selected.includes(+node.dataset.dest)
  }
  if(id===239){
   for(let j=0;j<3;j++){
    const l=make('label','Луч '+(j+1)+' '),select=make('select');select.style.cssText='width:100%;min-height:40px'
    for(const v of targets){const o=make('option',label(v));o.value=v;select.append(o)}
    select.addEventListener('change',()=>{ray[j]=Number(select.value);refresh()});l.append(select);list.append(l)
   }
  }else for(const v of targets){
   const l=make('label');l.style.cssText='display:flex;align-items:center;gap:10px;min-height:44px;padding:6px;border:1px solid #ad8d5659;border-radius:8px;cursor:pointer';
   const input=make('input');input.type=single?'radio':'checkbox';input.name='spellTarget';input.value=v;input.style.cssText='width:20px;height:20px;flex-shrink:0';
   input.addEventListener('change',()=>{
    if(input.checked){if(single)selected=[v];else if(!selected.includes(v))selected.push(v)}else selected=selected.filter(x=>x!==v)
    refresh()
   });l.append(input,make('span',label(v)));list.append(l);
   if(id===234){
    const select=make('select');select.dataset.dest=v;select.setAttribute('aria-label','Новый ряд для '+cardName(v));select.style.cssText='margin-left:28px;min-height:40px'
    for(let r=0;r<3;r++)if(r!==z.pos(side,v)){const o=make('option',rows[r]);o.value=r;select.append(o)}
    dest.set(v,Number(select.value));select.addEventListener('change',()=>{dest.set(v,Number(select.value));refresh()});list.append(select)
   }
  }
  cancel.addEventListener('click',()=>dialog.close());
  confirm.addEventListener('click',()=>{if(confirm.disabled||submitted)return;submitted=true;const target=get();dialog.close();onCast(target)});
  controls.append(cancel,confirm);wrapper.append(heading,info,hint,list,controls);dialog.append(wrapper);refresh();if(!dialog.open)dialog.showModal();dialog.scrollTop=0
 }
 return {open}
})();
