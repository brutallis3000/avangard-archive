// Worker-only experiments. No change to public card data or game saves.
export const defenders=[7,58,101]
export const modes={
  frost:{},current:{}, // ordinary rules, first variant uses Ray of Frost in the slot
  react:{bonus:3}, // each defender present at cast time
  carry:{carry:'any'},
  intact:{carry:'intact'},
  hybrid:{bonus:2,carry:'intact'},
  limited:{carry:'light'},
  light:{bonus:2,carry:'light'},
  order:{bonus:2,carry:'defender'}
}
const get=name=>name==='reworkCounter'?modes.light:modes[name]||modes[name?.replace(/Counter$/,'')]||{}
function eligible(rule,id,base){
 return Boolean(rule.carry)&&(rule.carry!=='light'||base<=5)&&(rule.carry!=='defender'||defenders.includes(id))
}
function receivers(board,status){
 return [...new Set(board.filter(id=>defenders.includes(id)&&!status(id).mute&&!status(id).strip))]
}
export function cast(mode,round,board,status,id){
 const rule=get(mode),target=status(id)
 target.shield=4
 if(rule.carry)target.shieldRound=round
 if(rule.bonus)for(const card of receivers(board,status)){
   const st=status(card)
   st.boostRound=round
   st.shieldBoost=rule.bonus
 }
}
export function remove(st){
 delete st.shieldRound
 delete st.boostRound
 delete st.shieldBoost
}
// Only a living ally still on the same board may cross. Do not assign the
// round's arrays to the next board. The round ledger keeps the original arrays.
export function advance(g,base){
 const rule=get(g.method), next=[[],[]], round=g.rounds.length
 for(let side=0;side<2;side++){
   const states=g.magic.states[side], board=g.boards[side], own=(g.a===1?side===0:side===1)
   let kept=null
   for(const id of board){
     const st=states[id]
     if(st?.shieldRound!==round)continue
     remove(st)
     if(!eligible(rule,id,base(id))||st.d>=base(id))continue
     if(rule.carry!=='any'&&!(st.shield>0)){
       if(own)g.audit.blocked=true
       continue
     }
     if(kept!==null||board.filter(i=>i===id).length!==1)continue
     kept=id
     states[id]={d:st.d,plus:0,mute:!!g.magic.held[side][id]}
     next[side].push(id)
     for(const pile of [g.magic.dead,g.magic.discard])pile[side]=pile[side].filter(x=>x!==id)
     if(own)g.audit.carried={id,round,wounds:st.d}
   }
   for(const id of board)if(id!==kept)g.magic.discard[side].push(id)
 }
 return next
}
function future(g,z,side,id,base){
 const rule=get(g.method)
 if(g.rounds.length>=2||!eligible(rule,id,base)||z.st(side,id).d>=base)return 0
 return Math.max(0,base-z.st(side,id).d)*(rule.carry==='any'?.92:.82)
}
function bonus(g,z,side){
 return get(g.method).bonus&&receivers(g.boards[side],id=>z.st(side,id)).length
}
// When specifically testing counterplay, the responding Raven values
// denying a future survivor using only observable position and public rules.
function denied(state,next,side,profiles){
 const rule=get(state.method), enemy=1-side
 if(!rule.carry||state.rounds.length>=2)return 0
 for(const id of state.boards[enemy]){
   const st=state.magic.states[enemy][id],base=profiles[id][1]
   if(st?.shieldRound!==state.rounds.length+1||!st.shield||!eligible(rule,id,base))continue
   if(!next.boards[enemy].includes(id)||!next.magic.states[enemy][id]?.shield)
     return Math.max(0,base-st.d)
 }
 return 0
}
function sub(src,from,to){
 if(!src.includes(from))throw Error('Missing hook: '+from)
 return src.replace(from,to)
}
export function patchRules(src){
 src=sub(src,'case 180:a.shield=4;break','case 180:globalThis.shieldStudy.cast(duel.method,g.round,own,x=>st(s,x),v);break')
 src=sub(src,'const st=statusOf(ours,i);return Math.max(0,(st.strip?',
   'const st=statusOf(ours,i);if(st.boostRound===g.round)total+=st.shieldBoost;return Math.max(0,(st.strip?')
 src=sub(src,'for(let [s,i] of gone){g.fx.deaths.push','for(let [s,i] of gone){globalThis.shieldStudy.remove(st(s,i));g.fx.deaths.push')
 src=sub(src,'for(const x of lost)if(i===59)','for(const x of lost)globalThis.shieldStudy.remove(st(t,x));for(const x of lost)if(i===59)')
 src=sub(src,'case 89:a.strip=true;a.plus=0;break','case 89:a.strip=true;a.plus=0;delete a.shieldBoost;delete a.boostRound;break')
 return src
}
export function patchGame(src){
 globalThis.shieldStudy={cast,advance,remove,future,bonus,denied}
 if(process.env.SHIELD_PRESSURE==='1'){
   src=sub(src,'const score=gain+defense*.65','const counter=g.method.endsWith("Counter")?globalThis.shieldStudy.denied(state,next,side,profiles):0;const score=gain+defense*.65+counter')
 }
 src=sub(src,'if(guard&&!defense)continue',`
    const later=i===180?globalThis.shieldStudy.future(g,z,side,v,profiles[v][1]):0
    if(guard&&!defense&&!(i===180&&(later||globalThis.shieldStudy.bonus(g,z,side))))continue`)
 src=sub(src,'const score=gain+defense*.65','const score=gain+defense*.65+later')
 src=sub(src,'if(g.magic){arc(g).apply(side,i,target);',`
 if(i===180&&g.turn===1){
   const z=arc(g)
   g.audit.cast={target,round:g.rounds.length+1,passed:g.pass[opp],before:z.score(side)-z.score(opp)}
 }
 if(g.magic){arc(g).apply(side,i,target);
 if(i===180&&g.turn===1){
   const z=arc(g),e=g.audit.cast
   e.swing=z.score(side)-z.score(opp)-e.before
   e.count=g.boards[side].filter(id=>z.st(side,id).boostRound===e.round).length
 }`)
 src=sub(src,'if(g.magic)for(let s of [0,1])g.magic.discard[s].push(...g.boards[s])',
    'const survivors=globalThis.shieldStudy.advance(g,id=>profiles[id][1])')
 src=sub(src,'g.pass=[false,false];g.boards=[[],[]]',`g.pass=[false,false];g.boards=survivors
 if(g.audit.carried?.round===g.rounds.length){
   const me=g.a===1?0:1, z=arc(g)
   g.audit.carried.start=z.score(me)
   if(g.magic.discard[me].includes(g.audit.carried.id)||!g.boards[me].includes(g.audit.carried.id))throw Error('carry')
 }`)
 return src
}
