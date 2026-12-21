// Shared visual components from Grimoire 4.6.3, isolated from account actions.
const native=(()=>{
const section=document.querySelector('#tab-cards'),root=section.attachShadow({mode:'open'})
let choice,bot=null,busy=false,mode='Дуэль',serial=0,previous
const s=collection,faces=[collection.face],face=0,levels={doctor:'Фулько Миллер'}

const rpc=(a,b)=>{if(a==='play')action(b.x)}
root.innerHTML='<link rel="stylesheet" href="/cards/grimoire.css?v=turnCards57"><link rel="stylesheet" href="/cards/honor.css?v=21"><div></div><dialog></dialog>';
const rarityFrameStyle=document.createElement('style');
rarityFrameStyle.textContent="\n/* Card frames communicate rarity; row insignia alone communicates the combat line. */\nbutton.tile[data-rarity]{\n --tone:#a6adb7;--edge-dark:#4e5660;--halo:transparent;--row-tone:#ebbc75;\n border:2px solid var(--tone);box-shadow:0 5px 15px #0009,0 0 0 1px var(--edge-dark),0 0 12px var(--halo);\n}\nbutton.tile[data-rarity=\"blue\"]{--tone:#64b2ee;--edge-dark:#244d76;--halo:#368fdb35}\nbutton.tile[data-rarity=\"epic\"]{--tone:#bd83ed;--edge-dark:#593576;--halo:#995de54d}\nbutton.tile[data-rarity=\"legend\"]{--tone:#e9c16e;--edge-dark:#89632e;--halo:#e6ac454a}\nbutton.tile[data-rarity=\"god\"]{--tone:#ffb94e;--edge-dark:#92531c;--halo:#ff9a4f77}\nbutton.tile[data-rarity=\"personalCard\"]{--tone:#8dd3c2;--edge-dark:#356d65;--halo:#5ac8b13d}\nbutton.tile[data-rarity].suit1{--row-tone:#c3a4f5}\nbutton.tile[data-rarity].suit2{--row-tone:#80d5d9}\nbutton.tile[data-rarity] .mark{color:var(--row-tone);border-color:var(--row-tone)}\nbutton.tile[data-rarity] .power{color:#f3e5cd;border-color:#93816b}\nbutton.tile[data-rarity] .tag{color:#dce1ea;border-color:#737d8b}\nbutton.tile[data-rarity]:after{border-color:color-mix(in srgb,var(--tone) 60%,transparent)}\nbutton.tile[data-rarity=\"god\"]:after{border:3px double #ffd68e;border-radius:35% 35% 8px 8px}\nbutton.tile[data-rarity=\"god\"] .label{background:linear-gradient(transparent,#422617 32%,#170e16)}\nbutton.tile[data-rarity=\"blue\"] .label{background:linear-gradient(transparent,#101925 30%,#0c111b)}\nbutton.tile[data-rarity=\"epic\"] .label{background:linear-gradient(transparent,#21182e 30%,#101019)}\nbutton.tile[data-rarity] .label small{color:var(--tone)}\nbutton.tile[data-rarity]:is(:hover,:focus-visible){border-color:var(--tone);box-shadow:0 6px 24px #000b,0 0 0 2px var(--edge-dark),0 0 18px var(--halo)}\nbutton.tile[data-rarity]:focus-visible{outline:2px solid #fff4dc;outline-offset:3px}\n.picked button.tile[data-rarity]{outline:2px solid #fff4dc;outline-offset:2px}\n.rarity.god{--ink:#ffd18b;--bg:#713d14}\n.rarity.common{--ink:#cbd0d7;--bg:#30343b}\nbutton.tile[data-rarity].locked{--halo:transparent}\nbutton.tile[data-rarity].locked .art{opacity:.55}\n@media(max-width:680px){.arena button.tile[data-rarity],.backs button.tile[data-rarity]{border-width:1px}}\n@media(prefers-reduced-motion:reduce){button.tile[data-rarity].foil:before{animation:none;background-position:46% 0}}\n";
rarityFrameStyle.textContent+="\n@media(min-width:1120px){.shop{grid-template-columns:repeat(5,minmax(0,1fr))}}\n@media(min-width:761px) and (max-width:1119px){.shop{grid-template-columns:repeat(3,minmax(0,1fr))}}\n.shop article{padding:clamp(10px,1.15vw,18px);background:radial-gradient(ellipse at 50% 25%,color-mix(in srgb,var(--metal) 22%,#09111f),#0b111c 75%);box-shadow:inset 0 1px 0 #ffffff12,0 8px 18px #0004}\n.shop h3{font-size:clamp(18px,1.5vw,23px);line-height:1.16;text-wrap:balance;margin:13px 0 0}\n.shop p{margin:10px 0 18px;text-wrap:balance}\n.shop .purchase{margin-top:auto}\n.shop .purchase:disabled{opacity:.76}\n.shop .ravenCover,.sealpack .ravenCover{position:relative;display:block;isolation:isolate;width:min(85%,190px);aspect-ratio:.63;margin:10px auto 12px;border:2px solid var(--metal);border-radius:11px;outline:none;overflow:hidden;background:#0b0c13;box-shadow:0 12px 19px #000a,0 0 16px color-mix(in srgb,var(--metal) 28%,transparent),0 0 0 2px #070914}\n.sealpack .ravenCover{width:100%;margin:0}\n.ravenCover:before{content:\"\";position:absolute;inset:0;background:linear-gradient(transparent 66%,#02061244 79%,#05070eee 99%),url(\"./cards/raven-packs.webp\") var(--panel) center/510% 100% no-repeat;box-shadow:inset 0 0 15px #000b}\n.ravenCover svg{position:absolute;inset:0;width:100%;height:100%;color:var(--metal);filter:drop-shadow(0 1px 2px #000)}\n.ravenCover small{position:absolute;bottom:7.6%;left:0;width:100%;color:#fff2d6;font:600 clamp(9px,.8vw,12px) Georgia;letter-spacing:.18em;text-shadow:0 1px 4px #000}\n.ravenCover.gilt:after{content:\"\";position:absolute;inset:0;background:linear-gradient(115deg,transparent 35%,#ffd55025 44%,#fffbd97a 50%,#bceaff40 53%,transparent 62%) 100% 0/320% 100%;animation:ravenGlint 6s ease infinite;mix-blend-mode:screen}\n@keyframes ravenGlint{0%,55%{background-position:100% 0}90%,100%{background-position:0 0}}\n@media(max-width:560px){.shop .ravenCover{width:92%}.shop h3{min-height:2.32em;display:grid;align-items:center}.shop p{font-size:13px}}\n@media(prefers-reduced-motion:reduce){.ravenCover.gilt:after{animation:none;background-position:55% 0}.shop article:hover .packet{transform:none}}\n";
rarityFrameStyle.textContent+="\n.tile.bannerHero .heroCrest,.ravenCover .avSun{background:#050403 url(\"./cards/avangard-sun.svg\") center/contain no-repeat;pointer-events:none;border-radius:50%;box-shadow:0 0 0 1px #b79558,0 2px 6px #000b}\n.ravenCover .avSun{display:block;position:absolute;z-index:3;aspect-ratio:1;width:19%;top:36%;left:5%}\n:host button.tile[data-x=\"142\"][data-rarity] .art.painting img{object-fit:cover;object-position:68% 0}\n.ravenCover.field:before{background:linear-gradient(transparent 46%,#07152355 65%,#030714f5 100%),url(\"./cards/citadel-snow.webp\") 68% top/cover no-repeat}\n.ravenCover.field .avSun{width:33%;top:auto;bottom:15%;left:33.5%}\n\n.tile.bannerHero:has(.art img) .heroCrest{display:none}\n";
GrimoireField.style(rarityFrameStyle)
rarityFrameStyle.textContent+='button.tile[data-rarity="summon"]{--tone:#8edbcf;--edge-dark:#193e3e;--halo:#5ac8b133}.rarity.summon{--ink:#b6efe4;--bg:#173c3d}button.tile[data-rarity="summon"] .art img{width:100%;height:100%;object-fit:cover}'
rarityFrameStyle.textContent+="\nbutton.tile[data-rarity].diamond {--tone:#d9fcff!important;--edge-dark:#527993!important;--halo:#91dcff88!important;border:2px solid #e2fbff!important;box-shadow:0 0 0 1px #296e9e,0 0 0 3px #8bd1ef,0 0 16px #84dbff99,inset 0 0 8px #f4ffff!important;}\nbutton.tile[data-rarity].diamond .divineTrim {border-color:#b9eeff!important;filter:drop-shadow(0 0 4px #a9eaff);}\nbutton.tile[data-rarity].diamond .label {color:#e5faff;}\nbutton.tile[data-rarity].diamond .label small {color:#b0ecff!important;}\nbutton.tile[data-rarity].diamond .giltWork {display:block!important;opacity:1!important;filter:grayscale(.85) hue-rotate(155deg) brightness(1.7);color:#e8ffff!important;}\n.diamondGem {position:absolute;z-index:5;right:5px;bottom:5px;color:#e7fcff;font-size:13px;font-weight:bold;text-shadow:0 0 5px #4bd8ff,0 1px 3px #000;pointer-events:none}\n.diamondFilter,.diamondAction {color:#c6f4ff!important;border-color:#79d3f0!important}\n.diamondFilter[aria-pressed=true],.diamondAction[aria-pressed=true] {background:#244c64!important}\n.packSlot[data-tone=diamond]{--beam:#c9f9ff}\n.packSlot[data-tone=diamond].revealed .packTier{color:#e4fbff;text-shadow:0 0 9px #67d9ff}\n.finishChoices{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}\n@media(min-width:1120px){.shop{grid-template-columns:repeat(3,minmax(0,1fr))!important}}\n@media(prefers-reduced-motion:reduce){.tile.diamond{animation:none!important}.tile.diamond *{animation:none!important}}\n";

rarityFrameStyle.textContent+=`
:host button.tile[data-rarity]:is(.diamond,.foil):has(.art>img) .label{
 background:linear-gradient(180deg,transparent 0%,rgba(4,10,16,.08) 45%,rgba(4,10,16,.28) 100%)!important;
 border-top:0!important;
 text-shadow:0 1px 3px #000,0 0 7px #000!important;
}
:host button.tile[data-rarity]:is(.diamond,.foil):has(.art>img) .label::before{content:none!important;background:none!important}
:host button.tile[data-rarity]:is(.diamond,.foil):has(.art>img) .label :is(strong,small,em){
 text-shadow:0 1px 2px #000,0 0 5px #000,0 0 9px #000!important;
 -webkit-text-stroke:.25px #10141a;paint-order:stroke fill;
}
`;
root.append(rarityFrameStyle);
const patchNoticeStyle=document.createElement('style');patchNoticeStyle.textContent=".landsNotice{overflow:hidden;border:1px solid #876c47;border-radius:16px;background:linear-gradient(180deg,#0e152250,#111923 58%),url('/static/av/1707f5bb53824666c035.webp') center top/cover;text-align:center;padding:clamp(18px,5vw,36px);max-width:570px;margin:auto}.landsNotice small{color:#f3cd8b;letter-spacing:2px;text-transform:uppercase;font-size:11px;font-weight:700}.landsNotice h2{color:#fff3dc;margin:64px 0 12px;font-size:clamp(28px,6vw,48px);text-shadow:0 2px 10px #000}.landsNotice p{max-width:400px;margin:12px auto;color:#e6e3db}.landsNotice .line{justify-content:center;gap:8px}.landsNotice .gold{background:#7d3c32;border-color:#d6ad70;color:#fff4d7;padding:12px 20px}.landsNotice .giftSummary{color:#f4d293;font-weight:700}.landsNotice .later{background:#151c27;border-color:#5a6270}.landsNotice .fine{font-size:12px;color:#b5bbbf}@media(max-width:500px){.landsNotice h2{margin-top:42px}.landsNotice .line button{width:100%}}";root.append(patchNoticeStyle);
const ui=root.querySelector('div'),dialog=root.querySelector('dialog'),$=s=>root.querySelector(s),esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const count=i=>s.bag.filter(v=>v===i).length;
function heroArt(h){
 if(!h)return [];
 if([25,59,60,61].includes(h.marshal))return [cards[h.marshal][2]];
 const archive=typeof db!=='undefined'&&Array.isArray(db?.heroes)?db.heroes:[];
 const norm=v=>String(v||'').trim().toLowerCase().replaceAll('ё','е');
 const entry=archive.find(v=>v.cabinetCharId===h.id)||archive.find(v=>norm(v.name)===norm(h.name));
 const art=cards.find(([n,t])=>['Герои','Павшие'].includes(t)&&[norm(h.name),norm(entry?.name)].includes(norm(n)))?.[2];
 return [...new Set([h.portrait,entry?.img,art].filter(v=>typeof v==='string'&&v!==cards[0][2]&&/^(https:\/\/|data:image\/(?:jpe?g|png|webp);base64,|\.\/static\/av\/)/i.test(v)))];
}
function card(i,foreign=false){
 if(i!==0)return cards[i];
 const h=foreign?s.battle?.rivalFace:faces[face];
 return [h?.name||cards[0][0],'Личная',heroArt(h)[0]||'',cards[0][3]];
}
const name=i=>esc(card(i)[0]),rarity=i=>isSummon(i)?"Призыв":isSpell(i)?'Магическая':isBoss(i)?'Босс':divine(i)?'Легендарный бог':!i?'Личная':legendary.includes(i)?'Легендарная':epics.includes(i)?'Эпическая':rareIds.includes(i)?'Редкая':'Обычная';
const btn=(a,t,x='',off=false,cls='')=>`<button class="${cls}" data-a="${a}" data-x="${x}" ${off?'disabled':''}>${t}</button>`;
const tiers={
 'Призыв':['summon','✧'],'Босс':['boss','✦'],'Магическая':['arcane','✧'],
 'Обычная':['common','●'],'Редкая':['blue','◆'],'Эпическая':['epic','◈'],'Легендарная':['legend','♛'],
 'Легендарный бог':['god','✦'],'Личная':['personalCard','✧']
};
function badge(label){
 const [style,icon]=tiers[label];
 return `<span class="rarity ${style}" title="${label}"><i aria-hidden="true">${icon}</i><span>${label}</span></span>`
}
// The archive keeps its original portraits. Only illustrated Grimoire cards use this set.
const missionArt=i=>cards[i]?.[2]?.startsWith?.('./cards/paintings/missions/')
const fullArt=i=>missionArt(i)||order.includes(i)||typeof cards[i]?.[2]==='number'||cards[i]?.[1]==='Локации'
const diamondIds=[24,72,107,108]
function pveFinish(i,foe=false){
 if(foe)return 0
 if(i===0)return 1
 const gold=s.gilt?.includes(i),diamond=diamondIds.includes(i)&&s.diamondOwned?.includes(i),v=s.finishes?.[i]
 return v===0?0:v===1&&gold?1:v===2&&diamond?2:diamond?2:gold?1:0
}
const spellArtStyle=i=>i>=230&&i<=239?'background-image:url(/cards/paintings/spells057/'+i+'.webp);background-size:cover;background-position:center':'background-position:'+((i-173)%4*100/3)+'% '+(Math.floor((i-173)/4)*50)+'%';
function tile(i,act='zoom',locked=false,foreign=false,previewGold=false){
 const [title,type,img]=card(i,foreign);
 const price=available.has(i)&&(mode==='Колода'||act==='close'&&g?.magic?.supply1)?cost(i)+' ОС':''
 const mark=mode==='Дуэль'&&g?.boards?.[Number(foreign)].includes(i)?fieldRow(g,Number(foreign),i):profiles[i][3]
 const finish=previewGold?1:pveFinish(i,foreign),gilded=finish===1,diamond=finish===2;
 const illustrated=fullArt(i),staticSrc=i===122?'./cards/paintings/v1/122.webp?v=shibayla3':i===142?'./cards/citadel-snow.webp':illustrated&&!missionArt(i)?'./cards/paintings/v1/'+i+'.webp':img;
 const src=diamond&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'/cards/diamond/'+i+'.webp'+(i===72?'?v=059-ladron':''):staticSrc;
 return `<button class="tile ${type==="Маршалы"?"marshal":""} ${epics.includes(i)?"epicKnight":""} ${i===0?'bannerHero':''} ${gilded?'foil':''} ${diamond?'diamond':''} ${divine(i)?'divine':''} suit${mark} ${legendary.includes(i)||rareIds.includes(i)?'rare':''} ${locked?'locked':''}" data-rarity="${tiers[rarity(i)][0]}" data-side="${foreign?'foe':'own'}" data-a="${act}" data-x="${i}" aria-label="${esc(title)} · ${rarity(i)}${diamond?' · Алмазная':gilded?' · Золото':''}${legendary.includes(i)||divine(i)?'<span class="divineTrim" aria-hidden="true"></span>':''}
 ${price?' · '+price:''}">
 <span ${isSpell(i)?'style="'+spellArtStyle(i)+'"':''} class="art${illustrated?' painting':''}">${i>=first&&!isSpell(i)&&!isSummon(i)?'<span class="doctorPic" style="'+art(i)+'"></span>':!isSpell(i)&&typeof src==='string'&&src?`<img src="${esc(src)}" alt="" referrerpolicy="no-referrer" loading="lazy" decoding="async">`:''}</span>
 ${diamond?'<span class="diamondGem" aria-hidden="true">◆</span>':''}
 ${i===0?'<span class="heroCrest" title="Авангард" aria-hidden="true"></span>':''}
 ${price?'<span class="campaignCost">'+price+'</span>':''}
 <b class="power">${isSpell(i)?'✧':basePower[kind(i)]+((!g||g.magic?.godLab043)&&[106,108,114,118,120].includes(kind(i))?1:0)+((!g||g.magic?.balance045)&&[104,108,117].includes(kind(i))?1:0)}</b><span class="mark" title="${marks[mark]}" aria-label="${marks[mark]}">${marks[mark].split(' ')[0]}</span>
 ${act==='close'?badge(rarity(i)):''}
 <span class="giltWork" aria-hidden="true"><i></i><i></i><i></i><i></i><b>✦</b></span>
 <span class="label"><small${order.includes(i)?' class="clearSight"':''}>${diamond?'◆ ':gilded?'★ ':''}${isBoss(i)?'Фулько Миллер':divine(i)?'Пантеон':type}</small><strong>${isBoss(i)?title.split(' — ')[1]:esc(title)}</strong><em>${isBoss(i)?'Босс':talents[kind(i)]}</em></span>
 ${act==='zoom'?(locked?'<span class="tag">Не собрано</span>':count(i)>1?`<span class="tag">×${count(i)}</span>`:''):''}</button>`;
}
function history(g){
 const mine=g.bot||s.me===g.a;
 return g.rounds.map((v,i)=>{
 const [x,y]=Array.isArray(v)?v.slice(2):[v.a,v.b],a=mine?x:y,b=mine?y:x;
 return `<div class="result">Раунд ${i+1}　<b>${a} : ${b}</b>　${a===b?(v.shared?'Ничья · +1 обоим':'Ничья'):a>b?'Победа':'Поражение'}</div>`
 }).join('')
} 
function forecastHtml(g,chosen){
 const m=g.bot||s.me===g.a?0:1,mine=g.boards[m],enemy=g.boards[1-m],myTurn=!g.done&&g.turn===(m?g.b:g.a);
 let controls='';
 if(chosen!=null){
 let projected,random=false,resolution=''
 if(g.magic){
  const copy=structuredClone(g);copy.turn=g.step
  const z=campaign(copy)
  random=chosen===61&&!g.magic.balance614&&z.diplomacyTargets(0).length>0
  if(!isSpell(chosen)&&!z.options(0,chosen).length&&!random){
   projected=previewCampaignMove(copy,chosen,null)
   if(g.magic.supply1){
    const fx=copy.magic.fx
    if(fx?.shift){
     const [unit,from,to]=fx.shift
     resolution=name(unit)+' · '+marks[from]+' → '+marks[to]
    }else if(fx?.hits?.length){
     resolution='Под ударом · '+[...new Set(fx.hits.map(([unit])=>unit))].map(name).join(', ')
    }else if([68,71,81,93,102].includes(chosen))resolution='Сейчас нет подходящей цели для эффекта выхода.'
   }
  }
 }else{
  const [t,future]=deploy(chosen,mine,enemy,g.archive,'left',true)
  random=chosen===61&&enemy.some(v=>(ordinaryIds.includes(v)||doctor.includes(v))&&basePower[v]<=4&&!mine.includes(v))
  projected=score(g,[t,future]).totals
 }
 controls=`<div class="forecast"><div><b>${name(chosen)} · ${marks[row(chosen)]}</b> ${btn('info','Рассмотреть',chosen)}<br>${linked(desc[chosen],chosen)}${resolution?'<br><strong>'+resolution+'</strong>':''}</div>
 ${myTurn?`<div class="line"><strong>${random?'Случайный переход':!projected?(isSpell(chosen)&&!campaign(g).options(0,chosen).length?'Нет цели':'Выбери цель'):'<span>До событий акта　</span>'+projected[0]+' : '+projected[1]}</strong>${g.swaps?btn('swap','Заменить · '+g.swaps,chosen):''}${btn('play','Разыграть',chosen,false,'gold')}</div>`:''}</div>`
 }

 return controls||'<p>'+(g.magic?.supply1?'':'Сохранённый бой · прежние правила. ')+'Перетащи карту в подсвеченный ряд или нажми на неё для прогноза. Пас действует до конца раунда.</p>';
}
function piles(game){
 return game.magic?[game.magic.dead[0],game.magic.discard[0],game.spent||[]]:[[],game.archive.flatMap(r=>r.left)]
}
function viewPile(draw){
 const ids=draw?g.stock:piles(g).flat()
 dialog.innerHTML=btn('close','Закрыть')+'<h2>'+(draw?'Добор':'Сброс')+'</h2>'+
  (draw?'<p>Порядок добора скрыт.</p>':'')+
  (!ids?'<p>Состав недоступен. Обнови бой.</p>':!ids.length?'<p>Пока пусто.</p>':
   '<div class="pileGrid">'+ids.map(i=>tile(i,'info')).join('')+'</div>')
 dialog.showModal();dialog.scrollTop=0
}
let aiming=null,beam=null
function markHealing(){
 const first=aiming.arrows[0],hint=ui.querySelector('.arrowHint')
 if(hint)hint.textContent=first==null?'Выбери союзника для лечения на 2':'Выбери другого союзника для лечения на 1'
 for(const el of ui.querySelectorAll('.units .tile[data-side=own]')){
  const id=+el.dataset.x
  if(!aiming.targets.includes(id))continue
  el.classList.toggle('readyTarget',id!==first)
  el.parentElement.querySelector('.arrowCount')?.remove()
  if(id===first)el.parentElement.insertAdjacentHTML('beforeend','<span class="arrowCount">+2</span>')
 }
}
function markArrows(){
 const list=aiming.arrows
 const label=ui.querySelector('.arrowHint')
 if(label)label.textContent=aiming.targets.length===1?'Одна цель · 2 стрелы сразу':'Осталось стрел · '+(3-list.length)+' из 3'
 for(const el of ui.querySelectorAll('.units .tile[data-side=foe]')){
  const id=+el.dataset.x
  if(!aiming.targets.includes(id))continue
  const n=list.filter(v=>v===id).length
  el.classList.toggle('readyTarget',n<2)
  el.parentElement.querySelector('.arrowCount')?.remove()
  if(n)el.parentElement.insertAdjacentHTML('beforeend','<span class="arrowCount">➶ × '+n+'</span>')
 }
}
function stopBeam(){
 if(!beam)return
 beam.svg.remove()
 beam=null
}
function clearAim(){
 stopBeam()
 aiming=null
 ui.querySelectorAll('.arrowCount').forEach(el=>el.remove())
 ui.querySelectorAll('.readyTarget').forEach(el=>el.classList.remove('readyTarget'))
 ui.querySelector('.stagedUnit')?.remove()
 ui.querySelector('.inTransit')?.classList.remove('inTransit')
 ui.querySelector('.arena')?.classList.remove('targetMode')
}
function resetChoice(){
 clearAim();g.selected=null;fight()
}
function target(i,targets){
 dismiss()
 clearAim()
 if(combat.newSpellIds.includes(i)){
  const state=g,z=campaign(g),step=g.turn;
  return window.MarditaSpellTargets.open({dialog,id:i,targets,side:z.friend(i)?0:1,z,cardName:v=>card(v)[0],title:card(i)[0],description:profiles[i][4],onCast:target=>{
   if(sending||busy||g!==state||g.turn!==step)return;
   g.selected=null;sendTurn('play',i,target)
  }})
 }
 if(i===183||i===24&&g.magic?.unified041){
  dialog.innerHTML=btn('close','Отмена')+'<h2>Кого вернуть?</h2>'+
   (g.swaps?btn('swap','Заменить заклинание · '+g.swaps,i):'')+
   '<div class="pileGrid">'+targets.map(v=>tile(v,i===24?'jayraReturn':'returnUnit')).join('')+'</div>'
  dialog.showModal();dialog.scrollTop=0;return
 }
 g.selected=i
 fight()
 const own=campaign(g).friend(i)
 aiming={i,targets,arrows:[],step:g.turn,game:g}
 const arena=ui.querySelector('.arena')
 arena.classList.add('targetMode')

 for(const el of arena.querySelectorAll('.units .tile[data-side="'+(own?'own':'foe')+'"]')){
  if(targets.includes(+el.dataset.x))el.classList.add('readyTarget')
 }
 const hand=ui.querySelector('.hand')
 for(const el of hand.querySelectorAll('.tile'))el.parentElement.classList.toggle('picked',+el.dataset.x===i)
 for(const lane of arena.querySelectorAll('.aim'))lane.classList.remove('aim')
 if(!isSpell(i)){
  const units=arena.querySelector('[data-drop-row="'+row(i)+'"] .units')
  units.insertAdjacentHTML('beforeend','<div class="stagedUnit">'+tile(i,'sourceUnit')+'</div>')
  units.scrollLeft=units.scrollWidth
  hand.querySelector('[data-x="'+i+'"]').parentElement.classList.add('inTransit')
 }

 const line=ui.querySelector('.forecast .line')
 line.innerHTML='<strong class="arrowHint">'+(targets.length?(own?'Выбери союзника':'Выбери цель'):'Эффект выхода')+'</strong>'+
  (g.swaps?btn('swap','Заменить · '+g.swaps,i):'')+
  (combat.optional(i,g.magic)?btn('quiet',g.magic.rowAura042&&[17,68,93,188].includes(i)?'Без перемещения':'Без эффекта',i):'')+
  (!targets.length?btn('strike','Применить',i,false,'gold'):'')+btn('cancelAim','Отмена')
 if(i===173)markArrows();if(i===198&&g.magic.balance018)markHealing()
 const first=arena.querySelector('.readyTarget')
 if(first&&!ui.classList.contains('fit'))first.scrollIntoView({block:'nearest',inline:'nearest'})
}
function resolveAim(v){
 const a=aiming
 if(!a||sending||busy||a.game!==g||g.turn!==a.step||!g.hands[0].includes(a.i)||!a.targets.includes(v))return
 if(a.i===198&&g.magic.balance018){
  if(a.arrows.includes(v))return
  a.arrows.push(v)
  if(a.arrows.length<Math.min(2,a.targets.length)){markHealing();return}
  v=a.arrows.slice()
 }
 if(a.i===173){
  if(a.arrows.filter(x=>x===v).length>=2)return
  a.arrows.push(v)
  if(a.targets.length===1)a.arrows.push(v)
  else if(a.arrows.length<3){markArrows();return}
  v=a.arrows.slice()
 }

 clearAim();g.selected=null
 sendTurn('play',a.i,v)
}
ui.addEventListener('pointerdown',e=>{
 const source=e.target.closest('.stagedUnit')
 if(!source||!aiming||!e.isPrimary||e.button!==0)return
 const r=source.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.style.cssText='position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:2147483646'
 svg.innerHTML='<line stroke="#ffdf94" stroke-width="3" stroke-dasharray="7 4"/><circle r="12" stroke="#fff1ba" fill="#d4443544" stroke-width="2"/>'
 root.append(svg);source.setPointerCapture(e.pointerId)
 beam={svg,x,y,id:e.pointerId}
})
ui.addEventListener('pointermove',e=>{
 if(!beam||beam.id!==e.pointerId)return
 const {x,y,svg}=beam
 for(const [k,v] of Object.entries({x1:x,y1:y,x2:e.clientX,y2:e.clientY}))svg.firstChild.setAttribute(k,v)
 svg.lastChild.setAttribute('cx',e.clientX);svg.lastChild.setAttribute('cy',e.clientY)
})
ui.addEventListener('pointerup',e=>{
 if(!beam||beam.id!==e.pointerId)return
 const target=root.elementFromPoint(e.clientX,e.clientY)?.closest('.readyTarget')
 stopBeam()
 if(target){suppressHandClick=true;resolveAim(+target.dataset.x)}
})
for(const event of ['pointercancel','lostpointercapture'])ui.addEventListener(event,e=>{if(beam?.id===e.pointerId)stopBeam()})
window.addEventListener('blur',stopBeam)
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!section.hidden&&!sending&&choice!=null&&!modal.open&&!dialog.open&&mode==='Дуэль'){
  e.stopImmediatePropagation();resetChoice()
 }
},true)

