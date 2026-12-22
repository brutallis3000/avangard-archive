'use strict';
const categories={cards:'Карты',balance:'Баланс',ui:'Интерфейс',pvp:'PvP',pve:'PvE',bug:'Ошибка',other:'Другое'};
const statuses={new:'Новое',review:'На рассмотрении',planned:'Запланировано',working:'В работе',testing:'На тестировании',released:'Внедрено',deferred:'Отложено',rejected:'Отклонено'};
const rootUrl='https://yimuigyocyrkiemphgtc.supabase.co', rootKey='sb_publishable_ps2OqOITeM32Sy5-ikbJDA_dI5cuNbh';
const gameKey='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJsdWR3dW56dmFpc21nd3J5dXR4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MzM3MzYsImV4cCI6MjExMzQwOTczNn0.SCdk4Oh_eLYyegX9U_ON2lf-KG5jXVPbAJifYm_swm0';
const endpoint='https://bludwunzvaismgwryutx.supabase.co/functions/v1/grimoire-council';
const $=s=>document.querySelector(s), make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const date=v=>new Intl.DateTimeFormat('ru-RU',{dateStyle:'medium'}).format(new Date(v));
const fill=(select,values)=>Object.entries(values).forEach(([key,name])=>select.add(new Option(name,key)));
fill($('#category'),categories);fill($('#status'),statuses);fill($('#proposal').elements.category,categories);fill($('#moderate').elements.status,statuses);
let sb,session,developer=false,items=[],page=0,total=0,epoch=0,detailEpoch=0,opened=null,requestId=null,moderateId=null,jpeg='',imageJob=0,compressing=false;
let loaded=false, listFlight=null;
const notice=text=>$('#notice').textContent=text;
async function api(cmd,args={}){
  const {data,error}=await sb.auth.getSession();if(error||!data.session||data.session.user.is_anonymous)throw Error('Войди в игровой аккаунт.');
  const token=data.session.access_token;
  const res=await fetch(endpoint,{method:'POST',headers:{apikey:gameKey,authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({cmd,args})});
  const result=await res.json().catch(()=>({error:'Совет временно недоступен.'}));
  if(!res.ok||result.error)throw Error(result.error||'Запрос не выполнен.');
  return result;
}
function setSession(s){
  const next=s&&!s.user.is_anonymous?s:null;
  const changed=session?.user?.id!==next?.user?.id;
  session=next;
  if(changed||!session){
    epoch++;detailEpoch++;listFlight=null;loaded=false;items=[];developer=false;page=0;total=0;
    $('#list').replaceChildren();['total','working','released'].forEach(id=>$('#'+id).textContent='—');
    for(const d of document.querySelectorAll('dialog[open]'))d.close();notice('');
  }
  $('#gate').hidden=!!session;$('#board').hidden=!session;$('#account').hidden=!session;
  $('#new').disabled=!session||!loaded;
  if(session){
    $('#account').textContent='Выйти';
    if(changed||(!loaded&&!listFlight))refresh();
  }
}
async function initialize(){
  if(!window.supabase?.createClient){notice('Не удалось загрузить вход. Обнови страницу.');return}
  sb=window.supabase.createClient(rootUrl,rootKey);
  const {data,error}=await sb.auth.getSession();
  if(error)notice('Не удалось проверить вход. Попробуй войти снова.');
  setSession(data.session);
  sb.auth.onAuthStateChange((event,s)=>{if(event==='SIGNED_OUT'||event==='SIGNED_IN'||event==='INITIAL_SESSION')setTimeout(()=>setSession(s),0)});
}
$('#login').addEventListener('submit',async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('button');b.disabled=true;notice('');
  try{const {data,error}=await sb.auth.signInWithPassword({email:f.elements.email.value.trim(),password:f.elements.password.value});if(error)throw Error('Проверь почту и пароль.');f.reset();setSession(data.session)}
  catch(e){notice(e.message||'Не удалось войти.')}finally{b.disabled=false}
});
$('#account').onclick=async()=>{if(confirm('Выйти из игрового аккаунта на этом устройстве?')){const {error}=await sb.auth.signOut({scope:'local'});if(error)notice('Не удалось выйти.');else setSession(null)}};
function filters(){return {page,category:$('#category').value,status:$('#status').value,q:$('#search').value,sort:$('#sort').value,mine:$('#mine').checked}}
function refresh({force=false}={}){
  if(!session)return Promise.resolve();
  const args=filters(),owner=session.user.id,key=JSON.stringify(args);
  if(!force&&listFlight?.owner===owner&&listFlight.key===key)return listFlight.promise;
  const generation=++epoch;notice('');$('#refresh').disabled=true;
  const flight={owner,key,promise:null};listFlight=flight;
  flight.promise=(async()=>{
    try{
      const data=await api('list',args);
      if(generation!==epoch||session?.user?.id!==owner)return;
      developer=data.developer;items=data.items;total=data.total;loaded=true;$('#new').disabled=false;
      for(const id of ['total','working','released'])$('#'+id).textContent=data.stats[id==='total'?'all':id];
      render();
    }catch(e){if(generation===epoch){notice(e.message);$('#new').disabled=true;if(!items.length)$('#list').replaceChildren(make('p','empty','Не удалось загрузить предложения.'))}}
    finally{if(listFlight===flight){listFlight=null;$('#refresh').disabled=false}}
  })();
  return flight.promise;
}
function render(){
  const list=$('#list');list.replaceChildren();$('#count').textContent='Найдено: '+total;$('#page').textContent=(page+1)+' / '+Math.max(1,Math.ceil(total/20));$('#prev').disabled=page===0;$('#next').disabled=(page+1)*20>=total;
  if(!items.length){list.append(make('p','empty','Пока нет предложений по этим фильтрам.'));return}
  for(const item of items){
    const card=make('article','proposal'),vote=make('button','vote');vote.type='button';vote.setAttribute('aria-pressed',String(item.voted));vote.setAttribute('aria-label',(item.voted?'Убрать голос':'Проголосовать')+' за предложение '+item.id);
    vote.append(make('span','', '▲ '+item.votes),make('small','','Голос'));
    vote.onclick=async()=>{vote.disabled=true;try{await api('vote',{id:item.id,selected:!item.voted});await refresh({force:true})}catch(e){notice(e.message)}finally{vote.disabled=false}};
    const content=make('div'),meta=make('div','meta');meta.append(make('span','','#'+String(item.id).padStart(3,'0')),make('span','tag '+item.status,statuses[item.status]||item.status),make('span','',categories[item.category]),make('span','','Игрок #'+item.player_id+' · '+date(item.created_at)));
    const bottom=make('div','bottom');bottom.append(make('span','',item.comment_count?'Ответов: '+item.comment_count:'Пока без ответа'));if(item.has_image)bottom.append(make('span','','Скриншот'));
    const open=make('button','',developer?'Открыть и ответить':'Подробнее');open.type='button';open.onclick=()=>openDetail(item);bottom.append(open);
    content.append(meta,make('h3','',item.title),make('p','excerpt',item.body),bottom);card.append(vote,content);list.append(card);
  }
}
let timer;$('#search').oninput=()=>{clearTimeout(timer);timer=setTimeout(()=>{page=0;refresh()},600)};for(const id of ['category','status','sort','mine'])$('#'+id).onchange=()=>{page=0;refresh()};
$('#refresh').onclick=()=>refresh({force:true});$('#prev').onclick=()=>{if(page>0){page--;refresh()}};$('#next').onclick=()=>{if((page+1)*20<total){page++;refresh()}};
for(const btn of document.querySelectorAll('dialog .close'))btn.onclick=()=>btn.closest('dialog').close();
$('#new').onclick=()=>{if(!session)return;$('#proposal').reset();$('#imagePreview').hidden=true;$('#imagePreview').removeAttribute('src');$('#composeError').textContent='';jpeg='';compressing=false;imageJob++;requestId=crypto.randomUUID();$('#compose').showModal()};
$('#compose').addEventListener('close',()=>{imageJob++;compressing=false;$('#imagePreview').removeAttribute('src')});
async function compress(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12*1024*1024)throw Error('Выбери PNG, JPEG или WebP до 12 МБ.');
  const bmp=await createImageBitmap(file);
  try{
    const scale=Math.min(1,1400/Math.max(bmp.width,bmp.height));const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bmp.width*scale));canvas.height=Math.max(1,Math.round(bmp.height*scale));const ctx=canvas.getContext('2d');ctx.fillStyle='#141216';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(bmp,0,0,canvas.width,canvas.height);
    for(const quality of [.84,.72,.6,.45,.3]){const data=canvas.toDataURL('image/jpeg',quality);if(data.length<690000)return data.split(',')[1]}
    throw Error('Скриншот слишком большой. Попробуй уменьшить его.');
  }finally{bmp.close()}
}
$('#proposal').elements.image.onchange=async e=>{
  const generation=++imageJob;jpeg='';$('#imagePreview').hidden=true;$('#composeError').textContent='';const file=e.target.files[0];compressing=!!file;
  if(!file)return;
  try{const data=await compress(file);if(generation!==imageJob)return;jpeg=data;$('#imagePreview').src='data:image/jpeg;base64,'+jpeg;$('#imagePreview').hidden=false}
  catch(e){if(generation===imageJob){$('#composeError').textContent=e.message;$('#proposal').elements.image.value=''}}
  finally{if(generation===imageJob)compressing=false}
};
$('#proposal').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]');if(compressing){$('#composeError').textContent='Подожди, скриншот обрабатывается.';return}
  b.disabled=true;$('#composeError').textContent='';
  try{await api('create',{title:f.elements.title.value.trim(),body:f.elements.body.value.trim(),category:f.elements.category.value,jpeg,request_id:requestId});$('#compose').close();page=0;$('#category').value='';$('#status').value='';$('#search').value='';$('#sort').value='recent';$('#mine').checked=false;await refresh({force:true})}
  catch(e){$('#composeError').textContent=e.message}finally{b.disabled=false}
};
async function openDetail(item){
  const generation=++detailEpoch;opened=item;moderateId=crypto.randomUUID();$('#detailTitle').textContent='#'+String(item.id).padStart(3,'0')+' · '+item.title;$('#detailMeta').textContent=statuses[item.status]+' · '+categories[item.category]+' · Игрок #'+item.player_id;$('#detailBody').textContent=item.body;$('#detailImage').hidden=true;$('#detailImage').removeAttribute('src');$('#comments').replaceChildren(make('p','muted','Загрузка…'));$('#detailError').textContent='';$('#moderate').hidden=!developer;$('#moderate').elements.status.value=item.status;$('#moderate').elements.body.value='';if(!$('#detail').open)$('#detail').showModal();
  try{
    const data=await api('detail',{id:item.id});if(generation!==detailEpoch)return;$('#comments').replaceChildren();
    if(data.jpeg&&/^\/9j\/[A-Za-z0-9+/]*={0,2}$/.test(data.jpeg)){$('#detailImage').src='data:image/jpeg;base64,'+data.jpeg;$('#detailImage').hidden=false}
    if(!data.comments.length)$('#comments').append(make('p','muted','Разработчик ещё не оставил комментарий.'));
    for(const c of data.comments){const note=make('div','devnote');note.append(make('strong','','Разработчик · '+date(c.created_at)+' · '+statuses[c.status]),make('p','',c.body));$('#comments').append(note)}
  }catch(e){if(generation===detailEpoch)$('#detailError').textContent=e.message}
}
$('#detail').addEventListener('close',()=>{detailEpoch++;opened=null;$('#detailImage').removeAttribute('src')});
$('#moderate').onsubmit=async e=>{
  e.preventDefault();if(!developer||!opened)return;const f=e.currentTarget,b=f.querySelector('button'),id=opened.id,st=f.elements.status.value;b.disabled=true;$('#detailError').textContent='';
  try{await api('moderate',{id,status:st,body:f.elements.body.value,request_id:moderateId});await refresh({force:true});if($('#detail').open&&opened?.id===id)await openDetail(items.find(x=>x.id===id)||{...opened,status:st})}
  catch(e){$('#detailError').textContent=e.message}finally{b.disabled=false}
};
initialize();

