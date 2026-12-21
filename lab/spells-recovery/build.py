from pathlib import Path
p=Path(__file__).parent
source=p/'base-rules.mjs'
if not source.exists(): source=p.parent.parent/'supabase/functions/grimoire-41/rules.mjs'
s=source.read_text()
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a))
 s=s.replace(a,b)
sub('const spellIds=Array.from({length:12},(_,k)=>173+k),','const trialIds=Array.from({length:10},(_,k)=>201+k),spellIds=[...Array.from({length:12},(_,k)=>173+k),...trialIds],')
sub('const epics=', '''const trialCards=[
 ["Порыв ветра",3,"Отбрось до трёх врагов одного ряда назад; каждому 2 урона."],
 ["Цепная молния",6,"До четырёх разных врагов получают по 2 урона."],
 ["Дребезги",3,"До трёх врагов одного ряда получают по 2 урона, постройки по 3."],
 ["Массовое лечение ран",3,"Вылечи до шести союзников на 4; излишек даёт щит 1."],
 ["Дверь в пространстве",2,"Перемести до двух союзников в другие ряды; +3 и +2 силы соответственно."],
 ["Доспех Агатиса",3,"Союзник получает +4 силы, щит 4 и отвечает 4 уроном атакующему существу, пока щит действует."],
 ["Благословение",4,"До трёх союзников получают +2 силы. Концентрация."],
 ["Изгнание",6,"Убери врага текущей силы до 8 до прекращения концентрации."],
 ["Порча",4,"До трёх врагов теряют по 2 силы, первый ещё 1. Концентрация."],
 ["Палящий луч",5,"Распредели три луча по 2 урона; можно направить все в одну цель."]
];
for(const [k,[name,cost,desc]] of trialCards.entries()){const id=201+k;cards[id]=[name,"Заклинания","",desc];profiles[id]=["Заклинание",0,"magic",3,desc];spec[id]=0;allIds.push(id)}
const epics=''')
sub('const supplyPrices=Object.freeze({','const supplyPrices=Object.freeze({201:3,202:6,203:3,204:3,205:2,206:3,207:4,208:6,209:4,210:5,')
sub(' let g={...duel.magic,b:duel.boards,pass:duel.pass,log:[],round:duel.rounds.length+1}', ''' const trial=duel.magic.spellTrial||0,candidate=trial===2
 if(trial)duel.magic.concentration??=[null,null]
 let g={...duel.magic,b:duel.boards,pass:duel.pass,log:[],round:duel.rounds.length+1}
 const newSpell=i=>trialIds.includes(i)
 function endConcentration(side){
   const old=g.concentration[side];if(!old)return;
   if(old.id===208){
     const x=old.targets[0],enemy=1-side;
     if(!B(enemy).includes(x)){B(enemy).splice(Math.min(old.index??B(enemy).length,B(enemy).length),0,x);(g.fx.returns??=[]).push(x)}
   }else for(const x of old.targets){const o=st(old.id===207?side:1-side,x);delete o[old.id===207?"concentrationBuff":"concentrationDebuff"]}
   g.concentration[side]=null
 }
 function shieldCombo(side){
   if(!candidate)return;
   for(const x of B(side))if([7,58,101].includes(printedId(x))&&!st(side,x).mute&&!st(side,x).strip&&health(side,x)>0){
      const o=st(side,x);o.shieldBoost=2;o.boostRound=g.round
   }
 }
 function moveCombo(side){
   if(!candidate||g["moveCombo"+side]===g.round)return;
   if(reward(side,[111,140],2)){g["moveCombo"+side]=g.round;duel.magic["moveCombo"+side]=g.round}
 }
 function trialTargets(side,id){
   const own=[204,205,206,207].includes(id),t=own?side:1-side
   return B(t).filter(x=>!divine(x)&&!isToken(x)&&!campaign?.bosses?.includes(x)&&health(t,x)>0&&(id!==208||power(t,x)<=(candidate?8:9)))
 }
 function isTrialPlan(side,id,v){
   if(!trial)return false;
   const valid=trialTargets(side,id);
   if([206,208].includes(id))return valid.includes(v);
   if(!Array.isArray(v)||!v.length)return false;
   if(id===205)return v.length<=2&&new Set(v.map(x=>x?.[0])).size===v.length&&v.every(x=>Array.isArray(x)&&x.length===2&&valid.includes(x[0])&&[0,1,2].includes(x[1])&&pos(side,x[0])!==x[1]);
   if(id===210)return v.length===3&&v.every(x=>valid.includes(x));
   return v.length<=({201:3,202:4,203:3,204:6,207:3,209:3}[id]||0)&&new Set(v).size===v.length&&v.every(x=>valid.includes(x))&&(![201,203].includes(id)||v.every(x=>pos(1-side,x)===pos(1-side,v[0])));
 }
 function trialPlans(side,id){
   const valid=trialTargets(side,id),t=[204,205,206,207].includes(id)?side:1-side;
   if(!valid.length)return [];
   if([206,208].includes(id))return valid;
   const sorted=valid.slice().sort((x,y)=>id===204?st(t,y).d-st(t,x).d:id===207?power(t,x)-power(t,y):power(t,y)-power(t,x));
   if(id===205){
      const dest=x=>[0,1,2].filter(r=>r!==pos(t,x)).sort((a,b)=>B(t).filter(v=>pos(t,v)===a).length-B(t).filter(v=>pos(t,v)===b).length)[0];
      return [sorted.slice(0,2).map(x=>[x,dest(x)]),...sorted.slice(0,3).map(x=>[[x,dest(x)]])];
   }
   if(id===210)return [[sorted[0],sorted[0],sorted[0]],...sorted.slice(1,3).map(x=>[x,x,x]),...(sorted.length>=3?[sorted.slice(0,3)]:[])];
   const max={201:3,202:4,203:3,204:6,207:3,209:3}[id]
   if([201,203].includes(id))return [0,1,2].map(r=>sorted.filter(x=>pos(t,x)===r).slice(0,max)).filter(a=>a.length);
   return [sorted.slice(0,max),...(sorted.length>max?[sorted.slice(-max)]:[])];
 }
 function castTrial(side,id,plan,hit){
   const enemy=1-side,t=[204,205,206,207].includes(id)?side:enemy;
   if([207,208,209].includes(id))endConcentration(side);
   switch(id){
    case 201:{const moved=[];for(const x of plan){const o=st(enemy,x),r=pos(enemy,x);if(r<2){o.lane=r+1;moved.push(x)}(g.fx.shifts??=[]).push([x,r,o.lane??r]);hit(x,2)}if(moved.some(x=>health(enemy,x)>0))moveCombo(side);break}
    case 202:for(const x of plan)hit(x,2);break
    case 203:for(const x of plan)hit(x,cards[printedId(x)][1]==="Постройки"?3:2);break
    case 204:{let shielded=false;for(const x of plan){const o=st(side,x),n=Math.min(o.d,4);o.d-=n;if(n<4&&(o.shield||0)<1){o.shield=1;shielded=true}}if(shielded)shieldCombo(side);break}
    case 205:for(const [k,[x,r]] of plan.entries()){const from=pos(side,x);st(side,x).lane=r;reward(side,[x],candidate&&k===0?3:2,null,true);(g.fx.shifts??=[]).push([x,from,r])}moveCombo(side);break
    case 206:{const o=st(side,plan);reward(side,[plan],4,null,true);o.shield=Math.max(o.shield||0,4);o.agathys=g.round;shieldCombo(side);break}
    case 207:case 209:{for(const [k,x] of plan.entries())st(t,x)[id===207?"concentrationBuff":"concentrationDebuff"]=id===207?2:-(k===0?3:2);g.concentration[side]={id,targets:plan.slice()};break}
    case 208:{const index=B(enemy).indexOf(plan);B(enemy).splice(index,1);g.concentration[side]={id,targets:[plan],index};g.fx.banished=plan;break}
    case 210:for(const x of plan)if(health(enemy,x)>0)hit(x,2);break
   }
 }''')
