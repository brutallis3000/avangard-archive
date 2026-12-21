// Shared arena, score rails, opponent hand, player hand and piles for all modes.
const GrimoireField=(()=>{
function powerState(value,base){
 return !Number.isFinite(base)||!Number.isFinite(value)?'equal':value<base?'loss':value>base?'gain':'equal';
}
function powerBadge(value,base){
 const state=powerState(value,base);
 const title=Number.isFinite(base)?'Базовая сила: '+base+' · Текущая: '+value:'Текущая сила: '+value;
 return '<b class="boardPower power-'+state+'" title="'+title+'">'+value+'</b>';
}
function copyBoardPower(el,copy){
 const source=el.closest('.units')&&el.parentElement.querySelector(':scope > .boardPower'),target=copy.querySelector('.power');
 if(source&&target){
  target.textContent=source.textContent;
  for(const name of ['power-loss','power-gain','power-equal'])target.classList.toggle(name,source.classList.contains(name));
  target.title=source.title;
 }
}
function style(rarityFrameStyle){
 rarityFrameStyle.textContent+=`
:host .units>div>b.boardPower.power-loss,:host .tile .power.power-loss{color:#e59a96!important;text-shadow:0 1px 2px #16090b}
:host .units>div>b.boardPower.power-gain,:host .tile .power.power-gain{color:#a7d6a5!important;text-shadow:0 1px 2px #0b1c12}
:host .finder.deckFinder{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
:host .finder.deckFinder>input{flex:1 1 240px;min-width:0}
:host .finder.deckFinder>select{flex:1 1 130px;min-width:0;max-width:100%}
:host .finder.deckFinder>button{flex:0 0 auto;max-width:100%}
@media(max-width:600px){
 :host .finder.deckFinder{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
 :host .finder.deckFinder>input,:host .finder.deckFinder>button{grid-column:1/-1;width:100%;min-width:0}
 :host .finder.deckFinder>select{width:100%;min-width:0}
}
`;

rarityFrameStyle.textContent+=`:host button.tile[data-side]:is([data-rarity=legend],[data-rarity=god]):not(.readyTarget,.floatingCard,.locked){
 border:2px solid #ffdc84;box-shadow:0 0 0 1px #ffefbd,0 0 9px 2px #ffa822ab
}
:host button.tile[data-side][data-rarity=god]:not(.readyTarget,.floatingCard,.locked){
 --tone:#ff980a;--rm-metal:#ffad09;--rm-shadow:#9a3700;--rm-spark:#fff4af;
 border-color:#ffac14;box-shadow:0 0 0 1px #fff3ac,0 0 5px 2px #ff9200,0 0 16px 3px #ff6200ad
}
:host .tile .divineTrim{
 position:absolute;inset:0;pointer-events:none;z-index:4;border-radius:inherit;
 box-shadow:inset 0 0 8px #ffe387aa;background:linear-gradient(115deg,transparent 39%,#ffea9c55 49%,transparent 59%) 110% 0/320% 100% no-repeat
}
:host .tile[data-rarity=god] .divineTrim{
 border:3px double #ffce52;box-shadow:inset 0 0 10px 2px #ff7400bd;
 background-image:linear-gradient(115deg,transparent 39%,#ffad1144 45%,#fff5ad80 49%,transparent 59%)
}
@keyframes pantheonLight{0%,30%{background-position:110% 0}80%,100%{background-position:-10% 0}}
@media(prefers-reduced-motion:no-preference){
 :host :is(.units,.hand,.detail,.packFront) .divineTrim{animation:pantheonLight 4s ease-in-out infinite}
}
`
rarityFrameStyle.textContent+=`
:host :is(.arena,.hand) .tile,:host :is(.arena,.hand) .tile *,:host .ruleBack{ -webkit-touch-callout:none!important;-webkit-user-select:none!important;user-select:none!important }
:host :is(.arena,.hand) .tile img{pointer-events:none!important;-webkit-user-drag:none!important}
:host .arena .rank.guarded{
 outline:1px solid #78e6e5a8;outline-offset:-2px;
 box-shadow:inset 0 0 16px #27b4c638,inset 0 2px #a9fbfb88,inset 0 -2px #67d7ed88
}
:host .arena .rank.guarded>small .rankGuard{
 display:inline-flex;align-items:center;gap:3px;color:#b8f9ff;text-shadow:0 1px 3px #001821;
 font-weight:bold;white-space:nowrap;line-height:1.15
}
.rankGuard:before{content:'';display:inline-block;width:.92em;height:1.08em;
 background:linear-gradient(100deg,#e1ffff 45%,#60d5de 50%,#23889d);
 clip-path:polygon(50% 0,98% 17%,89% 68%,50% 100%,11% 68%,2% 17%)}
@media(prefers-reduced-motion:no-preference){
 .rank.guardRise{position:relative}
 .rank.guardRise:after{content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;
 background:linear-gradient(105deg,transparent 36%,#95ffff55 47%,#d1ffffaa 50%,#95ffff55 53%,transparent 64%) 120% 0/300% 100% no-repeat;
 animation:guardSweep .86s ease-out .33s both}
 @keyframes guardSweep{from{background-position:120% 0;opacity:0}25%{opacity:.9}to{background-position:-20% 0;opacity:0}}
 .guarded .rankGuard:before{animation:breathGuard 2.6s ease-in-out infinite alternate}
 @keyframes breathGuard{from{opacity:.64}to{opacity:1}}
}
.liveEffects{margin:12px 0;text-align:left;min-width:0}
.liveEffects>small{display:block;color:#e3c696;font:600 12px system-ui;margin-bottom:6px}
.liveEffects details.liveEffect{margin:5px 0;padding:0;overflow:hidden;border:1px solid #79dbd76b;
 border-radius:8px;color:#b7f4ed;background:#0d252bc9;font:14px/1.4 system-ui}
.liveEffects details.harm{color:#ffc7a6;background:#301c22d9;border-color:#eb956066}
.liveEffects details summary{display:flex;align-items:center;justify-content:space-between;cursor:pointer;
 list-style:none;padding:9px 12px;min-height:40px;line-height:1.3;font-weight:600;color:inherit}
.liveEffects summary::-webkit-details-marker{display:none}
.liveEffects summary:after{content:'＋';margin-left:8px}
.liveEffects details[open] summary:after{content:'−'}
.liveEffects details>div{padding:0 12px 12px;color:#f5ebd8;overflow-wrap:anywhere}
:host .enlarge:has(>.ruleBack){
 display:block;width:min(254px,calc(100vw - 20px));pointer-events:none
}
.ruleBack{
 box-sizing:border-box;display:grid;place-items:center;position:relative;
 min-height:min(320px,64dvh);padding:36px 24px;border:1px solid #d5ac71;border-radius:14px;
 color:#fff1d6;text-align:center;text-wrap:pretty;overflow-wrap:anywhere;
 font:18px/1.38 Georgia,serif;background:radial-gradient(ellipse at center,#252034,#110f1c 85%);
 box-shadow:inset 0 0 0 5px #15111e,inset 0 0 0 6px #947245,0 6px 26px #0009
}
.ruleBack:before,.ruleBack:after{
 content:"─  ✦  ─";position:absolute;color:#d9b677;font-size:14px;top:10px
}
.ruleBack:after{top:auto;bottom:10px}
@media(max-height:460px){
 :host .enlarge:has(>.ruleBack){width:min(330px,calc(100vw - 20px))}
 .ruleBack{font-size:15px;line-height:1.26;padding:29px 20px}
}
@media(prefers-reduced-motion:no-preference){
 .ruleBack{animation:readRule .14s ease-out}
 @keyframes readRule{from{opacity:0;transform:perspective(700px) rotateY(-26deg)}}
}
`

rarityFrameStyle.textContent+=`\n/* Equal gutters keep each formation on the arena centreline. */
.arena .rank,.fit .arena .rank{--rail:clamp(74px,8vw,125px);grid-template-columns:var(--rail) minmax(0,1fr) var(--rail)}
@media(max-width:680px){.arena .rank,.fit .arena .rank{--rail:clamp(52px,12vw,70px)}}
.arena .rank .units{justify-content:safe center}
.arena .units .label,.forecast>div:first-child,.hand+p,.detail.battleDetail>div{text-align:center}
.fit .forecast>div:first-child{flex:1 1 auto}
@media(min-width:760px){
 .fit:has(>.arena)>.forecast{display:grid;grid-template-rows:minmax(0,1fr);grid-template-columns:var(--side) minmax(0,1fr) var(--side);--side:clamp(245px,27%,425px);gap:0}
 .fit:has(>.arena)>.forecast>div:first-child{grid-column:2;max-height:100%;overflow:auto}
 .fit:has(>.arena)>.forecast>div:first-child button{float:none}
 @media(min-height:651px){.fit:has(>.arena)>.forecast>div:first-child{white-space:normal}}
 .fit:has(>.arena)>.forecast strong span{display:none}
 @media(min-width:1500px){.fit:has(>.arena)>.forecast strong span{display:inline}}
 .fit:has(>.arena)>.forecast>.line{grid-column:3;justify-self:end;max-width:100%;flex-wrap:nowrap;justify-content:flex-end}
}`;
rarityFrameStyle.textContent+=`
.tile[data-rarity="arcane"]{border:2px solid #45dad2!important;box-shadow:0 0 10px #19e7cf44!important}
.tile[data-rarity="arcane"] .art{background-image:url('/cards/spells.webp');background-size:400% 300%}
.rarity.arcane,.magicStatus{color:#86fff3;background:#102e36;border-radius:6px;padding:2px 6px}
.magicGift{padding:10px 14px;background:#102f34;border:1px solid #357f80;border-radius:14px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.magicPick{display:grid;gap:8px;max-height:62vh;overflow:auto}.magicPick button{text-align:left;padding:12px}
.units>div{position:relative}.units .magicStatus{position:absolute;top:1px;left:1px;z-index:5;font-size:10px;pointer-events:none}
`;
rarityFrameStyle.textContent+=`
:host .arena{--card:clamp(94px,8vw,118px)}
@media(max-width:680px){:host .arena{--card:74px}}
:host .fit .arena .units>div{width:69cqh}
:host .fit .arena .units .tile{aspect-ratio:1/1.39}
:host .arena .units .magicStatus{left:auto;top:auto;bottom:2px;right:2px}
:host .arena.targetMode .units .tile{cursor:not-allowed;opacity:.63}
:host .arena.targetMode .units button.tile.readyTarget{cursor:crosshair;outline:2px solid #ffdc8a;outline-offset:-2px;box-shadow:0 0 11px #ffb53bca;opacity:1}
:host .arena.targetMode .units button.tile.readyTarget:hover{outline:3px solid #fff4d7;filter:brightness(1.25)}
:host .arena .stagedUnit button.tile{cursor:grab;outline:2px dashed #88efea;outline-offset:-3px;touch-action:none;opacity:1}
.stagedUnit{touch-action:none;user-select:none}
.hand .inTransit{display:none}
.arrowCount{position:absolute;right:2px;top:24%;background:#351a53;color:#f5dcff;border:1px solid #d5a5ff;border-radius:8px;padding:2px 4px;pointer-events:none;z-index:6;font:bold 12px system-ui}
:host .forecast .arrowHint{color:#ebcfff;font-size:13px}
:host .fit.phone .forecast .arrowHint{font-size:10px}
.arena [data-drop-row].aim{cursor:pointer;box-shadow:inset 0 0 0 2px #dbbd78}
.pileGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:10px}
.line.palm .pileBar{display:flex;gap:4px;flex-shrink:0}
:host .palm .pileBar button{white-space:nowrap;padding:5px 8px;border-color:#96774c;color:#ffe1a4;font-size:12px}
@media(max-width:720px){
 .palm{flex-wrap:wrap}
 .palm .pileBar{order:4}
 .fit .palm .pileBar{order:0}
 .fit .palm>small,.fit .palm>b{display:none}
 :host .fit .palm .pileBar button{padding:3px 4px;font-size:10px}
}
`;
rarityFrameStyle.textContent+=`
:host .arena .units>div>b{z-index:8;background:#080e18;color:#ffe4a9}
.wardGlass,.effectRail{position:absolute;pointer-events:none;z-index:6}
.wardGlass{inset:0;border-radius:9px;border:2px solid #86eaff;background:linear-gradient(125deg,#bffaff3b,transparent 42%,#2183f22b);box-shadow:0 0 7px #449eff99,inset 0 0 9px #26beffbd}
.wardGlass>span{display:grid;place-items:center;position:absolute;top:2%;right:2%;width:21px;height:24px;padding-bottom:3px;box-sizing:border-box;clip-path:polygon(50% 0,100% 14%,92% 70%,50% 100%,8% 70%,0 14%);background:linear-gradient(150deg,#97faff,#3cb2f3);color:#06162a;font:900 14px system-ui}
.effectRail{right:1px;bottom:2px;display:flex;gap:1px;justify-content:center;max-width:100%;border-radius:5px;background:#0b1528f5;color:#b9f4ff;font:bold 12px/16px system-ui}
.effectRail span{width:15px;text-align:center}
:host .arena .units>div:has(.wardGlass) .rarity{display:none}
:host .fit .arena .units>div{container-type:inline-size}
.fit .wardGlass>span{width:min(38cqw,20px);height:min(43cqw,23px);font-size:min(30cqw,13px);padding-bottom:1px}
.fit .effectRail{gap:0;font-size:min(21cqw,12px);line-height:1.15}
.fit .effectRail span{width:min(23cqw,14px)}
:host .fit .arena .units>div:has(.wardGlass)>b{min-width:0;padding:0 1px;font-size:min(24cqw,16px);max-width:49%;box-sizing:border-box}
:host .palm .pileBar{display:flex;gap:6px;order:0}
:host .palm .pileBar button{background:linear-gradient(#19374a,#102336);border:1px solid #5f9fbd;border-radius:9px;color:#dcf7ff;font-weight:650;padding:7px 10px}
:host .palm .pileBar button+button{background:linear-gradient(#342b36,#1c1822);color:#edd9cb;border-color:#967764}
.pileBar strong{display:inline-block;color:white;font-variant-numeric:tabular-nums}
:host .palm .pileBar button:hover{border-color:#ffe8b0}
:host .palm .pileBar button:before{content:'▤';margin-right:5px}
:host .palm .pileBar button+button:before{content:'♧'}
:host .palm{align-items:center}
:host .fit .palm .pileBar button{padding:3px 6px}
:host .fit .palm>small{display:none}
:host .fit:has(>.arena)>.forecast.prepPanel,.prepPanel{display:flex;justify-content:center;align-items:center;gap:10px;color:#ffe1a3;background:#132335;border:1px solid #8e774d;border-radius:10px}
.hand>div.exchange{position:relative}
.hand>div.exchange .tile{outline:2px solid #ffcf77;outline-offset:-3px;filter:brightness(.7)}
.hand>div.exchange:after{content:'↻';position:absolute;left:50%;top:40%;translate:-50% -50%;width:1.5em;height:1.5em;display:grid;place-items:center;border-radius:50%;background:#221706ed;color:#ffdb8d;font:bold clamp(14px,2vw,24px) system-ui;pointer-events:none}
@media(max-width:740px){
 :host :not(.fit)>.palm{display:grid;grid-template-columns:1fr auto;gap:6px}
 :host :not(.fit)>.palm>span[role=status]{grid-column:1/-1;grid-row:1}
 :host :not(.fit)>.palm>b{display:none}
 :host :not(.fit)>.palm>small{grid-column:1/-1;grid-row:3}
 :host :not(.fit)>.palm .pileBar button{min-height:36px;padding:5px 8px}
 :host .fit .palm .pileBar button:before{display:none}
 :host .fit .palm .pileBar button{padding:2px 4px}
 :host .fit .palm>b{display:none}
}
`;
rarityFrameStyle.textContent+=`
:host div:not(.fit)>.arena.preparing .rank,:host div:not(.fit)>.arena.preparing .divide{display:none}
.arena.preparing .backs{opacity:.7}
:host .prepPanel{padding:7px;flex-wrap:wrap}
:host .fit .prepPanel{padding:0 4px;flex-wrap:nowrap}
/* Short landscape tables and the phone's rotated fullscreen fallback. */
@media (orientation:landscape) and (max-height:520px), (orientation:portrait) and (max-width:520px){
 :host .fit:has(>.arena){
  grid-template-rows:28px minmax(0,1fr) 25px 18% 29px
 }
 :host .fit>.arena:has(.rank){
  grid-template-rows:clamp(23px,7vmin,32px) repeat(3,minmax(0,1fr)) 2px repeat(3,minmax(0,1fr)) clamp(21px,6vmin,28px)
 }
 :host .fit .arena .score{grid-template-columns:minmax(0,1fr) auto max-content;gap:8px;white-space:nowrap;line-height:1}
 :host .fit .arena .score>b{display:flex;align-items:center;justify-content:end;gap:4px;min-width:28px;font-size:15px;line-height:1}
 :host .fit .arena .score>strong{max-width:26vmax;overflow:hidden;text-overflow:ellipsis}
 :host .fit .arena .rank{--rail:clamp(66px,10vmax,90px);padding:0 6px;gap:2px}
 :host .fit .arena .rank>b{font-size:14px}
 :host .fit .arena .rank>small{font-size:10px;line-height:1.04}
 :host .fit .arena .units{gap:4px;padding:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
 :host .fit .arena .units>div{
  flex:0 1 176px;min-width:64px;height:calc(100% - 2px);position:relative
 }
 :host .fit .arena .units button.tile{
  width:100%;height:100%;aspect-ratio:auto;display:flex;align-items:center;
  padding:0;border-width:1px;border-radius:6px;background:#101823;box-shadow:none
 }
 :host .fit .arena .units .tile .art{
  position:relative;inset:auto;flex:none;width:auto;height:100%;aspect-ratio:1;z-index:0;overflow:hidden
 }
 :host .fit .arena .units .tile .label{
  position:static;height:auto;display:block;min-width:0;flex:1;padding:0 25px 0 4px;background:none;text-align:left
 }
 :host .fit .arena .units .tile .label strong{
  display:block;font:600 11px/1.1 system-ui;text-overflow:ellipsis;white-space:nowrap;overflow:hidden
 }
 :host .fit .arena .units .tile :is(.label em,.label small,.mark,.power,.commandSeal,.heroCrest){display:none}
 :host .fit .arena .units>div>b, :host .fit .arena .units>div:has(.wardGlass)>b{
  inset:1px 1px 1px auto;display:grid;place-items:center;min-width:22px;max-width:none;
  padding:0 1px;font:bold 15px/1 Georgia;color:#ffdea0;background:#080e18;border:0;border-left:1px solid #86724e;border-radius:0 5px 5px 0
 }
 :host .fit .arena .units .wardGlass>span{right:auto;left:1px;top:0;width:16px;height:18px;font-size:11px}
 :host .fit .arena .units .effectRail{right:25px;top:50%;bottom:auto;transform:translateY(-50%)}
 :host .fit .arena .units>div:has(.effectRail) .label{padding-right:42px}
 :host .fit .arena .units>div:has(.effectRail span:nth-child(2)) .label{padding-right:80px}
 :host .fit .arena .units .tile .label:before{display:none}
 :host .fit .arena .units>div:has(.effectRail){min-width:108px}
 :host .fit .arena .units .arrowCount{right:25px;top:1px}
 :host .fit .arena .units>div:has(.arrowCount) .label{padding-right:49px}
 @container (width < 100px){
  :host .fit .arena .units .tile .label{display:none}
  :host .fit .arena .units .tile .art{width:calc(100% - 23px)}
 }
}

:host .fit .palm .pileBar{align-items:center}
`;
}
function pileDocks(g,piles){
 if(!g.tactical||g.done)return ''
 const discard=piles(g).flat().length,stock=g.reserve||0
 return `<button class="pileDock discardDock" data-a="discard" aria-label="Открыть сброс, карт: ${discard}">
  <span class="pileStack" aria-hidden="true"><i></i><i></i><i></i></span><b>Сброс</b><strong>${discard}</strong><small>Рассмотреть</small>
 </button><button class="pileDock stockDock" data-a="stock" aria-label="Открыть добор, карт: ${stock}">
  <span class="pileStack" aria-hidden="true"><i></i><i></i><i></i></span><b>Добор</b><strong>${stock}</strong><small>Рассмотреть</small>
 </button>`
}
// Inputs are the current board projection. Card labels supplied by the UI are escaped.
function guardWaves(ui,match,previous,visible){
 ui.querySelectorAll('.rank').forEach((line,j)=>{
  if(!line.classList.contains('guarded'))return
  const key=match+'-guard-'+j
  visible.add(key)
  if(previous.has(key)||reduced())return
  line.classList.add('guardRise')
 })
}
function effects(o={},ctx={}){
 const {guard,carry,round,from,to,losses=[],name,pve,fire,penalty,weakness}=ctx
 const rows=[]
 function add(label,text,bad=false){
  rows.push('<details class="liveEffect'+(bad?' harm':'')+'"><summary>'+label+'</summary><div>'+text+'</div></details>')
 }
 if(guard!=null)add('Защита ряда','Источник · '+name(guard)+'. Враги не могут снизить силу карт этого ряда своими постоянными эффектами.'+(pve?' Защита также отменяет штраф акта и потери от пожара.':'')+' Прямой урон, в том числе от «Огненного шара», проходит. Его поглощает личный щит.')
 if(o.concentrationBuff)add('Благословение · +'+o.concentrationBuff,'Действует, пока союзник сохраняет концентрацию, до конца раунда.')
 if(o.concentrationDebuff)add('Порча · '+o.concentrationDebuff,'Действует, пока противник сохраняет концентрацию. Защита ряда блокирует ослабление.',true)
 if(o.agathys&&o.shield>0)add('Доспех Агатиса','Пока щит поглощает прямой удар существа, наносит атакующему 4 ответного урона.')
 if(o.shield>0)add('Щит · '+o.shield,'Поглощает урон по этой карте. Каждое заблокированное очко урона расходует одно очко щита. Остаток урона снижает силу.')
 if(carry)add('Переход в следующий раунд','Сейчас эта карта перейдёт в следующий раунд, если останется на столе и сохранит щит. Переходит только одна карта на сторону. При переходе щит исчезает, полученный урон сохраняется.')
 if(o.ward)add('Защита от гибели','Когда сила упадёт до нуля, карта один раз останется на поле с 1 силой. После этого защита исчезнет.')
 if(o.fragile)add('Хрупкость','Следующее попадание, которое пробьёт щит, нанесёт ещё 2 урона и снимет хрупкость. Полностью поглощённый удар её не расходует.',true)
 if(o.mute)add('Подавление','Собственная способность карты отключена. Если она защищала ряд, эта защита больше не действует.',true)
 if(o.strip)add('Рассеивание','Усиления сняты. Сила от способностей больше не может превысить базовую. Уже полученный урон остаётся.',true)
 if(o.d>0)add('Урон · −'+o.d,'Уже полученный урон снижает силу карты. Новый щит не лечит этот урон.',true)
 if(o.plus)add((o.plus>0?'Усиление · +':'Изменение силы · ')+o.plus,'Суммарная прямая поправка к силе карты после применения эффектов.',o.plus<0)
 if(o.shieldBoost&&o.boostRound===round&&!o.strip)add('Бонус щита · +'+o.shieldBoost,'Карта получила дополнительную силу до конца раунда благодаря наложению щита.')
 if(o.spellBoost&&o.spellRound===round&&!o.strip)add('Бонус магии · +'+o.spellBoost,'Магический эффект усилил карту до конца раунда.')
 if(from&&to&&from!==to)add('Перемещение',from+' → '+to+'. Эффекты ряда теперь зависят от нового положения карты.')
 for(const [id,n] of losses)add('Ослабление · −'+n,'Источник · '+name(id)+'. Пока действует способность этой карты, сила снижена на '+n+'.',true)
 if(fire)add('Пожар · −'+fire,'Огонь снижает силу на '+fire+'. Защита ряда отменяет этот штраф.',true)
 if(penalty)add(weakness+' · −'+penalty,'Осложнение акта снижает силу этой карты на '+penalty+'. Защита ряда отменяет штраф.',true)
 return rows.length?'<section class="liveEffects"><small>Эффекты на карте</small>'+rows.join('')+'</section>':''
}
function hint(text,html){
 const box=document.createElement('template')
 box.innerHTML=html
 const labels=Array.from(box.content.querySelectorAll('.liveEffect summary'),e=>e.textContent)
 return labels.length?text+'\n\n'+labels.join(' · ')+'\nКоснись карты, чтобы узнать об эффектах.':text
}
function unitEffects(o,carry=false){
 const fx=[[o.concentrationBuff,'✧','Благословение'],[o.concentrationDebuff,'◈','Порча'],[o.agathys&&o.shield,'❆','Доспех Агатиса'],[carry,'↻','Останется в следующем раунде, если сохранит щит'],[o.ward,'✦','Защита от смерти'],[o.fragile,'❄','Хрупкость'],[o.mute,'×','Без способности'],[o.strip,'↓','Рассеивание']].filter(v=>v[0])
 const shield=o.shield?'<span class="wardGlass" aria-label="Щит '+o.shield+'"><span>'+o.shield+'</span></span>':''
 return shield+(fx.length?'<span class="effectRail" aria-label="'+fx.map(e=>e[2]).join(', ')+'">'+fx.map(e=>'<span>'+e[1]+'</span>').join('')+'</span>':'')
}

// Only the public count and cosmetic appear in the hidden hand.
const designs={
 raven:['Печать Ворона','/cards/raven-back.svg'],
 flock:['Печать Ворона','/cards/raven-back.svg'],
 doctor:['Эликсир Миллера','/cards/miller-back.svg']
}
function hiddenHand(count,label,sleeve,action,index){
 if(!(count>0))return ''
 return `<button type="button" class="foeHand" data-a="${action}" data-x="${index}" style="--held:${count}" aria-label="Рассмотреть рубашку соперника · ${label}" title="Рассмотреть рубашку">${sleeve.repeat(count)}</button>`
}
function botBack(level,zoom=false){
 const [label,url]=designs[level]
 return `<i class="regaliaSleeve ${zoom?'':'foeSleeve'}" role="img" aria-label="${label}" style="background-image:url('${url}');background-size:100% 100%"></i>`
}
function botHand(level,count){
 return hiddenHand(count,designs[level][0],botBack(level),'inspectBotBack',level)
}
function inspectBotBack(level){
 return `<div class="artFocus"><h2>${designs[level][0]}</h2>${botBack(level,true)}</div>`
}
function render({g,header,line,m,foe,sizes,peek,tile,backs,advantage,delta,myTurn,btn,piles,chosen,marked=[]}){
 return `<div class="arena ${g.preparing?'preparing':''}">${header(foe)}<div class="backs" role="group" aria-label="Карт в руке соперника · ${sizes[foe]}">${peek.map(i=>tile(i,i===0?'neutral':'rival',false,true)).join('')}${backs??botHand(g.level,sizes[foe]-peek.length)}</div>${[2,1,0].map(r=>line(foe,r)).join('')}<div class="divide">◆</div>${[0,1,2].map(r=>line(m,r)).join('')}${header(m)}</div>
 ${g.done?'':`<div class="line palm"><b>Рука · ${g.hand.length}</b>${advantage}<small>${delta===0?'Поровну':delta>0?'У тебя +'+delta:'У соперника +'+(-delta)}${g.tactical?'':' · Правила прежней партии'}${g.pass[m]?' · Пас':g.swaps?' · Замен · '+g.swaps:''}</small>${g.preparing?'':btn('pass','Пас','',!myTurn)}</div>
 <div class="handLayout">${pileDocks(g,piles)}<div class="hand">${g.hand.map(v=>`<div class="${g.preparing&&marked.includes(v)?'exchange':v===chosen?'picked':''}">${tile(v,'choose')}</div>`).join('')}</div></div>
 `}`
}
function cast(id,mine,tile,dialog,root){
 const el=document.createElement('div')
 el.className='spellCast'
 el.style.animationDuration=timing.castDuration+'ms'
 el.setAttribute('role','status')
 el.innerHTML='<b>'+(mine?'Твоё заклинание':'Заклинание соперника')+'</b>'+tile(id,'cast',false,!mine)
 el.querySelector('button').inert=true
 ;(dialog.open?dialog:root).append(el)
 return el
}
// Keep the real tile in place for targeting, dragging and swaps.
function rulePreview(preview,el,text){
 const face=document.createElement('div')
 face.className='ruleBack'
 face.textContent=text
 preview.replaceChildren(face)
 for(let size=parseFloat(getComputedStyle(face).fontSize);face.offsetHeight>innerHeight-20&&size>12;){
  face.style.fontSize=--size+'px'
 }
 const r=preview.anchor=el.getBoundingClientRect(),w=preview.offsetWidth,h=preview.offsetHeight
 const clamp=(v,max)=>Math.max(8,Math.min(v,max-8))
 let x=r.left+(r.width-w)/2,y=r.top+(r.height-h)/2
 if(el.closest('.hand')&&r.top>=h+18)y=r.top-h-10
 else if(r.right+w+18<=innerWidth)x=r.right+10
 else if(r.left>=w+18)x=r.left-w-10
 else y=r.top>innerHeight-r.bottom?r.top-h-10:r.bottom+10
 preview.style.left=clamp(x,innerWidth-w)+'px'
 preview.style.top=clamp(y,innerHeight-h)+'px'
}

const onTable='.hand .tile, .arena .tile'
function holdToRead(ui,open,dismiss){
 ui.addEventListener("dragstart",e=>{if(e.target.closest(onTable))e.preventDefault()})
 let press
 function end(){
  clearTimeout(press?.timer)
  if(press?.reading)dismiss()
  press=null
 }
 ui.addEventListener('pointerdown',e=>{
  end()
  const el=e.target.closest(onTable)
  if(!el||!e.isPrimary||e.pointerType!=='touch')return
  press={id:e.pointerId,x:e.clientX,y:e.clientY,timer:setTimeout(()=>{
   if(el.isConnected)press.reading=open(el)
  },420)}
 })
 ui.addEventListener('pointermove',e=>{
  if(press?.id===e.pointerId&&!press.reading&&Math.hypot(e.clientX-press.x,e.clientY-press.y)>=8)end()
 })
 for(const event of ['pointerup','pointercancel'])window.addEventListener(event,e=>{
  if(press?.id===e.pointerId)end()
 },true)
 ui.addEventListener('contextmenu',e=>{if(e.target.closest(onTable)&&(press||e.pointerType==='touch'||matchMedia('(pointer:coarse)').matches))e.preventDefault()})
 window.addEventListener('blur',end)
}
// Alternate forms in narrative, abilities and deck plans. Prefer the longest match.
function cardLinks(cards,btn,esc,resolve=(id)=>id){
 const refs=new Map(cards.flatMap((card,id)=>card?[[card[0],id]]:[]))
 const forms={
  1:'Мэри',2:'Келгар|Келгару|Келгара|Келгара Бранда',3:'Люциусу|Люциуса|Люциусом',4:'Эйден|Эйдена',
  6:'Меморию|Меморией|Мемории Лайтвуд',7:'Валентина',8:'Бенедикту',9:'Альтаис',11:'Иерахимом',
  12:'Ада|Аду|Аду Фейбл|Ады Фейбл',14:'Торна',15:'Хуана',16:'Жан-Пьер|Жан-Пьера',17:'Ники',19:'Элвара|Элвара Вас’Сара',
  21:'Тирию',22:'Мари',24:'Леди Джейра|Леди Джейру|Леди Джейры|Леди Джейрой|Джейре|Джейрой|Джейры',
  27:'Владыкой разлома',28:'КП',29:'Лазарета',30:'таверне «Багровое озеро»',31:'Библиотеку',
  36:'Финн',38:'Ричарда|Ричарда Своллоу',39:'Кселорина',40:'Каскара',41:'Рагнара|Рагнара Каменного Следа',
  42:'Розан|Розана|Розаном Железным Клыком',43:'Ингвар|Ингвара|Ингвара Улгорда',44:'Лиссиль',46:'Рудру',47:'Веспой',
  51:'Одду',52:'Икарием',56:'Бринну',57:'Карна',60:'Хольтера Хэйди|Хольтера',61:'Шарля',62:'Крисвара Койла',
  63:'Октавия',66:'Ропперт|Ропперту|Ропперта Строителя',67:'Фулько|Фулько Миллер|Фулько Миллера|Фулько Миллером|Миллера',
  69:'Мирана',70:'Барон|Барона|Барона Вольфгарда',71:'Азалара Штайна',74:'Атлин',76:'Бена',77:'Уильям Хилл',
  78:'Хуберта|Хубертом|Хуберта Дайхарта',79:'Северин Крейн|Северина Крейна|Крейна|Капитана Северина Крейна|капитана Северина Крейна',
  80:'Эллара',81:'Гарна Огурна',82:'Маркуса',83:'Маргретта Марино|Маргретту Марино|Маргретте Марино|Маргретты Марино|Маргреттой Марино',
  85:'Феодорикс|Феодорикса|Теодорикса',86:'Торбраму|Торбрама',87:'Бабуля|Бабули Рунгерд|Рунгерд',88:'Олафа',
  93:'Игмунд|Игмунде',94:'Лесной сестры',95:'Гелларда|Геллардом',97:'Ставку Разведки',
  99:'Лаборатория|Алхимической Лаборатории|Алхимическую Лабораторию',102:'Гарнизона',103:'Ферм',
  104:'Кегадора|Второе Солнце',105:'Вольмин|Вольмина',106:'Дургарна',107:'Ютар|Ютара',108:'Геррал|Геррала',
  109:'Мэритан|Мэританом|Мэритана|Мэритан Ясный',110:'Альдор|Альдором|Альдора|Альдора Стремительного',
  111:'Дорбаном|Дорбана|Дорбан Громкий',112:'Гроделем|Гроделя|Гродель Терзающий',116:'Ихтис',119:'Шибайлы',
  120:'Кригелю',121:'Аргиса',125:'Форта Рассветного|Форта Рассветный|Форте Рассветный|Форту Рассветному',
  126:'Кричащих болотах|Кричащих болот',127:'горного храма',128:'Перламутровой Завесой|Завесу',130:'Улье Некрофей',
  131:'Поющих скал',133:'Тризаром Книжником|Тризар Книжник',134:'Румаля',139:'Терман|Термана',140:'Килан|Килана',
  141:'Краггарда|Краггардом|Краггарде',142:'Цитадели|Цитаделью',143:'Долвика|Долвике',144:'Мерид Поинте|Мерид Поинта|Мерид Поинтом',
  145:'Твердыни|Крепости Ордена|Твердыня Ордена|Твердыню Ордена|Твердыне Ордена',146:'Рубежом|Рубеж',147:'Мантикоры|Мантикора Северный|Мантикоры-Северный|Мантикоре-Северный',
  150:'Фриты',151:'Заставы Трёх Сосен',152:'Гремучей',153:'Подгорной',159:'Ривера Рейнфолла',160:'Люцериэль',
  164:'Тирании',174:'Огненного шара',179:'Волной грома',180:'Магический Щит',230:'Порывом ветра',233:'Массовым лечением ран',234:'Дверью в пространстве',235:'Доспехом Агатиса'
 }
 for(const [id,names] of Object.entries(forms))for(const label of names.split('|'))refs.set(label,+id)
 const extra={
  3:'Люциус',6:'Мемория',7:'Валентин',8:'Бенедикт',10:'Гален|Галена',13:'Эленвар|Эленвара',
  24:'Джейра',29:'Лазаретом',31:'Библиотека',36:'Финна',38:'Ричард',40:'Каскар',41:'Рагнар',
  55:'Альдрик|Альдрика',56:'Бринна',58:'Элиар',59:'Андрагаст',61:'Шарль',64:'Аристан|Аристана',
  67:'Миллер|Доктор Фулько Миллер',70:'Абрайл «Барон» Вольфгард',71:'Азалар',72:'Вердиктора',74:'Атлина',
  78:'Хуберт',79:'Северин',81:'Гарн',85:'Феодориксу',91:'Ханны',93:'Игмунда',106:'Дургарн',
  111:'Дорбан',112:'Гродель',114:'Стрегонар',115:'Эрулат',117:'Мьеграз',120:'Кригеля',
  125:'Форту|Форте',134:'Румаль',136:'Страгнир|Страгнира',137:'Карган',138:'Бернард',
  145:'Твердыня',160:'Люцериэли',173:'Волшебной стрелой',175:'Молнию',177:'Рассеивании магии|Рассеивания магии|Рассеивание',
  178:'Удержанием личности|Удержания личности',181:'Лечением ран|Лечении ран',183:'Возрождением',184:'Прикосновением вампира'
 }
 for(const [id,names] of Object.entries(extra))if(cards[id])for(const label of names.split('|'))if(!refs.has(label))refs.set(label,+id)
 const pattern=new RegExp('(?<![\\p{L}\\d])('+[...refs.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![\\p{L}\\d])','gu')
 return (text,source,action='related')=>text.split(pattern).map((part,k)=>{
  if(!(k%2))return esc(part)
  if(source===81&&part==='Маркуса')return esc(part) // Капитан Тольтер, не комендант.
  if(part==='Щит'&&source===173)return esc(part)
  const id=resolve(refs.get(part),source)
  return id===source?esc(part):btn(action,esc(part),id,false,'cardLink')
 }).join('')
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const timing=Object.freeze({ownFlight:740,enemyFlight:880,godFlight:1120,godDuration:2800,godLead:540,solarLead:790,solarDuration:2100,settle:480,arrivalGap:350,spellDuration:2120,abilityDuration:1520,castDuration:1500})
function playbackTime(id){return reduced()?700:pantheon[id]?3500:(id>=173&&id<=184||id>=230&&id<=239)?2250:id!=null&&id>=0?1650:1100}
// One bounded transparent canvas per manifestation. No input capture or game timers.
const pantheon={
 24:['#ff96bc','bloom'],104:['#ffb11b','sun'],105:['#fff4bf','prism'],
 106:['#ff772b','forge'],107:['#5cffe4','compass'],108:['#ff3049','slashes'],
 113:['#cb94ff','void'],114:['#83a0ff','runes'],115:['#ffd989','chains'],
 116:['#6edcff','wings'],117:['#8cc6ff','storm'],118:['#ffb230','bulwark'],
 119:['#aff944','acid'],120:['#e47358','swarm']
}
function manifestation(root,slot,id,wait){
 const [ink,form]=pantheon[id], board=slot.closest('.arena')
 if(!board)return
 const c=document.createElement('canvas'),ctx=c.getContext('2d')
 if(!ctx)return
 const size=Math.min(680,innerWidth*1.35,innerHeight*.86)
 c.width=c.height=Math.round(size*Math.min(1.5,devicePixelRatio||1))
 c.setAttribute('aria-hidden','true')
 c.style.cssText='position:fixed;pointer-events:none;z-index:10000;width:'+size+'px;height:'+size+'px;transform:translate(-50%,-50%);mix-blend-mode:screen'
 root.append(c)
 const tau=2*Math.PI,start=performance.now()+Math.max(0,wait-timing.godLead)
 const line=(...p)=>{ctx.beginPath();for(let i=0;i<p.length;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.stroke()}
 function radial(n,spin,fn){
  for(let i=0;i<n;i++){ctx.save();ctx.rotate(spin+i*tau/n);fn(i);ctx.restore()}
 }
 function oval(x,y,a,b=a){ctx.beginPath();ctx.ellipse(x,y,a,b,0,0,tau);ctx.stroke()}
 const glow=ctx.createRadialGradient(0,0,0,0,0,228)
 glow.addColorStop(0,'#fff5cd');glow.addColorStop(.33,ink+'aa');glow.addColorStop(1,ink+'00')
 function frame(now){
  const t=(now-start)/timing.godDuration
  if(t>=1||!board.isConnected&&!slot.isConnected&&!root.querySelector('.arena')){c.remove();return}
  if(t<0){requestAnimationFrame(frame);return}
  const target=slot.isConnected?slot:root.querySelector('.arena .units button[data-x="'+id+'"][data-side="'+slot.querySelector('button').dataset.side+'"]')
  if(!target){c.remove();return}
  const b=target.getBoundingClientRect()
  c.style.left=b.left+b.width/2+'px';c.style.top=b.top+b.height/2+'px'
  const k=c.width/600,h=Math.max(0,(t-.19)/.81),e=1-(1-h)**3,r=64+96*e
  ctx.setTransform(k,0,0,k,c.width/2,c.height/2);ctx.clearRect(-300,-300,600,600)
  ctx.globalAlpha=Math.min(1,t*7,(1-t)*2.3)
  window.MarditaCombatFX?.godLayer(ctx,Number(id),t)
  ctx.fillStyle=glow;ctx.save();ctx.globalAlpha*=.2+.8*Math.exp(-h*7);ctx.fillRect(-240,-240,480,480);ctx.restore()
  ctx.strokeStyle=ctx.shadowColor=ink;ctx.shadowBlur=7;ctx.lineWidth=2
  switch(form){
   case 'bloom':radial(12,t,i=>{ctx.rotate(.2);oval(r*.7,0,r*.59,17+i%2*6)});break
   case 'sun':oval(0,0,r*.71);radial(36,-t*.5,i=>line(r*.75,0,r*(i%3?1:1.55),0));break
   case 'prism':radial(8,t*.3,()=>line(40,0,r,-22,r+92,0,r,22,40,0));break
   case 'forge':ctx.lineWidth=6;line(0,-295,0,-240*(1-Math.min(1,t*5)));oval(0,0,r*1.5,r*.31);radial(26,0,i=>{ctx.rotate(-i*tau/26);const x=(i-13)*17*e,y=210*h*h-(i%6+3)*30*e;line(x,y,x*.94,y+9)});break
   case 'compass':oval(0,0,r);radial(8,3*e,i=>line(52,0,r*.8,-13,r+(i%2?0:56),0,r*.8,13,52,0));break
   case 'slashes':ctx.rotate(-.8);ctx.lineWidth=6;for(let j=-1;j<=1;j++)line(-230*e,j*40,0,j*32,240*e,j*40);break
   case 'void':radial(7,-t*4,()=>{ctx.beginPath();ctx.moveTo(20,0);ctx.bezierCurveTo(240,-30,180,180,60,220);ctx.stroke()});oval(0,0,58*(1-h));break
   case 'runes':oval(0,0,r);oval(0,0,r+38);radial(16,t,i=>{ctx.translate(r+19,0);line(-11,-7,11,0,-11,7);if(i%2)line(0,-9,0,9);else oval(3,0,5)});break
   case 'chains':radial(4,.78,()=>{for(let j=0;j<7;j++)oval(55+j*31+22*(1-e),0,20,j%2?4:11)});break
   case 'wings':for(const s of [-1,1]){ctx.save();ctx.scale(s,1);for(let j=0;j<10;j++){ctx.beginPath();ctx.moveTo(35,50);ctx.quadraticCurveTo(70,-85,90+e*(155-j*11),-180*e+j*27);ctx.quadraticCurveTo(120,j*8,35,50);ctx.stroke()}ctx.restore()}break
   case 'storm':radial(5,.36,i=>{ctx.beginPath();for(let j=0;j<13;j++)ctx.lineTo(32+j*18,Math.sin(j*72+i+Math.floor(t*13))*26);ctx.stroke()});break
   case 'bulwark':radial(6,0,()=>line(r,0,r*.5,r*.866));line(-70,-70,0,-94,70,-70,62,32,0,96,-62,32,-70,-70);break
   case 'acid':for(let i=0;i<32;i++)oval(Math.sin(i*42)*r,155-((i*71+t*340)%350),4+i%13);break
   case 'swarm':radial(21,t,i=>{ctx.translate(245-(i*17+e*180)%205,0);ctx.lineWidth=4;line(-5,-7,-1,-4);line(-5,7,-1,4);ctx.lineWidth=1;line(9,0,21,6,36,-4)});break
  }
  ctx.shadowBlur=0;ctx.strokeStyle='#fff4c4';ctx.lineWidth=1.4
  radial(66,.3,i=>{const x=(i*37%160+80)*(t<.19?1.18-t*4:.42+e*.72);line(x,0,x+2+10*(1-e),0)})
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}

function arrive(slot,enemy,delay){
 const art=slot.querySelector('button')
 const god=art.dataset.rarity==="god"&&pantheon[art.dataset.x]&&!art.closest(".fx-shift")
 const travel=god?timing.godFlight:enemy?timing.enemyFlight:timing.ownFlight
 if(god)window.MarditaCombatFX?.godArrival(slot,Number(art.dataset.x),delay+travel)
 if(reduced())return
 if(!slot.animate){slot.classList.add('landing');return}
 const tint=enemy?'244,113,80':'101,198,255'
 const origin=enemy?slot.closest('.arena')?.querySelector('.backs'):null
 const a=origin?.getBoundingClientRect(),b=slot.getBoundingClientRect()
 const dx=a?.width?a.left+a.width/2-b.left-b.width/2:0
 const dy=a?.width?a.top+a.height/2-b.top-b.height/2:(enemy?-1:1)*Math.min(155,innerHeight*.19)
 // Keep the flight above clipped, scrolling rows without disturbing layout.
 const host=slot.getRootNode(),root=host===document?(document.fullscreenElement||document.body):host
 const image=art.querySelector('img')
 const ghost=(image||art).cloneNode(true)
 ghost.removeAttribute('loading')
 ghost.inert=true
 ghost.setAttribute('aria-hidden','true')
 ghost.style.cssText='position:fixed!important;pointer-events:none!important;z-index:9999!important;margin:0!important;left:'+b.left+'px!important;top:'+b.top+'px!important;width:'+b.width+'px!important;height:'+b.height+'px!important;min-width:0!important;min-height:0!important'
 ghost.style.objectFit='cover'
 ghost.style.objectPosition='center 25%'
 ghost.style.borderRadius='6px'
 ghost.style.boxShadow='0 0 16px rgba('+tint+',.65)'
 root.append(ghost)
 if(god){manifestation(root,slot,art.dataset.x,delay+travel);if(Number(art.dataset.x)===104)window.MarditaCombatFX?.solarArrival(root,slot,delay+travel)}
 const flight=ghost.animate([
  {opacity:0,transform:'translate('+dx+'px,'+dy+'px) perspective(600px) rotateY('+ (enemy?105:-36)+'deg) rotateZ('+(enemy?9:-6)+'deg) scale(.64)'},
  {opacity:1,transform:'translate('+(dx*.25)+'px,'+(dy*.36)+'px) perspective(600px) rotateY(16deg) scale(1.19)',offset:.62},
  {opacity:1,transform:'none'}
 ],{delay,duration:travel,fill:'backwards',easing:'cubic-bezier(.22,.6,.35,1)'})
 flight.onfinish=flight.oncancel=()=>ghost.remove()
 slot.animate([{opacity:0},{opacity:0}],{duration:delay+travel})
 slot.animate([{boxShadow:'0 0 25px 6px rgba('+tint+',.9)',transform:'scale(.94)'},{transform:'scale(1.04)',offset:.33},{boxShadow:'0 0 0 transparent',transform:'none'}],{delay:delay+travel,duration:timing.settle,easing:'ease-out'})
}
// Execution is a presentation-only effect: the authoritative board has already changed.
// Remember the last painted board, not the current hand or an inferred hidden card.
const huntFrames=new WeakMap()
function huntBefore(ui){
 const old=huntFrames.get(ui)
 if(!old||!ui.querySelector('.arena'))return null
 const cards=new Map()
 for(const tile of ui.querySelectorAll('.arena .units button.tile[data-x][data-side]')){
  const slot=tile.parentElement,rect=slot.getBoundingClientRect()
  if(!rect.width||!rect.height)continue
  const side=tile.dataset.side==='own'?old.mine:1-old.mine
  const art=tile.querySelector('.doctorPic,.art'),img=art?.querySelector('img')
  cards.set(side+':'+tile.dataset.x,{rect,src:img?.currentSrc||img?.src||'',position:img?getComputedStyle(img).objectPosition:'center',background:art?getComputedStyle(art).backgroundImage:'none',color:getComputedStyle(tile).borderTopColor,label:tile.getAttribute('aria-label')?.split(' · ')[0]||''})
 }
 return {...old,cards}
}
function huntVictim(before,g,campaign=false){
 if(!before||!g||before.id!==g.id||before.round!==g.rounds.length||g.step<=before.step)return null
 const candidates=campaign
  ? (g.step===before.step+1&&g.played===59&&g.magic?.fx?.i===59?[g.magic.fx]:[])
  : (g.magic?.recent||[]).filter(f=>f.i===59&&f.step>before.step&&f.step<=g.step)
 for(const f of candidates){
  const side=1-f.s
  // Older engine versions omit the victim from fx. Only reconstruct an
  // unambiguous single removal; never animate an unrelated death.
  const lost=before.boards[side].filter(i=>!g.boards[side].includes(i)&&(g.magic?.dead?.[side]||[]).includes(i)&&!before.dead[side].includes(i))
  const id=f.execution??(lost.length===1&&(!campaign?f.step===before.step+1:true)?lost[0]:null)
  if(id!=null&&lost.includes(id)&&before.cards.has(side+':'+id))return {side,id,hunter:f.s}
 }
 return null
}
function huntAfter(ui,before,g,mine,campaign=false){
 if(!g?.boards||!ui.querySelector('.arena')){huntFrames.delete(ui);return}
 huntFrames.set(ui,{id:g.id,step:g.step,round:g.rounds.length,mine,boards:g.boards.map(b=>b.slice()),dead:(g.magic?.dead||[[],[]]).map(b=>b.slice())})
 const victim=huntVictim(before,g,campaign)
 if(!victim||document.hidden)return
 const {rect,src,position,background,color,label}=before.cards.get(victim.side+':'+victim.id)
 const host=ui.getRootNode(),root=host===document?(document.fullscreenElement||document.body):host,ghost=document.createElement('div')
 ghost.className='huntExecution'
 ghost.inert=true
 ghost.setAttribute('aria-hidden','true')
 ghost.style.cssText='position:fixed;pointer-events:none;z-index:2147483645;left:'+rect.left+'px;top:'+rect.top+'px;width:'+rect.width+'px;height:'+rect.height+'px;overflow:hidden;border-radius:7px;box-sizing:border-box;border:2px solid '+color+';background:#1b1217;box-shadow:0 0 15px #8f191b'
 const art=document.createElement(src?'img':'div')
 art.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:'+position+';background-size:cover;background-position:center'
 if(src)art.src=src;else art.style.backgroundImage=background
 ghost.append(art)
 const slash=document.createElement('i')
 slash.style.cssText='position:absolute;left:-32%;top:48%;width:164%;height:5px;transform:rotate(-43deg) scaleX(0);background:#fff1cf;box-shadow:0 0 5px #fff,0 0 15px 4px #fc341d,0 0 30px 8px #f08a32'
 ghost.append(slash)
 const note=document.createElement('div')
 note.setAttribute('role','status')
 note.textContent='КАЗНЬ'+(label?' · '+label:'')
 note.style.cssText='position:absolute;left:2px;right:2px;bottom:5%;padding:5px 2px;color:#ffe1a4;background:#230c0ce8;font:bold clamp(9px,1vw,15px) Georgia;overflow-wrap:anywhere;text-align:center;text-shadow:0 1px 3px #000'
 ghost.append(note)
 root.append(ghost)
 if(reduced()||!ghost.animate){slash.style.transform='rotate(-43deg)';setTimeout(()=>ghost.remove(),850);return}
 // Allow the marshal's existing entrance to land before the strike.
 const delay=370,duration=720
 ghost.animate([{opacity:1,filter:'brightness(.8)'},{opacity:1,filter:'brightness(.8)',offset:.28},{opacity:1,filter:'brightness(1.7) sepia(.7)',transform:'translateX(3px)',offset:.41},{opacity:.8,filter:'grayscale(1) brightness(.6)',transform:'translateX(-2px)',offset:.58},{opacity:0,filter:'grayscale(1) brightness(.3)',transform:'translateY(12px) scale(.85) rotate(-5deg)'}],{delay,duration,fill:'both',easing:'ease-out'}).onfinish=()=>ghost.remove()
 slash.animate([{transform:'rotate(-43deg) scaleX(0)',opacity:0},{transform:'rotate(-43deg) scaleX(1)',opacity:1,offset:.3},{transform:'rotate(-43deg) scaleX(1)',opacity:0}],{delay:delay+190,duration:350,fill:'both'})
 setTimeout(()=>ghost.remove(),delay+duration+100)
}

function reserveChoice(dialog,hand,stock,name,submit){
 const offered=hand.filter(i=>i!==60),available=stock.filter(Number.isInteger)
 if(!offered.length||!available.length){submit(null);return}
 dialog.replaceChildren()
 const title=document.createElement('h2');title.textContent='Тактический резерв'
 const intro=document.createElement('p');intro.textContent='Можешь обменять одну карту в руке на любую карту из своего резерва. Количество карт не изменится.'
 const box=document.createElement('div');box.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:12px;min-width:0'
 let from=null,to=null,swap
 const ready=()=>{if(swap)swap.disabled=from==null||to==null}
 function list(text,items,choose){
  const block=document.createElement('section'),heading=document.createElement('h3')
  heading.textContent=text;heading.style.cssText='font-size:15px;margin:0 0 6px;color:#f0d7a8'
  const entries=document.createElement('div');entries.style.cssText='display:grid;gap:4px;max-height:min(34dvh,300px);overflow:auto;padding:2px'
  for(const id of items){
   const el=document.createElement('button');el.type='button';el.textContent=name(id);el.setAttribute('aria-pressed','false')
   el.style.cssText='min-height:40px;padding:7px 8px;white-space:normal;overflow-wrap:anywhere;text-align:left;background:#17171d;color:#fff0d0;border:1px solid #6f5941;border-radius:8px;font-size:14px'
   el.onclick=()=>{
    for(const button of entries.children){button.setAttribute('aria-pressed','false');button.style.borderColor='#6f5941';button.style.background='#17171d'}
    el.setAttribute('aria-pressed','true');el.style.borderColor='#ffd890';el.style.background='#4a3420'
    choose(id);ready()
   }
   entries.append(el)
  }
  block.append(heading,entries);box.append(block)
 }
 list('Из руки в резерв',offered,id=>from=id)
 list('Из резерва в руку',available,id=>to=id)
 const actions=document.createElement('div');actions.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-top:16px'
 const button=(text,action,style='')=>{const el=document.createElement('button');el.type='button';el.textContent=text;el.className=style;el.onclick=action;actions.append(el);return el}
 const done=plan=>{dialog.close();submit(plan)}
 swap=button('Обменять и сыграть',()=>{if(from!=null&&to!=null)done([from,to])},'gold')
 ready()
 button('Сыграть без замены',()=>done(null))
 button('Отмена',()=>dialog.close())
 dialog.append(title,intro,box,actions)
 if(!dialog.open)dialog.showModal()
 dialog.scrollTop=0
}
function passed(before,after,mine){
 return !!after.moves?.some(([step,,side,id])=>step>before.step&&side===1-mine&&id===null)
}
function passNotice(host){
 const parent=host.open?host:document.fullscreenElement||host
 const target=parent.shadowRoot||parent
 target.querySelector('.passNotice')?.remove()
 const tag=document.createElement('div')
 tag.className='passNotice'
 tag.setAttribute('role','status')
 tag.innerHTML='<small style="display:block;font:600 12px system-ui;letter-spacing:.18em;color:#ffddaa">СОПЕРНИК</small>ПАС'
 tag.style.cssText='position:fixed;inset:50% auto auto 50%;translate:-50% -50%;pointer-events:none;z-index:2147483646;width:min(92vw,540px);text-align:center;padding:12px 0;color:#ffe4a8;font:bold clamp(28px,5vw,46px) Georgia;letter-spacing:.12em;text-shadow:0 2px 6px #000;background:linear-gradient(90deg,transparent,#390f12f5 26%,#390f12f5 74%,transparent);border-block:1px solid;border-image:linear-gradient(90deg,transparent,#ffd288,transparent) 1'
 target.append(tag)
 if(!reduced())tag.animate?.([{opacity:0,scale:'.86'},{opacity:1,scale:'1',offset:.15},{opacity:1,offset:.77},{opacity:0}],1350)
 setTimeout(()=>tag.remove(),1350)
}
const online='<div data-online role="status" style="display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px 20px;margin:12px auto;padding:10px 12px;color:#edcf98;border-block:1px solid #bc995144;background:#0d101acc;font:14px system-ui"><strong>В Гримуаре · —</strong><span>В боях · —</span><span>PvE · —</span><span>Ворон · —</span><span>PvP · —</span></div>'
let mode=null,client=null,container=null,previous,stats,pending=false,timer,showing=false
function displayCounts(){
 const bar=container?.querySelector('[data-online]')
 if(!bar)return
 const n=['pve','raven','pvp'].map(k=>stats?.[k])
 const ok=[stats?.online,...n].every(x=>Number.isSafeInteger(x)&&x>=0)
 const values=[stats?.online,ok?n.reduce((a,b)=>a+b):null,...n]
 ;['В Гримуаре','В боях','PvE','Ворон','PvP'].forEach((label,i)=>bar.children[i].textContent=label+' · '+(ok?values[i]:'—'))
 bar.title='Аккаунты за последнюю минуту. Игроки в боях входят в общий онлайн. Гости не учитываются.'
}
async function refresh(){
 if(pending||!client?.rpc||document.hidden)return
 const current=mode
 pending=true
 try{
  const {data,error}=await client.rpc('mardita_activity',{activity:current||(previous?'leave':'online')})
  stats=error?null:data
  previous=current
 }catch{stats=null}
 finally{pending=false;displayCounts();if(current!==mode)refresh()}
}
function presence(sb,ui,activity){
 const visible=!!ui.querySelector('[data-online]')
 const changed=client!==sb||mode!==activity||container!==ui||visible!==showing
 showing=visible
 client=sb;container=ui;mode=activity
 displayCounts()
 if(!timer){timer=setInterval(refresh,20000);document.addEventListener('visibilitychange',refresh)}
 if(changed)refresh()
}
return {powerState,powerBadge,copyBoardPower,timing,playbackTime,reserveChoice,huntBefore,huntAfter,huntVictim,guardWaves,effects,hint,presence,online,passNotice,passed,arrive,reduced,cardLinks,render,style,unitEffects,cast,hiddenHand,inspectBotBack,onTable,rulePreview,holdToRead}
})()
