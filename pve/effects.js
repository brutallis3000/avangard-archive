function fieldState(game){
 const {values,bonus}=score(game)
 const lanes=game.boards.map((a,side)=>a.map(i=>fieldRow(game,side,i)))
 return {lanes,pressure:pressureBonus(game),pass:game.pass.slice(),boards:game.boards.map(a=>a.slice()),values,bonus,support:game.boards[0].length>=3?game.support:0,turn:game.turn,round:game.rounds.length,gate:game.gate,chase:game.chase}
}
function markField(ui,game,before,after){
 const rows=ui.querySelectorAll('.rank'), scores=ui.querySelectorAll('.score')
 const fresh=before&&before.round===after.round
 const changed=fresh&&before.turn!==after.turn
 function flash(el,kind,text){
  el.classList.add('fx-'+kind)
  if(!text)return
  const badge=document.createElement('span')
  badge.className='delta';badge.textContent=text;el.append(badge)
  badge.onanimationend=()=>badge.remove();setTimeout(()=>badge.remove(),1600)
 }
 // Label both forced movement and spell displacement, including lethal moves.
 const fx=game.magic?.fx
 if(changed&&game.magic?.supply1&&fx&&fx.i===game.played){
  let shift=fx.shift
  const side=1-fx.s
  if(!shift&&fx.v!=null){
   const old=before.boards[side].indexOf(fx.v)
   const from=before.lanes[side][old],to=fieldRow(game,side,fx.v)
   if(old>=0&&from!==to&&game.boards[side].includes(fx.v))shift=[fx.v,from,to]
  }
  if(shift){
   const [id,from,to]=shift
   const note=document.createElement('span')
   note.className='pveShiftNote';note.setAttribute('role','status')
   note.textContent=names[id]+' · '+marks[from]+' → '+marks[to]+(after.boards[side].includes(id)?'':' · Погибает')
   rows[side?2-to:3+to].append(note)
   setTimeout(()=>note.remove(),1550)
  }
 }
 for(let side=0;side<2;side++){
  const a=game.boards[side],bar=scores[1-side]
  const gain=fresh?after.bonus[side]-before.bonus[side]:0
  if(gain)flash(bar,gain>0?'plus':'minus',(gain>0?'+':'')+gain)
  for(let r=0;r<3;r++){
   const line=rows[side?2-r:3+r]
   if(game.k===0&&changed&&game.fire===r){
    flash(line,rowProtected(a,r)?'shield':'fire')
    if(!rowProtected(a,r)){
     for(let j=0;j<14;j++){
      const spark=document.createElement('i');spark.className='ember'
      spark.style.cssText='left:'+(10+(j*37)%85)+'%;animation-delay:'+(j%5)*70+'ms'
      line.append(spark)
     }
    }
   }
   if(game.k===1&&!side&&r===2&&after.bonus[0]>after.support)line.classList.add('sanctuary')
   if(game.k===2&&r===side&&after.bonus[side]>(side?after.pressure:after.support))line.classList.add(side?'arcane':'marshalLead')
   if(game.k===3&&changed&&side&&game.gate<before.gate&&r===row(game.played))flash(line,'arcane')
   const units=line.querySelectorAll('.units>div')
   fieldLane(game,side,r).forEach((id,index)=>{
    const slot=units[index],value=after.values[side][a.indexOf(id)]
    if(game.burn[id]&&!(game.magic&&id===137)&&!rowProtected(a,r))slot.classList.add('scorched')
    if(game.k===1&&side&&suit(id)===1&&gain>0)flash(slot,'pair')
    if(!changed)return
    const old=before.boards[side].indexOf(id)
    if(old>=0&&before.lanes[side][old]!==r){
     const down=(before.lanes[side][old]-r)*(side?-1:1)
     slot.style.setProperty('--shift-origin',Math.sign(down)*85+'%')
     slot.classList.add('fx-shift')
     setTimeout(()=>slot.classList.remove('fx-shift'),950)
    }
    const prior=old<0?basePower[id]:before.values[side][old]
    const diff=value-prior
    if(diff)flash(slot,diff>0?'plus':'minus',(diff>0?'+':'')+diff)
    if(before.boards[1-side].includes(id))flash(slot,'shield')
   })
  }
 }
 if(game.k===3&&fresh&&after.gate!==before.gate){
  const n=after.gate-before.gate
  flash(ui.querySelector('.gateMeter'),n>0?'plus':'minus',(n>0?'+':'')+n)
 }
}

function complication(g){
 const n=g.boards[0].length
 const live=[
  ['Пожар','Каждые 2 карты огонь снимает 1 силу у всех карт случайного ряда с обеих сторон. Тебе +1 за ряд.', 'Карт до огня · '+(2-g.turn%2)],
  ['Октавия','Две карты в твоём Оплоте дают +5. Каждая пара предметов Миллера даёт ему +2.', 'Оплот · '+Math.min(2,fieldLane(g,0,2).length)+'/2'],
  ['Долг маршала','Лидируешь в Авангарде — получаешь +4. Миллер лидирует в Дозоре — получает +3.', 'Шарль · '+(score(g).ranks[0][0]>score(g).ranks[1][0]?'+4':'0')],
  ['Осада','Заклинание наносит 2 урона вратам. Заговор даёт Миллеру +2 и до +3 за твои сильные карты.', 'Карт до выбора · '+(6-g.turn%6)]
 ][g.k]
 if(g.balance===2){
  if(g.k===3)live[1]='Заклинание наносит 2 урона вратам. Заговор даёт Миллеру +2.'
  live[1]+=' '+weaknessRules[g.k]
 }
 if(g.pressure&&(!g.magic?.supply1||pressureLevels(g.k,g.pressureVersion).length))live[2]+=' · Натиск +'+pressureBonus(g)
 const support=g.support?' · Поддержка +'+g.support+(n<3?' с 3 карт':' активна'):''
 return '<button class="condition" data-a="during" aria-label="Осложнение. '+live.join(' ')+support+'. Открыть журнал"><strong>'+live[0]+'</strong><span>'+live[1]+'</span><b>'+live[2]+support+' ›</b></button>'
}