ui.addEventListener('click',e=>{
 const rank=e.target.closest('.rank')
 if(!rank||sending||suppressHandClick)return
 if(aiming){
  e.stopPropagation()
  const t=e.target.closest('.readyTarget')
  if(t)resolveAim(+t.dataset.x)
 }else if(choice!=null&&!isSpell(choice)&&rank.dataset.dropRow===String(row(choice))&&canDragCard(s.battle,choice)){
  e.stopPropagation();action(choice)
 }
})
// Ask the same round transition as the server. It mutates piles, so use a copy.
function nextBoard(game){
 if(!game.magic?.supply1||game.rounds.length>=2||
    !game.boards.some((side,j)=>side.some(i=>game.magic.states[j][i]?.shield)))return [[],[]]
 return combat.carryOver({boards:game.boards,magic:structuredClone(game.magic),rounds:[...game.rounds,null]},basePower)
}
function surroundSummoner(units){
 const present=new Set(units),anchored=new Set(),groups=new Map();
 for(const [parent,specs] of Object.entries(combat.summonSpecs)){
  const id=Number(parent);
  if(!present.has(id))continue;
  const left=[],right=[];
  for(const [j,t] of specs.entries()){
   if(!present.has(t.id))continue;
   (specs.length>1&&j%2===0?left:right).push(t.id);anchored.add(t.id);
  }
  if(left.length||right.length)groups.set(id,{left,right});
 }
 return units.filter(v=>!anchored.has(v)).flatMap(v=>{
  const group=groups.get(v);
  return group?[...group.left,v,...group.right]:[v];
 });
}

