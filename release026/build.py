from pathlib import Path
p=Path(__file__).parent

def replace(s,a,b):
 assert s.count(a)==1,(a[:120],s.count(a));return s.replace(a,b)
# Build clean rules from released 0.1.25, with only the two accepted variants.
q=p/'edge/rules.mjs';s=q.read_text()
s=replace(s,'const tokenIds=Object.values(summonSpecs)', 'summonSpecs[106]=[{id:412,name:"Кузнечный голем",power:3}]\nconst tokenIds=Object.values(summonSpecs)')
a=" case 106:\n  if(among(2,v=>cards[v][1]==='Постройки'))total+=3\n  if(ours.some(v=>cards[v][1]==='Постройки')&&among(1,v=>[2,66,86].includes(v)))total+=2\n  break"
b=""" case 106:
  if(!campaign&&duel.magic.gods026){
   const isBuilding=v=>cards[v][1]==='Постройки',anchors=ours.filter(v=>isBuilding(v)||v===412),eligible=v=>!isToken(v)&&!isBuilding(v)&&anchors.some(a=>row(a)===row(v));
   if(among(2,isBuilding))total+=3;
   if(among(2,eligible))total+=2;
  }else{
   if(among(2,v=>cards[v][1]==='Постройки'))total+=3;
   if(ours.some(v=>cards[v][1]==='Постройки')&&among(1,v=>[2,66,86].includes(v)))total+=2;
  }break
 case 24:if(!campaign&&duel.magic.gods026&&among(2,v=>!isToken(v)&&basePower[v]<=5))total+=cards[i][1]==='Павшие'?3:2;break"""