sub('if(o.shield){o.shield=0;g.fx.hits.push([x,2*n,false]);continue}','if(o.shield){o.shield=0;delete o.agathys;g.fx.hits.push([x,2*n,false]);continue}')
sub('if(status.shield){status.shield=0;g.fx.hits.push([x,2*n,false])}','if(status.shield){status.shield=0;delete status.agathys;g.fx.hits.push([x,2*n,false])}')
# Concentration debuff joins exhaustion, only protected rows ignore it.
sub(' const st=statusOf(ours,i);\n const bonus=', ''' const st=statusOf(ours,i);
 const cp=trial?(st.concentrationBuff||0):0;
 if(trial&&!safe)total+=st.concentrationDebuff||0;
 const bonus=cp+''')
# existing bonus declaration begins with (...); above concatenation valid
sub('a.shield=0;a.ward=false;a.strip=true;a.plus=0','a.shield=0;a.ward=false;a.strip=true;a.plus=0;delete a.concentrationBuff;delete a.concentrationDebuff;delete a.agathys')
sub('const friend=i=>movement042(i)&&i===17||','const friend=i=>[204,205,206,207].includes(i)||movement042(i)&&i===17||')
sub('if(a&&sorcery&&isSpell(i)&&i!==180)castReworked','if(newSpell(i))castTrial(s,i,volley.length?volley:v,hit);else if(a&&sorcery&&isSpell(i)&&i!==180)castReworked')
# make direct hit retaliation when attacker a deployed unit and shield was present. No chain.
sub('o.d+=n-block;return n-block}', '''o.d+=n-block;
 if(trial&&block>0&&o.agathys===g.round&&t!==s&&!isSpell(i)&&B(s).includes(i)&&!divine(i)){
    const attacker=st(s,i),blocked=Math.min(attacker.shield||0,4);attacker.shield=(attacker.shield||0)-blocked;attacker.d+=4-blocked;(g.fx.retaliations??=[]).push([i,4-blocked])
 }if(!o.shield)delete o.agathys;
 return n-block}''')