function battlefield(g){
 const staying=nextBoard(g)
 const {values,totals:projected,ranks,bonus}=score(g)
 const totals=g.totals??projected
 const strength=(v,a)=>values[g.boards.indexOf(a)][a.indexOf(v)]
 const sum=(a,b,r)=>r==null?totals[g.boards.indexOf(a)]:ranks[g.boards.indexOf(a)][r]

 const m=g.bot||s.me===g.a?0:1,foe=1-m,mine=g.boards[m],enemy=g.boards[foe],myTurn=!g.done&&g.turn===(m?g.b:g.a);
 const scores=[g.wa,g.wb],sizes=g.bot?[g.hand.length,g.foeSize??g.foe.length]:g.sizes,chosen=g.hand.includes(choice)?choice:null;
 const delta=sizes[m]-sizes[foe]
 const roundsLabel=g.rounds.map(({a,b,shared},i)=>'Р'+(i+1)+' '+(a===b?(shared?'оба':'ничья'):((a>b)!==!!m?'ты':'соперник'))).join(' · ')
 const advantage='<span style="text-align:center;line-height:1.12;min-width:0" role="status"><strong style="color:#ffdc91">'+(g.done?'Итог':g.pass[foe]?'Противник спасовал':g.pass[m]?'Ты спасовал':'Раунд '+(g.rounds.length+1))+'</strong> · Ты '+scores[m]+' — '+scores[foe]+' Соперник'+(roundsLabel?' · '+roundsLabel:'')+'</span>'
 const peek=mine.includes(60)?(g.peek||g.foe?.slice(0,2)||[]):[];
 const header=i=>`<div class="score"><strong>${i===m?'Ты':g.bot?missions[g.k][1]:'Игрок №'+(i?g.b:g.a)}</strong><small>${bonus[i]?'+'+bonus[i]+' бонус　':''}${'◆'.repeat(scores[i])}${'◇'.repeat(2-scores[i])}　${g.pass[i]?'Пас':'В руке · '+sizes[i]}</small>${g.magic?.concentration?.[i]?'<small title="Концентрация">✧ '+name(g.magic.concentration[i].id)+'</small>':''}<b>${sum(g.boards[i],g.boards[1-i])}</b></div>`;
 const line=(i,r)=>{
 const a=g.boards[i],b=g.boards[1-i],units=surroundSummoner(fieldLane(g,i,r)),cold=units.some(z=>strength(z,a,b)<basePower[z]);
 const guard=combat.protectedRow(g,i,a,r,row,rowProtected)
 return `<div ${i===m?'data-drop-row="'+r+'"':''} class="rank ${guard?'guarded':''} ${cold?'frozen':''} ${i===m&&chosen!=null&&row(chosen)===r?'aim':''}"><small>${marks[r]} ${cold?'↓':''}${guard?'<span class="rankGuard">Защита</span>':''}</small><div class="units">${units.map(v=>`<div>${tile(v,i!==m?(v===0?'neutral':'rival'):'info',false,i!==m)}${GrimoireField.unitEffects(g.magic?.states[i][v]||{},staying[i].includes(v))} ${g.magic&&campaign(g).godExposed?.(i,v)?'<span style="position:absolute;top:24%;left:0;right:0;background:#522a18ee;color:#ffdca5;text-align:center;font-size:10px;z-index:4">Уязвим</span>':''}${g.magic&&divine(v)&&campaign(g).godSuppressed(i)?'<span style="position:absolute;top:24%;left:0;right:0;background:#211027e8;color:#ffdca5;text-align:center;font-size:10px;z-index:4">Подавлен</span>':''}${GrimoireField.powerBadge(strength(v,a,b),basePower[v])}</div>`).join('')}</div><b>${sum(a,b,r)}</b></div>`
 };
 const controls=forecastHtml(g,chosen);
 return `${classic?'<small>Этот матч завершится по правилам 2.0.</small>':''}<div class="line match"><h2>${g.done?(g.wa===g.wb?'Ничья':g.wa>g.wb?'Победа!':levels[g.level]+' победил'):'Раунд '+(g.rounds.length+1)+' / 3'}</h2><b>${g.done?'Матч завершён':g.pass[foe]?'Противник спасовал':myTurn?'Твой ход':'Ход соперника'}${g.k===3?' · <span class="gateMeter">Врата '+g.gate+'/20</span>':''}</b><div class="matchActions"><button class="musicButton" data-a="music" aria-label="Музыка"></button>${'<button data-a="during" aria-label="Журнал боя" title="Журнал боя">Ходы</button>'}${g.done?'':btn('expand','⛶ На весь экран')}${btn(g.bot?'stop':'quit',g.done?'К столам':g.bot?'Выйти':'Сдаться')}</div></div>
 ${complication({...g,turn:g.step})}${GrimoireField.render({g,header,line,m,foe,sizes,peek,tile,advantage,delta,myTurn,btn,piles,chosen})}
 ${g.done?"":controls}
 <div class="results">${g.done?advantage:""}${g.credited&&g.done&&g.level==='raven'&&g.wa>g.wb?'<p class="notice">'+(g.wonPack?'★ Победа над Вороном! +1 набор в альбоме.':'Недельная награда уже получена.')+'</p>':''}${history(g)}</div>`
}
let previousField=new Set(),previousHand='';
function entrances(){
 const g=bot||s.battle;
 const active=mode==='Дуэль'&&g?.b;
 section.classList.toggle('playing',!!active);
 if(!active){previousField.clear();previousHand='';return}
 const match=g.id+'-'+g.rounds.length,visible=new Set();
 GrimoireField.guardWaves(ui,match,previousField,visible)
 let delay=0;
 ui.querySelectorAll('.rank').forEach((line,j)=>line.querySelectorAll('.units>div').forEach(slot=>{
 const key=match+'-'+j+'-'+slot.querySelector('button').dataset.x;
 visible.add(key);
 if(!previousField.has(key)&&!slot.classList.contains('fx-shift')){
 slot.style.setProperty('--wait',delay+'ms');slot.style.setProperty('--from',j<3?'-':'');
 if(slot.querySelector('[data-rarity=boss]'))slot.classList.add('bossArrival');
 GrimoireField.arrive(slot,j<3,delay);delay+=GrimoireField.timing.arrivalGap;
 if(slot.parentElement.scrollWidth>slot.parentElement.clientWidth)slot.parentElement.scrollLeft=slot.parentElement.scrollWidth;
 }
 }));
 previousField=visible;
 const tag=g.id+'-'+g.rounds.length
 if(!g.done&&tag!==previousHand){
 let n=0
 ui.querySelectorAll('.hand>div').forEach((t,index)=>{
 if(g.rounds.length&&!g.drawn?.includes(g.hand[index]))return
 t.classList.add('draw');t.style.setProperty('--wait',n++*(g.rounds.length?175:75)+'ms')
 })
 if(n&&g.rounds.length){
 const hand=$('.hand');hand.scrollLeft=hand.scrollWidth
 const flash=document.createElement('span')
 flash.className='drawFlash';flash.setAttribute('role','status')
 flash.textContent='Раунд '+(g.rounds.length+1)+' · Добор +'+n
 $('.palm').append(flash)
 flash.onanimationend=()=>flash.remove()
 setTimeout(()=>flash.remove(),2300)
 }
 }
 previousHand=tag;
}
const preview=document.createElement('aside');
preview.className='enlarge';
preview.setAttribute('aria-hidden','true');
preview.inert=true;
root.append(preview);
let source;
function dismiss(){source=null;preview.replaceChildren()}
let handDrag=null, suppressHandClick=false;
function canDragCard(g,i){
 return g&&!busy&&!dialog.open&&!g.done&&g.turn===(g.bot||s.me===g.a?g.a:g.b)&&g.hand.includes(i);
}
function cancelHandDrag(){
 const d=handDrag;
 if(!d)return;
 handDrag=null;
 d.ghost?.remove();
 d.card.classList.remove('lifted');
 d.rank.classList.remove('dropLane','dropReady');
 if(d.card.hasPointerCapture(d.id))d.card.releasePointerCapture(d.id);
}
function inLane(d,e){
 const r=d.rank.getBoundingClientRect();
 return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
}
ui.addEventListener('dragstart',e=>{if(e.target.closest('.hand'))e.preventDefault()});
ui.addEventListener('pointerdown',e=>{
 if(!e.isPrimary||e.button!==0)return;
 suppressHandClick=false;
 cancelHandDrag();
 const card=e.target.closest('.hand [data-a="choose"]');
 if(!card)return;
 const i=Number(card.dataset.x),g=s.battle;
 if(!canDragCard(g,i))return;
 const rank=ui.querySelector('[data-drop-row="'+row(i)+'"]');
 if(!rank)return;
 handDrag={id:e.pointerId,x:e.clientX,y:e.clientY,card,i,rank,game:g.id,step:g.step};
 card.setPointerCapture(e.pointerId);
});
ui.addEventListener('pointermove',e=>{
 const d=handDrag;
 if(!d||e.pointerId!==d.id)return;
 if(!d.ghost){
  if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<8)return;
  dismiss();
  suppressHandClick=true;
  const ghost=d.ghost=d.card.cloneNode(true);
  ghost.removeAttribute('data-a');
  ghost.setAttribute('aria-hidden','true');
  ghost.tabIndex=-1;
  ghost.classList.add('floatingCard');
  ghost.style.left=-d.card.offsetWidth/2+'px';
  ghost.style.top=-d.card.offsetHeight/2+'px';
  ghost.style.width=d.card.offsetWidth+'px';
  ghost.style.height=d.card.offsetHeight+'px';
  if(ui.matches('.fit.phone')&&matchMedia('(orientation:portrait)').matches)ghost.style.rotate='90deg';
  ghost.querySelector('img')?.setAttribute('loading','eager');
  root.append(ghost);
  d.card.classList.add('lifted');
  d.rank.classList.add('dropLane');
 }
 const ready=inLane(d,e);
 d.ghost.style.translate=e.clientX+'px '+e.clientY+'px';
 d.rank.classList.toggle('dropReady',ready);
});
ui.addEventListener('pointerup',e=>{
 const d=handDrag;
 if(!d||e.pointerId!==d.id)return;
 const g=s.battle,ok=d.ghost&&inLane(d,e)&&canDragCard(g,d.i)&&d.game===g.id&&d.step===g.step;
 cancelHandDrag();
 if(ok){choice=null;rpc('play',{x:d.i,y:g.id,step:g.step})}
});
for(const event of ['pointercancel','lostpointercapture'])ui.addEventListener(event,e=>{
 if(e.pointerId===handDrag?.id)cancelHandDrag();
});
root.addEventListener('click',e=>{
 if(suppressHandClick&&e.detail){e.preventDefault();e.stopImmediatePropagation();suppressHandClick=false}
},true);
window.addEventListener('blur',cancelHandDrag);
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&handDrag){cancelHandDrag();e.stopImmediatePropagation()}
},true);