s=replace(s,a,b)
s=replace(s,'function settle(){','''const directedJayra=()=>!campaign&&duel.magic.gods026===true;
function jayraCandidates(s){
 return [...new Set([...g.dead[s],...g.discard[s].slice().reverse()])].filter(v=>!isToken(v)&&!divine(v)&&!isSpell(v)&&(ordinaryIds.includes(v)||rareIds.includes(v))&&basePower[v]<=6&&!B(s).includes(v)&&!duel.hands?.[s]?.includes(v)&&!duel.stocks?.[s]?.includes(v));
}
function settle(){''')
s=replace(s,'let t=friend(i)?s:1-s,a=v==null?null:st(t,v),line=', 'let t=friend(i)?s:1-s,a=v==null||i===24&&directedJayra()?null:st(t,v),line=')
s=replace(s,'if([24,59,61].includes(i)&&!(i===24&&godSuppressed(own))){','if([24,59,61].includes(i)&&!(i===24&&(godSuppressed(own)||directedJayra()))){')
s=replace(s,'if(hasSummon(s,i)&&summonSpecs[i]&&!st(s,i).mute&&(!divine(i)||!godSuppressed(own))){', '''if(i===24&&directedJayra()&&!st(s,i).mute&&!godSuppressed(own)&&!st(s,i).jayraUsed&&v!=null){
 g.dead[s]=g.dead[s].filter(x=>x!==v);g.discard[s]=g.discard[s].filter(x=>x!==v);
 B(s).push(v);g.states[s][v]={d:0,plus:cards[v][1]==='Павшие'?2:0,mute:!!g.held[s][v]};
 st(s,24).jayraUsed=true;g.fx.returned=v;g.log.unshift('Возвращение • '+title(v));
}
if((hasSummon(s,i)||i===106&&directedJayra())&&summonSpecs[i]&&!st(s,i).mute&&(!divine(i)||!godSuppressed(own))){''')
s=replace(s,'function options(side,id){if(id===67','function options(side,id){if(id===24&&directedJayra())return godSuppressed(B(side))||g.held[side][24]||st(side,24).jayraUsed?[]:jayraCandidates(side);if(id===67')
q.write_text(s)
q=p/'edge/game.mjs';s=q.read_text();s=replace(s,'summon025:state.magic.summon025,summonTest:', 'gods026:state.magic.gods026,summon025:state.magic.summon025,summonTest:');s=replace(s,'const g={magic:{summon025:true,summonTest:', 'const g={magic:{gods026:true,summon025:true,summonTest:');q.write_text(s)
q=p/'edge/index.ts';s=q.read_text();s=replace(s,' const needs025=b.summon025!==true',' const needs026=b.gods026!==true\n const reload026=()=>reply({error:"Вышел Гримуар 0.1.26. Обнови страницу для продолжения."})\n if(needs026&&["train","host","join","challenge","accept","queue","pulse","ready"].includes(act))return reload026()\n const needs025=b.summon025!==true');s=replace(s,'  if(needs025&&priorGame?.magic?.summon025)', '  if(needs026&&priorGame?.magic?.gods026)return reload026()\n  if(needs025&&priorGame?.magic?.summon025)');s=replace(s,'  if(needs025&&out.battle?.magic?.summon025)', '  if(needs026&&out.battle?.magic?.gods026)return reload026()\n  if(needs025&&out.battle?.magic?.summon025)');q.write_text(s)
# Mirror accepted Durgarn aura and flag in already-tested directed client, preserving all prior UI features.
q=p/'web/cards/grimoire-026.js';s=q.read_text();s=replace(s,'const tokenIds=Object.values(summonSpecs)', 'summonSpecs[106]=[{id:412,name:"Кузнечный голем",power:3}]\nconst tokenIds=Object.values(summonSpecs)');s=replace(s," case 24:if(!campaign&&duel.magic.godLab?.[ours===B(0)?0:1]?.[24]===8&&among(2,v=>!isToken(v)&&basePower[v]<=5))total+=cards[i][1]==='Павшие'?3:2;break\n"+a,b)
s=replace(s,'const directedJayra=s=>!campaign&&duel.magic.godLab?.[s]?.[24]===8;', 'const directedJayra=()=>!campaign&&duel.magic.gods026===true;');s=s.replace('directedJayra(s)','directedJayra()').replace('directedJayra(side)','directedJayra()').replace('labUsed','jayraUsed');s=replace(s,'if(hasSummon(s,i)&&summonSpecs[i]&&!st(s,i).mute&&(!divine(i)||!godSuppressed(own))){','if((hasSummon(s,i)||i===106&&directedJayra())&&summonSpecs[i]&&!st(s,i).mute&&(!divine(i)||!godSuppressed(own))){')
s=replace(s,'godLab:state.magic.godLab,summon025:', 'gods026:state.magic.gods026,summon025:');s=replace(s,'godLab:[{24:8},{24:8}],summon025:true','gods026:true,summon025:true');s=s.replace('g.magic?.godLab?.some(v=>v?.[24]===8)','g.magic?.gods026').replace('g.magic?.godLab?.[m]?.[24]===8','g.magic?.gods026').replace('g.magic?.godLab?.[side]?.[24]===8','g.magic?.gods026');s=replace(s,'catalogVersion:159,mutants015:true,diamond019:true,summon025:true','catalogVersion:159,mutants015:true,diamond019:true,gods026:true,summon025:true');s=replace(s,'function battleDesc(g,i){','function battleDesc(g,i){\n if(i===106&&(!g||g.magic?.gods026))return "При выходе призывает в свой ряд Кузнечного голема силой 2. Даёт +3 силы первым двум союзным постройкам. Даёт +2 силы первым двум самостоятельным союзникам, не являющимся постройками, в рядах с постройкой или големом.";')
# Correct display description and names in card tooltips, with old matches retaining old text.
s=replace(s,'const name=i=>esc(card(i)[0]),rarity=', 'const godTalent=(i,g=null)=>!g||g.magic?.gods026?i===24?"Благословение Рассвета":i===106?"Живая кузня":talents[i]:talents[i];\nconst name=i=>esc(card(i)[0]),rarity=')
s=s.replace('talents[i],battleDesc(null,i)','godTalent(i),battleDesc(null,i)');s=s.replace('esc(talents[i])','esc(godTalent(i,mode===\'Дуэль\'?(bot||s.battle):null))')
q.write_text(s)
q=p/'web/grimoire/index.html';s=q.read_text();s=s.replace('grimoire-025.js?v=summon025','grimoire-026.js?v=gods026');q.write_text(s)