# Old thunder movement shares once-per-round cap in candidate.
sub('if(power(t,v)>0)grant([111,140],2)','if(power(t,v)>0){if(candidate)moveCombo(s);else grant([111,140],2)}')
sub(' function options(side,id){if(id===59',' function options(side,id){if(newSpell(id))return trial?trialTargets(side,id):[];if(id===59')
sub('  if(patch018&&id===198&&valid.length){','''  if(newSpell(id)){
    if(!isTrialPlan(side,id,target))throw Error("Недоступная цель нового заклинания");
    const first=id===205?target[0][0]:Array.isArray(target)?target[0]:target;
    act(side,id,first,preview,Array.isArray(target)?target:[]);
  }else if(patch018&&id===198&&valid.length){''')
sub('  if(id===173)return volleys(side)','  if(newSpell(id))return trial?trialPlans(side,id):[];\n  if(id===173)return volleys(side)')
sub(' const round=rounds.length\n for(let side=0;side<2;side++){',''' const round=rounds.length
 if(magic.concentration){
   for(let side=0;side<2;side++){const c=magic.concentration[side];if(c?.id===208){const v=c.targets[0];if(!isToken(v)&&!magic.discard[1-side].includes(v))magic.discard[1-side].push(v)}}
   magic.concentration=[null,null]
   for(const statuses of magic.states)for(const o of Object.values(statuses)){delete o.concentrationBuff;delete o.concentrationDebuff;delete o.agathys}
 }
 for(let side=0;side<2;side++){''')
(p/'rules.mjs').write_text(s)