function readRule(el){
 const text=desc[+el.dataset.x]
 if(!text)return false
 dismiss()
 source=el
 GrimoireField.rulePreview(preview,el,el.closest('.units')?GrimoireField.hint(text,combatInfo(+el.dataset.x)):text)
 return true
}
GrimoireField.holdToRead(ui,el=>{
 if(dialog.open||el.closest('.stagedUnit')||handDrag?.ghost)return false
 if(!readRule(el))return false
 cancelHandDrag()
 suppressHandClick=true
 return true
},dismiss)
function magnify(e){
 if(handDrag)return;
 const el=e.target.closest('.tile');
 if(!el||el===source||e.pointerType==='touch'||dialog.open)return;
 if(el.matches(GrimoireField.onTable)&&readRule(el))return;
 dismiss();
 source=el;
 const copy=el.cloneNode(true);
 copy.removeAttribute('data-a');
 copy.querySelector('img')?.setAttribute('loading','eager');
 GrimoireField.copyBoardPower(el,copy);
 preview.append(copy);
 const r=el.getBoundingClientRect(),w=preview.offsetWidth,h=preview.offsetHeight;
 preview.anchor=r;
 if(ui.classList.contains('fit')&&el.closest('.hand')&&r.top>h+18){
  preview.style.left=Math.max(8,Math.min(innerWidth-w-12,r.left+(r.width-w)/2))+'px';
  preview.style.top=(r.top-h-10)+'px';
  return;
 }
 preview.style.left=Math.max(8,Math.min(innerWidth-w-12,r.right+w+20<=innerWidth?r.right+12:r.left-w-12))+'px';
 preview.style.top=Math.max(8,Math.min(innerHeight-h-8,r.top+(r.height-h)/2))+'px';
}
ui.addEventListener('pointerover',magnify);
ui.addEventListener('pointermove',magnify);
ui.addEventListener('pointerout',e=>{if(source&&!source.contains(e.relatedTarget))dismiss()});
ui.addEventListener('focusin',e=>{if(e.target.matches(':focus-visible'))magnify(e)});
ui.addEventListener('focusout',dismiss);
ui.addEventListener('pointerdown',dismiss);
function onScroll(){
 if(!source)return;
 const r=source.getBoundingClientRect();
 if(r.x!==preview.anchor.x||r.y!==preview.anchor.y)dismiss();
}
window.addEventListener('scroll',onScroll,true);
root.addEventListener('scroll',onScroll,true);
window.addEventListener('resize',dismiss);
window.addEventListener('blur',dismiss);
window.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
const screenStyle=document.createElement('style');
screenStyle.textContent=`
html:has(#tab-cards.duelScreen),body:has(#tab-cards.duelScreen){overflow:hidden!important}
#tab-cards.duelScreen{position:fixed!important;inset:0!important;z-index:2147483640!important;width:100%!important;height:100vh!important;height:100dvh!important;max-width:none!important;margin:0!important;padding:0!important;background:#090e16;animation:none!important;transform:none!important;overflow:hidden!important}
`;
document.head.append(screenStyle);
let nativeScreen=false,screenSession=0,orientationRequested=false
const phone=()=> (navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches)&&Math.min(innerWidth,innerHeight)<=600
function releaseLandscape(){
 if(!orientationRequested)return
 orientationRequested=false
 try{window.screen.orientation.unlock()}catch{}
}
async function landscape(session){
 const orientation=window.screen?.orientation
 if(session!==screenSession||!ui.classList.contains('phone')||!orientation?.lock)return
 orientationRequested=true
 try{
  await orientation.lock('landscape')
  if(!ui.classList.contains('fit')){try{orientation.unlock()}catch{}}
 }catch{
  if(session===screenSession)orientationRequested=false
 }
}
function setScreen(on){
 dismiss();
 section.classList.toggle('duelScreen',on);
 if(!on){screenSession++;releaseLandscape();ui.classList.remove('phone')}
 ui.classList.toggle('fit',on);
 const toggle=$('[data-a=expand]');
 if(toggle){
  toggle.textContent=on?'⛶ Свернуть':'⛶ На весь экран';
  toggle.setAttribute('aria-pressed',String(on));
 }
 if(!on&&document.fullscreenElement===section)document.exitFullscreen().catch(()=>{});
}
async function toggleScreen(){
 if(ui.classList.contains('fit'))return setScreen(false)
 const session=++screenSession
 ui.classList.toggle('phone',phone())
 setScreen(true)
 
 await landscape(session)
}
window.addEventListener('pagehide',()=>{if(ui.classList.contains('fit'))setScreen(false)})
document.addEventListener('fullscreenchange',()=>{
 if(document.fullscreenElement===section){
  nativeScreen=true;
  if(!ui.classList.contains('fit'))setScreen(false);
 }else if(nativeScreen){nativeScreen=false;setScreen(false)}
});
window.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!dialog.open&&ui.classList.contains('fit'))setScreen(false);
});
new MutationObserver(()=>{
 if(ui.classList.contains('fit')&&!section.classList.contains('active'))setScreen(false)
}).observe(section,{attributes:true,attributeFilter:['class']});
const extra=document.createElement('style')
extra.textContent=`
:host([hidden]){display:none!important}
.awardPair{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(445px,100%),1fr));gap:16px;margin:20px 0 30px}
.awardPreview{background:radial-gradient(ellipse at 15% 50%,#61452666,transparent 58%),#101822;display:grid;grid-template-columns:38% 1fr;align-items:center;gap:6%;padding:clamp(12px,2vw,26px);border:1px solid #836238;border-radius:16px}
.awardPreview .tile{width:100%;margin:auto;max-width:210px}
.awardPreview h3{margin:8px 0;font:600 clamp(20px,2vw,30px) Georgia}
.awardPreview small,.awardPreview strong{color:#ffda8b}
.awardPreview strong{display:block;margin:12px 0}
.awardPreview p{color:#c6ced8;margin:6px 0}
@media(max-width:440px){.awardPreview{grid-template-columns:44% 1fr;gap:4%}.awardPreview p{font-size:13px}.awardPreview .tile .label strong{font-size:12px}}
section.vault{display:block;width:100%;max-width:none;border-radius:16px;padding:clamp(16px,4vw,48px);background:linear-gradient(90deg,#080d16fa,#080d16a6),url(/pve/ben.webp) center 30%/cover;border:1px solid #735935}
.vault strong,.lootList small{color:#f3ce88}
.vault p{max-width:560px}
.lootList{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr));gap:12px;margin:16px 0 24px}
.lootList>div{border:1px solid #384353;background:#111b27;border-radius:12px;padding:16px}
.lootList h3{margin:8px 0}
.lootList p{color:#bdcada}
.doctorPic{position:absolute;inset:0;display:block}
.deckSources{padding:10px 14px;margin:12px 0;background:#141e2c;border:1px solid #574c39;border-radius:12px}
.deckSources h3,.deckSources p{margin:8px 0}
.tile .campaignCost{position:absolute;right:4%;top:38%;z-index:5;pointer-events:none;white-space:nowrap;color:#76d8d1;background:#081822f5;border:1px solid #347976;border-radius:6px;padding:3px 6px;font:700 clamp(11px,1vw,14px)/1.15 system-ui;box-shadow:0 2px 6px #0008}
.reserveBar .deckBudget{color:#76d8d1;font-variant-numeric:tabular-nums}
.reserveBar .deckBudget.invalid{color:#ffb6a7}
.pileGrid .targetState{display:block;color:#ffde9e;text-align:center;padding:5px 0;font-size:13px}
.pileGrid .targetState small{color:#c3dfec;display:block;font-size:12px}
.arena .pveShiftNote{position:absolute;z-index:15;top:3%;left:50%;transform:translateX(-50%);pointer-events:none;border:1px solid #599796;border-radius:6px;padding:3px 8px;max-width:90%;font:600 clamp(11px,1vw,14px)/1.2 system-ui;background:#091622ed;color:#b8f5e6;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.arena .units>div.fx-shift{outline:2px solid #75e3ef;outline-offset:-2px;border-radius:6px;box-shadow:0 0 14px #4bd4eb85}
@media(prefers-reduced-motion:no-preference){
 .arena .units>div.fx-shift{animation:pveShift .58s cubic-bezier(.15,.64,.24,1) both}
 @keyframes pveShift{0%{opacity:.27;transform:translateY(var(--shift-origin))}75%{opacity:1;transform:translateY(0)}}
}

.deckSources .line{display:flex;flex-wrap:wrap;gap:6px}
.deckSources button{max-width:100%;white-space:normal;overflow-wrap:anywhere}
.reserveBar{display:flex;flex-wrap:wrap;align-items:center;position:sticky;top:0;background:#0b111c;z-index:8;padding:10px 0}
.grid article{display:flex;flex-direction:column;gap:6px;min-width:0}
.grid article>button:last-child:not(.tile){width:100%;margin-top:auto}
.grid article.chosen .tile{outline:2px solid #deb576}
.grid article p{margin:0 0 16px}
.grid article .tile{width:100%}
.match>b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:42vw}
:host(.playing) .notice{margin:6px 0}
.handLayout+p{text-align:center}
.fit .arena .backs{position:relative;z-index:1}
.fit>.notice{display:none!important}
@media(max-width:600px){.match>b{font-size:11px}.reserveBar button{padding:7px}.reserveBar{gap:4px}}
`
root.append(extra)
const effectsSheet=document.createElement('link')
effectsSheet.rel='stylesheet';effectsSheet.href='/pve/cards/effects.css?v=11'
root.append(effectsSheet)
let priorFrame=null
document.addEventListener('musicchange',e=>{
 const button=$('[data-a=music]')
 if(!button)return
 button.innerHTML=e.detail.icon;button.title=e.detail.hint
 button.setAttribute('aria-label',e.detail.hint)
 button.setAttribute('aria-pressed',String(e.detail.enabled))
})
const linked=GrimoireField.cardLinks(cards,btn,esc,(id,source)=>
 id===67&&source>=first&&!isSummon(source)?bossForms[(g?.k??stage)===3?1:0]:id)
