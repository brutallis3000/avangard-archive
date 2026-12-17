// Functions are embedded in the lab copy of arc() so all moves and Raven
// forecasts use the same targets, settlement order and actual damage code.
function reward(side,ids,points,exclude=null,direct=false){
 for(const x of B(side)){
   if(x===exclude||divine(x)||ids&&!ids.includes(x))continue
   const o=st(side,x)
   if(o.strip||(o.mute&&ids&&!direct)||power(side,x)<=0)continue
   const n=typeof points==='function'?points(x):points
   if(n<=0)continue
   o.spellBoost=(o.spellRound===g.round?o.spellBoost:0)+n
   o.spellRound=g.round
   ;(g.fx.rewards??=[]).push([side,x,n])
   return true
 }
 return false
}
function castReworked(i,s,t,v,a,own,line,volley,hit){
 const grant=(ids,n,exclude)=>reward(s,ids,n,exclude)
 const heal=(x,amount)=>{
   if(x==null)return 0
   const o=st(s,x),actual=Math.min(amount,o.d)
   if(actual>0){o.d-=actual;if(i===181)(g.fx.mended??=[]).push(x)}
   return actual
 }
 const wounded=(except=null)=>own.filter(x=>x!==except&&!divine(x)&&st(s,x).d>0).sort((x,y)=>st(s,y).d-st(s,x).d)[0]
 switch(i){
 case 173:{
   g.fx.volley=volley.slice()
   let touched=0
   for(const x of new Set(volley)){
     const o=st(t,x),n=volley.filter(y=>y===x).length
     if(o.shield){o.shield=0;g.fx.hits.push([x,2*n,false]);continue}
     for(let j=0;j<n;j++)hit(x,2)
     touched++
   }
   if(touched>=2)grant([4,16,36,80],touched-1)
   break
 }
 case 174:{
   const damaged=new Set()
   for(const x of line)if(hit(x,2)>0)damaged.add(x)
   if(damaged.size>=3)grant([13,160],2)
   break
 }
 case 175:{
   const hurt=a.d>0
   if(hit(v,hurt?6:5)>0&&hurt)grant([74,136],1)
   break
 }
 case 176:hit(v,3);a.fragile=true;break
 case 177:{
   const protection=!!(a.shield||a.ward),before=power(t,v)
   a.shield=0;a.ward=false;a.strip=true;a.plus=0
   delete a.shieldBoost;delete a.boostRound;delete a.spellBoost;delete a.spellRound
   const n=Math.min(2,Math.max(protection?2:0,before-power(t,v)))
   if(n>0&&!grant([67,89],n+1))grant(null,n)
   hit(v,1)
   break
 }
 case 178:{
   const fresh=!a.mute
   g.held[t][v]=true;a.mute=true
   hit(v,4)
   if(fresh)grant([78,72],2)
   break
 }
 case 179:{
   const r=pos(t,v)
   hit(v,r===2?5:3)
   if(r<2){a.lane=r+1;if(power(t,v)>0)grant([111,140],2)}
   break
 }
 case 181:{
   const hp=heal(v,5)
   reward(s,[v],4,null,true)
   if(hp>0){
     grant([10,29],2)
     if(own.includes(116))heal(wounded(v),2)
   }
   break
 }
 case 182:a.ward=true;reward(s,[v],4,null,true);break
 case 183:{
   const dead=g.dead[s].includes(v)
   revive(s,v)
   const damage=Math.max(0,st(s,v).d-Number(!dead))
   g.states[s][v]={d:damage,plus:0,mute:!!g.held[s][v]}
   g.fx.returned=v
   if(dead)grant([91,64],2,v)
   break
 }
 case 184:{
   const amount=Math.floor(Math.min(power(t,v),hit(v,4))/2),x=wounded()
   if(heal(x,amount)>0){g.fx.healed=x;grant([74,136],2)}
   else if(amount>0)grant(null,1)
   break
 }
 default:throw Error('Missing spell '+i)
 }
}
function replace(src,pattern,to){
 if(!src.includes(pattern))throw Error('Missing lab hook '+pattern)
 return src.replace(pattern,()=>to)
}
export function patchRules(src){
 src=replace(src,'const title=i=>cards[i][0]',`const title=i=>cards[i][0]
 const sorcery=!campaign&&duel.method==='reworkCounter'
 ${reward.toString()}
 ${castReworked.toString()}`)
 src=replace(src,'if(st.boostRound===g.round)', 'if(sorcery&&st.spellRound===g.round)total+=st.spellBoost;if(st.boostRound===g.round)')
 src=replace(src,'a.plus-=power(s,i)-1;saved=true', 'a.plus-=power(s,i)-1;if(sorcery)reward(s,[91,64],3,i);saved=true')
 for(const [side,id] of [['s','i'],['t','x']]){
   const call='globalThis.shieldStudy.remove(st('+side+','+id+'));'
   src=replace(src,call,'{const removed=st('+side+','+id+');globalThis.shieldStudy.remove(removed);delete removed.spellBoost;delete removed.spellRound;}')
 }
 src=replace(src,'i===181?st(t,v).d:', 'i===181?st(t,v).d||(sorcery&&!st(t,v).strip):')
 src=replace(src,"i===178?['Герои','Павшие'].includes(cards[v][1]):true", "i===178?['Герои','Павшие'].includes(cards[v][1])||(sorcery&&cards[v][1]==='NPC'&&B(s).some(x=>(x===72||x===78)&&!st(s,x).mute)):true")
 src=replace(src,'const x=ours.at(-1),o=st(s,x)', 'const x=ours.at(-1),o=sorcery?(g.states[s][x]={d:0,plus:0,mute:!!g.held[s][x]}):st(s,x)')
 src=replace(src,'o.fragile=false;n+=2;', 'o.fragile=false;n+=2;if(sorcery)reward(1-t,[159],2);')
 src=replace(src,'if(a)switch(i){', 'if(a&&sorcery&&isSpell(i)&&i!==180)castReworked(i,s,t,v,a,own,line,volley,hit);else if(a)switch(i){')
 src=replace(src,'case 89:a.strip=true;a.plus=0;', 'case 89:a.strip=true;a.plus=0;delete a.spellRound;delete a.spellBoost;')
 return src
}
export function patchGame(src){
 return replace(src,'if(guard&&!defense&&!', "if(guard&&!defense&&!(i===182&&g.method==='reworkCounter')&&!")
}