let trail=[];
function combatInfo(i){
 if(mode!=='Дуэль'||!g?.boards)return ''
 const side=g.boards.findIndex(a=>a.includes(i))
 if(side<0)return ''
 const a=g.boards[side],losses=[]
 if(g.magic)campaign(g).power(side,i,losses)
 else strength(i,a,g.boards[1-side],losses)
 const value=score(g).values[side][a.indexOf(i)]
 const liveRules=g.magic?.unified041?campaign(g):null
 const depleted=liveRules?.exhaustion?.(side,i)||0
 const protectedCard=combat.protectedRow(g,side,a,fieldRow(g,side,i),row,rowProtected)||!!g.magic&&!g.magic.balance613&&i===137
 const burn=protectedCard?0:g.burn[i]||0
 const hit=side===0&&penaltyTargets(g).includes(i)
 const status=g.magic?.states[side][i]
 const live=fieldRow(g,side,i)
 const carry=nextBoard(g)[side].includes(i)
 const guard=a.find(v=>combat.protectedRow(g,side,[v],live,row,rowProtected))
 return '<p class="breakdown">База '+(basePower[i]+(g.magic?.godLab043&&[106,108,114,118,120].includes(i)?1:0)+(g.magic?.balance045&&[104,108,117].includes(i)?1:0))+' · На поле '+value+(depleted?' · Истощение '+depleted:'')+' · '+marks[live]+'</p>'+
  (g.magic?.rowAura042&&[5,7,9,10,14,25,29,35,51,55,56,58,75,79,80,82,85,90,101,103,111,126,127,137,159].includes(i)&&live!==profiles[i][3]?'<p class="notice">Аура ряда отключена: карта перемещена из родного ряда.</p>':'')+(g.magic&&campaign(g).godExposed?.(side,i)?'<p class="notice">Ладрон снял иммунитет к урону. Божественная способность действует.</p>':'')+(g.magic&&divine(i)&&campaign(g).godSuppressed(side)?'<p class="notice">Божественная способность подавлена Ладроном Вердиктором.</p>':'')+GrimoireField.effects(status,{guard,carry,round:g.rounds.length+1,from:marks[profiles[i][3]],to:marks[live],
   losses,name,pve:true,fire:burn,penalty:hit&&!protectedCard?penalty(g.k,i):0,weakness:weaknessNames[g.k]})
}
function showCard(i,path=[]){
 trail=[...path.slice(-20),i]
 dismiss()
 const foe=i>=first&&!isSpell(i)&&!isSummon(i), h=card(i,foe)
 const back=path.length?btn('backCard','← '+name(path.at(-1))):''
 const sample=mode==='Награды'&&!path.length&&[63,67].includes(i)
 const finish=sample?1:pveFinish(i,foe)
 const stock=isSummon(i)?"Временное существо":sample?(earnedCards().includes(i)?'★ Золотая награда получена':'Предпросмотр золотой награды'):foe?'Колода Миллера':count(i)?'В коллекции ×'+count(i):'Пока нет в коллекции'
 dialog.innerHTML='<div class="close">'+btn('close','Закрыть ×')+'</div>'+back+
  '<div class="detail">'+tile(i,'close',false,foe,sample)+'<div><small>'+
  (finish===2?'◆ Алмазная версия · ':finish===1?'★ Золотая версия · ':'')+rarity(i)+' · '+marks[profiles[i][3]]+'</small><h2>'+esc(h[0])+
  '</h2><p>'+linked(h[3],i)+'</p><b>'+esc(talents[i])+'</b><p>'+linked(desc[i],i)+'</p>'+
  (!foe&&(mode==='Колода'||mode==='Дуэль'&&g.balance===2)&&penalty(mode==='Колода'?stage:g.k,i)?'<p class="notice">'+weaknessRules[mode==='Колода'?stage:g.k]+' Защита ряда отменяет штраф.</p>':'')+(path.length?'':combatInfo(i))+'<p>'+stock+'</p></div></div>'
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
let fromStory=false,sourceSlot=null,original=[],replacement=null
function pickDeck(index){
 const deck=index<0?data.deck:collection.slots[index]?.cards
 if(!deck||mode!=='Колода')return
 if(draft.join()!==original.join()&&!window.confirm('Заменить внесённые изменения выбранной колодой?'))return
 sourceSlot=index
 draft=deck.filter(id=>available.has(id))
 original=draft.slice()
 drawBook()
}
function savedDecks(){
 let html='<div class="deckSources"><h3>Сохранённые колоды Гримуара</h3><div class="line">'+btn('pickDeck','Выбранная',-1,false,sourceSlot===-1?'gold':'')
 collection.slots.forEach((slot,k)=>{
  if(slot)html+=btn('pickDeck',esc(slot.name)+(k===collection.activeSlot?' · активная':''),k,false,k===sourceSlot?'gold':'')
 })
 html+='</div><p>Меняй карты перед боем. Колоды Гримуара останутся без изменений.</p>'
 const base=collection.slots[sourceSlot]?.cards
 if(base){
  const missing=base.filter(id=>!draft.includes(id))
  const added=draft.filter(id=>!base.includes(id))
  if(missing.some(id=>!ids.includes(id)))html+='<p>Некоторых карт уже нет в коллекции. Замени их перед боем.</p>'
  if(missing.length)html+='<p>Вне колоды · '+missing.map(id=>!available.has(id)?'Недоступная карта':name(id)).join(', ')+'</p>'
  if(added.length)html+='<p>Добавлены · '+added.map(name).join(', ')+'</p>'
 }
 return html+'</div>'
}
function alternatives(id){
 if(!draft.includes(id))return
 const pool=ids.filter(x=>!draft.includes(x)&&!capError(draft.map(v=>v===id?x:v))).sort((a,b)=>cost(a)-cost(b))
 replacement=id
 dialog.innerHTML=btn('close','Закрыть')+'<h2>Заменить · '+name(id)+' · '+cost(id)+' ОС</h2>'+
 (pool.length?'<p>Сначала самые дешёвые карты. Варианты учитывают бюджет и лимиты твоей колоды.</p><div class="grid">'+
 pool.map(x=>'<article>'+tile(x,'replaceWith')+'<p>'+linked(desc[x],x)+'</p>'+btn('replaceWith','Взять в колоду',x,false,'gold')+'</article>').join('')+'</div>':'<p>Одной заменой уложиться в лимиты не получится. Убери несколько карт и дополни колоду заново.</p>')
 dialog.showModal()
 dialog.scrollTop=0
}
function book(edit,from=false){
 render('edit','')
 section.hidden=false
 mode=edit?'Колода':'Альбом';fromStory=from
 draft=data.deck.filter(id=>available.has(id))
 original=draft.slice()
 sourceSlot=-1
 drawBook()
}
function rewards(){
 render('edit','')
 section.hidden=false;mode='Награды';fromStory=false
 const {coins,dust}=funds()
 const preview=(i,title,condition,won)=>`<article class="awardPreview">
  ${tile(i,'goldPreview',false,false,true)}
  <div><small>★ Золотая карта</small><h3>${title}</h3>
  <p>${condition}</p><strong>${won?'✓ Получено':i===63?'Акт II':data.won+' из 4 актов'}</strong>
  ${btn('goldPreview','Рассмотреть',i)}</div></article>`
 ui.innerHTML='<div class="line reserveBar">'+btn('return','← К карте')+'<b>Заработано　◉ '+coins+'　✧ '+dust+'</b>'+btn('deck','Моя колода')+'</div>'+
  '<section class="vault"><small>Хроники Авангарда · '+data.won+' / 4</small><h2>Награды Цитадели</h2><p>За всю главу — 300 монет Ворона, 150 пыли Мардиты и две золотые карты. Награды за первую победу начисляются автоматически.</p></section>'+
  '<div class="awardPair">'+preview(63,'Октавия Мендар','Впервые победи во II акте «Последний эксперимент».',data.cleared[1])+
  preview(67,'Фулько Миллер','Пройди все четыре акта «Охотника и добычи» в любом порядке.',data.won===4)+'</div>'+
  '<h3>За первую победу</h3><div class="lootList">'+missions.map((m,i)=>'<div><small>'+['I','II','III','IV'][i]+' · '+(data.cleared[i]?'Получено':'Не пройдено')+'</small><h3>'+m[0]+'</h3>◉ '+m[3]+'　✧ '+m[4]+'</div>').join('')+'</div>'
 window.scrollTo(0,0)
}
function drawBook(){
 dismiss()
 const edit=mode==='Колода'
 const cap=edit&&capError(draft)
 let head=edit?'<h2>Колода Гримуара</h2>':'<h2>Гримуар доктора</h2><p>22 карты в альбоме, 20 в каждом бою. Акты I и II — Подложный приказ, III — Доктор, IV — Некроматон. Нажми на карту, чтобы рассмотреть её.</p>'
 const ready=edit&&valid(draft)
 const changed=edit&&JSON.stringify(data.deck)!==JSON.stringify(draft)
 const issue=cap||(!ready&&draft.length===20?'Проверь состав. Нужны 20 разных карт из доступной коллекции.':'')
 head+='<div class="line reserveBar">'+btn('return',changed?'Отменить изменения':'← Назад')+
  (edit?'<b class="deckBudget'+(cap?' invalid':'')+'" role="status">'+deckSummary(draft)+'</b>'+btn('launch',fromStory?'В бой · '+roman[stage]:'В бой · выбрать акт','',!ready,'gold')+btn('save','Выбрать для боя','',!ready):'')+
  (edit&&issue?'<p class="notice" role="status" style="flex-basis:100%;margin:0">'+esc(issue)+'</p>':'')+'</div>'
 if(edit){
  head+=savedDecks()+'<p>20 разных карт · до 100 очков снабжения (ОС) · богов '+draft.filter(divine).length+'/1 · заклинаний '+draft.filter(isSpell).length+'/4. Редкость не ограничена.</p>'
  if((cap||draft.length<20)&&!capError([]))head+=btn('fill',cap?'Подобрать состав до 100 ОС':'Дополнить до 20')
  if(draft.includes(178))head+='<p class="notice">«'+name(178)+'» действует на Предметы Миллера, пока на твоём поле есть Хуберт с активной способностью.'+(draft.includes(78)?'':' Возьми Хуберта или замени заклинание.')+'</p>'
  head+='<p>Замены действуют до обновления страницы. Чтобы изменить сохранённую колоду, открой редактор Гримуара.</p>'+riskPanel(stage,draft)
 }
 ui.innerHTML=head+(edit?marks:['Горящий архив','Ожившие предметы','Заклинания','Заговор']).map((label,r)=>{
 const pool=edit?lane([...draft,...ids.filter(v=>!draft.includes(v))],r):doctor.filter(i=>suit(i)===r)
 return '<h3>'+label+(edit?' · '+lane(draft,r).length:'')+'</h3><div class="grid">'+pool.map(i=>{
 const chosen=draft.includes(i)
 const blocked=edit&&!chosen&&(draft.length>=20?'Колода заполнена':capError([...draft,i]))
 return '<article class="'+(chosen?'chosen':'')+'">'+tile(i,edit?'study':'rival',false,!edit)+(edit?(chosen?btn('replaceCard','Заменить',i):'')+btn('change',(chosen?'✓ Убрать':blocked&&draft.length<20?esc(blocked):'+ В колоду')+(penalty(stage,i)?' · ↓'+penalty(stage,i):''),i,!!blocked,chosen?'gold':''):'<p>'+linked(desc[i],i)+'</p>')+'</article>'
 }).join('')+'</div>'
 }).join('')
}
const sharedTable=document.createElement('link')
sharedTable.rel='stylesheet'
sharedTable.href='/standalone/remaster/table.css?v=art22'
root.append(sharedTable)
const battleSkin=document.createElement('style')
battleSkin.textContent=`
:host(.rm-battle){position:fixed;inset:0;z-index:90}
.rmTable .score>strong{font-size:clamp(12px,min(1.2vw,2.1dvh),22px);white-space:normal;overflow-wrap:anywhere;line-height:1.15;text-align:center}
.rmTable>.match>b{gap:6px;max-width:none;letter-spacing:.04em}
.rmTable>.match>b:before,.rmTable>.match>b:after{display:none}
:host .rmTable>.match h2 .rmMenu{width:auto;display:inline-flex;align-items:center;gap:6px;color:#ffdd97;font-size:13px;padding:4px 8px}
.rmTable .match .rmMenu small{white-space:nowrap}
.rmTable .score .actBonus{color:#ffdc91;font-size:12px}
@media(max-width:1050px){.rmTable .match .rmMenu small{display:none}}
@media(max-width:700px){.rmTable .score>strong{font-size:10px}.rmTable .score .actBonus{display:none}.rmTable>.match>b{font-size:11px}}
`
root.append(battleSkin)
function actInfo(){
 const stat=$('.condition')
 popup('<button onclick="modal.close()">К бою</button><div class="over">Акт '+roman[g.k]+' · '+missions[g.k][0]+'</div><h2>Осложнения и усиления</h2><h3>'+stat.querySelector('strong').textContent+'</h3><p>'+stat.querySelector('b').textContent.replace(' ›','')+'</p><p>'+missionRule(g.k,g.balance===2,!!g.magic?.supply1)+'</p>'+(g.balance===2?'<h3>'+weaknessNames[g.k]+'</h3><p>'+weaknessRules[g.k]+' Защита ряда отменяет штраф.</p>':'')+(g.pressure?'<h3>Натиск Миллера · +'+pressureBonus(g)+'</h3><p>'+pressureText(g.k,!!g.magic?.supply1,g.pressureVersion??1)+'</p>':'')+'<p>'+supportText(g.k,data.deck,g.support)+'</p>')
}
const sharedBoard=createMarditaBoard({section,ui,dialog,dismiss,show:html=>popup(html),btn,marks,mineSide:()=>0,getFaces:()=>faces,getFace:()=>face,getBattle:()=>bot,s,campaign:{
 conditions:actInfo,portrait:(foe,state)=>foe?(['/pve/archive.webp','/pve/experiment.webp'][state.k]??'/pve/cards/backup/67.jpg'):card(0)[2]||'/pve/ben.webp'
}})
function draw(){
 const combatBefore=window.MarditaCombatFX?.capture(ui);
 const hunt=GrimoireField.huntBefore(ui)
 clearAim();cancelHandDrag();dismiss()
 const offset=$('.hand')?.scrollLeft||0
 if(previous!==g){priorFrame=null;previous=g;serial++;previousField.clear();previousHand=''}
 mode='Дуэль';section.hidden=false
 choice=g.selected
 busy=!!(g.side||g.pause||g.choice)
 const state=s.battle=bot={...g,bot:true,id:serial,step:g.turn,a:1,b:-1,level:'doctor',turn:busy?-1:1,hand:g.hands[0],foe:g.hands[1],wa:g.wins[0],wb:g.wins[1],reserve:g.stocks[0].length,tactical:true,rounds:g.rounds.map(([a,b])=>({a,b,shared:a===b}))}
 ui.innerHTML=battlefield(state)
 sharedBoard.render()
 const condition=$('.condition')
 const trigger=$('.rmMenu')
 trigger.title=condition.getAttribute('aria-label').replace('. Открыть журнал','')
 const caption=document.createElement('small')
 caption.textContent=condition.querySelector('strong').textContent+' · Эффекты'
 trigger.append(caption)
 $('.rmMe>strong').textContent=collection.face?.name||'Ты'
 const bonuses=score(state).bonus
 for(const [i,bar] of [$('.rmMe'),$('.rmEnemy')].entries()){
   const info=bar.querySelector(':scope>small')
   info.textContent=state.pass[i]?'Пас':'В руке · '+state.hands[i].length
   if(bonuses[i])bar.insertAdjacentHTML('beforeend','<small class="actBonus">Бонус +'+bonuses[i]+'</small>')
 }
 const frame=fieldState(g)
 music.refresh()
 markField(ui,g,priorFrame,frame)
 window.MarditaCombatFX?.campaign(ui,priorFrame,frame,g,combatBefore,serial)
 priorFrame=frame
 if(ui.classList.contains('fit'))setScreen(true)
 $('.hand').scrollLeft=offset
 entrances()
 GrimoireField.huntAfter(ui,hunt,state,0,true)
 MarditaMutantFX.update(ui,state,0,row,true)
}
function hide(){
 window.MarditaCombatFX?.cancel(ui)
 MarditaMutantFX.update(ui,null,0,row,true)
 clearAim();cancelHandDrag();dismiss()
 if(ui.classList.contains('fit'))setScreen(false)
 section.hidden=true;section.classList.remove('playing','rm-battle');ui.classList.remove('rmTable');ui.replaceChildren()
}
function launchDraft(){
 if(!valid(draft)||sending)return
 const selected=draft.slice()
 function playAct(k){
  if(sending||!valid(selected)||!missions[k])return
  if(snapshot.state&&!snapshot.state.done&&!window.confirm('Новый бой заменит незавершённый. Начать заново?'))return
  if(modal.open)modal.close()
  stage=k
  data.deck=selected
  if(sourceSlot>=0)data.slot=sourceSlot
  begin()
 }
 if(fromStory)return playAct(stage)
 popup('<h2>Выбери акт</h2><div class="actions">'+missions.map((m,k)=>'<button data-act="'+k+'">'+roman[k]+' · '+esc(m[0])+'</button>').join('')+'<button onclick="modal.close()">Назад</button></div>')
 for(const b of modal.querySelectorAll('[data-act]'))b.onclick=()=>playAct(Number(b.dataset.act))
}
root.addEventListener('click',e=>{
 const el=e.target.closest('[data-a]')
 if(!el||el.disabled)return
 if(sending)return
 const i=Number(el.dataset.x)
 switch(el.dataset.a){
 case 'inspectBotBack':
  dismiss()
  dialog.innerHTML='<div class="close">'+btn('close','Закрыть ×')+'</div>'+GrimoireField.inspectBotBack('doctor')
  dialog.showModal();dialog.scrollTop=0;break
 case 'stock':case 'discard':viewPile(el.dataset.a==='stock');break
 case 'cancelAim':resetChoice();break
 case 'quiet':case 'strike':
  if(aiming?.i===i){clearAim();g.selected=null;sendTurn('play',i,el.dataset.a==='quiet'?'skipDamage':null)}
  break
 case 'jayraReturn':
  if(g.hands[0].includes(24)&&campaign(g).options(0,24).includes(i)){dialog.close();g.selected=null;sendTurn('play',24,i)}
  break
 case 'returnUnit':
  if(g.hands[0].includes(183)&&campaign(g).options(0,183).includes(i)){
   dialog.close();g.selected=null;sendTurn('play',183,i)
  }
  break
 case 'close':dialog.close();break
 case 'related':showCard(i,dialog.open?trail:[]);break
 case 'backCard':if(trail.length>1)showCard(trail.at(-2),trail.slice(0,-2));break
 case 'expand':sharedBoard.expand();break
 case 'stop':home();break
 case 'music':audioToggle();break
 case 'during':journal();break
 case 'pass':confirmPass();break
 case 'choose':select(i);break
 case 'swap':dialog.close();sendTurn('swap',i);break
 case 'play':action(i);break
 case 'deck':book(true);break
 case 'goldPreview':showCard(i);break
 case 'return':fromStory?story(stage):map();break
 case 'fill':{
  const fit=completeCampaignDeck(draft)
  if(!valid(fit))break
  const dropped=draft.filter(x=>!fit.includes(x))
  if(dropped.length&&!window.confirm('Заменить карты в составе на этот бой?\n'+dropped.map(x=>card(x)[0]).join(', ')))break
  draft=fit;drawBook();break
 }
 case 'pickDeck':pickDeck(i);break
 case 'replaceCard':alternatives(i);break
 case 'replaceWith':{
  if(!draft.includes(replacement)||!ids.includes(i)||draft.includes(i))break
  const proposed=draft.map(x=>x===replacement?i:x)
  if(capError(proposed))break
  draft=proposed;replacement=null;dialog.close();drawBook();break
 }
 case 'change':
  if(draft.includes(i))draft=draft.filter(v=>i!==v)
  else if(ids.includes(i)&&!capError([...draft,i]))draft.push(i)
  drawBook();break
 case 'launch':launchDraft();break
 case 'save':
  if(valid(draft)){
   data.deck=draft.slice()
   if(sourceSlot>=0)data.slot=sourceSlot
   fromStory?story(stage):map()
  }
  break
 default:showCard(i)
 }
})
root.addEventListener('error',e=>{
 const el=e.target;if(el.tagName!=='IMG')return;
 const hero=el.closest('.bannerHero');
 if(hero){
  const next=Number(el.dataset.attempt||0)+1;
  const url=heroArt(hero.dataset.side==='foe'?s.battle?.rivalFace:faces[face])[next];
  if(!url){el.remove();return}
  el.dataset.attempt=String(next);el.src=url;
 }else if(!el.dataset.fallback){
  const id=Number(el.closest('.tile')?.dataset.x)
  if(!el.src.includes('/pve/cards/backup/')&&allIds.includes(id)){
   el.dataset.fallback='local';el.src='/pve/cards/backup/'+id+'.jpg'
  }else{el.dataset.fallback='crest';el.src=cards[0][2]}
 }else if(el.dataset.fallback==='local'){
  el.dataset.fallback='crest';el.src=cards[0][2]
 }
},true);
function cast(i){
 const el=GrimoireField.cast(i,true,tile,dialog,root)
 setTimeout(()=>el.remove(),GrimoireField.timing.castDuration)
}
return {draw,hide,book,rewards,target,cast,inspecting:()=>dialog.open}
})()
