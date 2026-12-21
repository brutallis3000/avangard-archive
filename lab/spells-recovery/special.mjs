import * as R from './rules.mjs'
import {writeFileSync} from 'node:fs'
const spell=R.isSpell,unit=R.allIds.filter(i=>!spell(i)&&!R.divine(i)),base=i=>R.profiles[R.printedId(i)]?.[1]||0
const old=R.spellIds.slice(0,12),fresh=R.spellIds.slice(-10)
const cores=[[7,58,101,192,197,137],[111,140,17,93,188,109],[4,16,36,80,133],[10,29,65,193,198],[26,95,120,185,186,187],[6,7,25,55,75,82],[109,110,111,112,133,134,136,137,138,140],[]]
const themes=[[180,182,206,204],[179,201,205],[207,208,209],[181,204,184],[174,202,203],[173,175,210],[177,178,183],fresh]
let seed
function rng(){seed=(seed+0x6d2b79f5)>>>0;let t=seed;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
const pick=a=>a[Math.floor(rng()*a.length)]
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function unique(a){return [...new Set(a)]}
const price=(i,trial)=>R.cost(i)+(trial===1&&i===204?1:0)
function deck(theme,variant,god,forced){
 const pool=variant?unique([...themes[theme],...fresh,...old]):old
 const wanted=variant?unique([...themes[theme].filter(i=>variant||i<201),forced,...shuffle(pool)]).filter(Boolean):shuffle(old)
 let spells=variant?unique([forced,...shuffle(themes[theme]),...shuffle(pool)]).filter(i=>i&&pool.includes(i)).slice(0,4):wanted.slice(0,4)
 let d=god?[god,...spells]:spells.slice()
 let core=shuffle(cores[theme]).filter(i=>unit.includes(i)).slice(0,5)
 for(const i of core)if(!d.includes(i)&&d.reduce((n,x)=>n+price(x,variant),0)+price(i,variant)+unit.filter(x=>x!==i&&!d.includes(x)).map(x=>price(x,variant)).sort((a,b)=>a-b).slice(0,19-d.length).reduce((a,b)=>a+b,0)<=100)d.push(i)
 for(const i of shuffle(unit).concat(shuffle(unit).sort((a,b)=>price(a,variant)-price(b,variant)))){
   if(d.length===20)break
   if(!d.includes(i)&&d.reduce((n,x)=>n+price(x,variant),0)+price(i,variant)+unit.filter(x=>x!==i&&!d.includes(x)).map(x=>price(x,variant)).sort((a,b)=>a-b).slice(0,19-d.length).reduce((a,b)=>a+b,0)<=100)d.push(i)
 }
 if(d.length!==20||!R.checkDeck(d).valid||d.reduce((n,x)=>n+price(x,variant),0)>100)throw Error('deck '+d)
 return d
}
// Common deck pairs across old and new experimental versions. Price uses stricter previous budget.
const cases=[]
seed=813249
for(let k=0;k<2000;k++){
 const th=k%3,enemyTheme=(k*7+Math.floor(k/8))%8
 const god=k%5===0?null:R.divines[Math.floor(k/8)%14],oppGod=k%7===0?null:pick(R.divines)
 const forced=pick([[204,206],[201,205],[207,208,209]][th])
 const exp=deck(th,1,god,forced),control=deck(th,0,god),opponent=deck(enemyTheme,0,oppGod)
 const optimized=exp.slice();
 if(optimized.includes(204)){
  const protectedCore=new Set(cores[th])
  const upgrade=optimized.filter(i=>!spell(i)&&!R.divine(i)&&!protectedCore.has(i)).flatMap(i=>unit.filter(j=>!optimized.includes(j)&&R.cost(j)===R.cost(i)+1&&base(j)>base(i)).map(j=>({i,j,adv:base(j)-base(i)+Number(R.row(j)===R.row(i))*.5}))).sort((a,b)=>b.adv-a.adv)[0]
  if(upgrade&&optimized.reduce((n,x)=>n+R.cost(x),0)<100)optimized[optimized.indexOf(upgrade.i)]=upgrade.j
 }
 if(!R.checkDeck(optimized).valid)throw Error('optimized deck')
 cases.push({th,enemyTheme,god,oppGod,forced,exp,control,optimized,opponent})
}
function opening(d){const a=shuffle(d),g=a.findIndex(R.divine);if(g>=10){const k=Math.floor(rng()*10);[a[g],a[k]]=[a[k],a[g]]}return [a.slice(0,10),a.slice(10)]}
function swap(g,s,n){let h=g.hands[s],r=g.stocks[s];const weak=h.filter(i=>!R.divine(i)&&(i===183||i===177||i===178||(!spell(i)&&base(i)<4))).slice(0,n);for(const i of weak){if(!r.length)break;h[h.indexOf(i)]=r.pop();r.unshift(i)}}
function plans(z,g,s,i){
 if(i===60)return [null]
 if(i===173){const ids=z.options(s,i);return ids.length===1?[[ids[0],ids[0]]]:ids.length>1?[[ids[0],ids[0],ids[1]],[ids.at(-1),ids.at(-1),ids[0]]]:[]}
 if(i===198){const ids=z.options(s,i);return ids.length? [ids.slice(0,2)]:[]}
 if(i>=201&&i<=210)return z.plans(s,i)
 const ids=z.options(s,i)
 return ids.length?ids:spell(i)?[]:[null]
}
function value(z,g,s,i,v,late){
 const t=1-s,b=g.boards[t],own=g.boards[s],status=x=>z.st(s,x),enemy=x=>z.st(t,x)
 const hp=x=>Math.max(1,base(x)-(enemy(x).d||0)),hit=(x,n)=>Math.min(n,Math.max(0,hp(x))) - Math.min(enemy(x).shield||0,n)*.65
 const line=x=>b.filter(y=>z.pos(t,y)===z.pos(t,x)&&!R.divine(y))
 if(!spell(i)){
   let val=base(i)+.9+(R.divine(i)?4:0)
   if([7,58,101,111,140,109,133].includes(i))val+=own.length||!late?1.4:0
   if([74,6,22,47,59,61,67,89,191,189,196].includes(i)&&v!=null)val+=i===61?2*hp(v):i===59?hp(v):2
   if(i===24&&v!=null)val+=base(v)
   if(i===134&&z.duelTarget(s)!=null)val++
   return val
 }
 let val=0
 switch(i){
 case 173:case 210:val=v.reduce((n,x)=>n+hit(x,2),0);break
 case 174:val=line(v).reduce((n,x)=>n+hit(x,2),0);break
 case 175:val=hit(v,enemy(v).d?6:5);break
 case 176:val=hit(v,3)+(!late?1.2:0);break
 case 177:val=1+(enemy(v).plus||0)+(enemy(v).spellBoost||0)+(enemy(v).shield||0)*.7+(enemy(v).ward?2:0)+(enemy(v).concentrationBuff||0);break
 case 178:val=hit(v,4)+(!enemy(v).mute?1.8:0);break
 case 179:val=hit(v,z.pos(t,v)===2?5:3)+(z.pos(t,v)<2?.9:0)+(own.some(x=>[111,140].includes(x))?2:0);break
 case 180:val=late?0:(status(v).shield?0:3.0)+(base(v)<=5?2.3:0)+own.filter(x=>[7,58,101].includes(x)).length*1.7;break
 case 181:val=4+Math.min(5,status(v).d||0);break
 case 182:val=4+(late?0:status(v).ward?0:1.6);break
 case 183:val=Math.ceil(base(v)/2)+1;break
 case 184:val=hit(v,4)+Math.min(2,Math.max(0,...own.map(x=>status(x).d||0)));break
 case 201:val=v.reduce((n,x)=>n+hit(x,2)+(z.pos(t,x)<2?.8:0),0)+(g.magic.spellTrial===2&&own.some(x=>[111,140].includes(x))?1.6:0);break
 case 202:val=v.reduce((n,x)=>n+hit(x,2),0);break
 case 203:val=v.reduce((n,x)=>n+hit(x,R.cards[R.printedId(x)][1]==='Постройки'?3:2),0);break
 case 204:val=v.reduce((n,x)=>n+Math.min(4,status(x).d||0)+(late?0:status(x).shield?0:.45),0)+(g.magic.spellTrial===2&&!late?own.filter(x=>[7,58,101].includes(x)&&!status(x).shieldBoost).length*2:0);break
 case 205:val=v.length*2+(g.magic.spellTrial===2?1:0)+(g.magic.spellTrial===2&&own.some(x=>[111,140].includes(x))?1.6:0);break
 case 206:val=4+(late?0:Math.max(0,4-(status(v).shield||0))*.65)+(g.magic.spellTrial===2?own.filter(x=>[7,58,101].includes(x)&&!status(x).shieldBoost).length*2:0);break
 case 207:val=v.length*2;break
 case 208:val=z.power(t,v);break
 case 209:val=v.reduce((n,x,k)=>n+Math.min(k===0?3:2,hp(x)),0);break
 }
 if([207,208,209].includes(i)){const c=g.magic.concentration?.[s];if(c)val-=c.id===208?base(c.targets[0]):c.targets.length*2}
 return val
}
function match(a,b,trial,opener,rngSeed,audit){
 seed=rngSeed
 const aa=opening(a),bb=opening(b)
 const g={a:1,b:2,opener:opener+1,step:0,rounds:[],pass:[false,false],boards:[[],[]],hands:[aa[0],bb[0]],stocks:[aa[1],bb[1]],magic:{...R.modernMagic(),spellTrial:trial}}
 swap(g,0,2);swap(g,1,2)
 let w=[0,0],side=opener,sc=[0,0],turns=0
 while(g.rounds.length<3&&Math.max(...w)<2){
  if(g.pass[side]){side=1-side;continue}
  const z=R.arc(g),t=1-side,h=g.hands[side],diff=sc[side]-sc[t],spare=h.length-g.hands[t].length,must=w[t]===1,late=g.pass[t]
  let choice=null,rank=-Infinity
  if(h.length&&!(late&&diff>0)&&!(late&&diff===0&&w[side]>w[t])&&!(g.rounds.length<2&&!must&&!late&&((diff>=9&&spare<=0)||(diff>=6&&spare<0)||(diff< -16&&spare<=0)))&&!(late&&!must&&diff< -20&&spare<=0)){
   for(const i of h){
    for(const v of plans(z,g,side,i)){
     const val=value(z,g,side,i,v,late)
     const score=val-(g.rounds.length<2&&!must?.20*price(i,trial):0)+rng()*.04
     if(late&&diff+val>0&&val>0){const winning=100-price(i,trial)*2-val*.1;if(winning>rank){rank=winning;choice={i,v}}}
     else if(score>rank){rank=score;choice={i,v}}
    }
   }
  }
  if(choice&&rank>0){
   const {i,v}=choice
   if(!side&&spell(i))audit.casts[i]=(audit.casts[i]||0)+1
   const c=g.magic.concentration?.[side]
   z.apply(side,i,v)
   if(!side&&c&&[207,208,209].includes(i))audit.swaps++
   if(!side&&g.magic.fx.returns?.length)audit.returns+=g.magic.fx.returns.length
   if(side===1&&g.magic.fx.retaliations?.length)audit.retaliations+=g.magic.fx.retaliations.length
   h.splice(h.indexOf(i),1);if(!h.length)g.pass[side]=true
   sc=[R.arc(g).score(0),R.arc(g).score(1)]
  }else g.pass[side]=true
  g.step++;if(++turns>65)throw Error('loop')
  if(g.pass.every(Boolean)){
   // Same tactical ties and round progression as live move().
   w[0]+=Number(sc[0]>=sc[1]);w[1]+=Number(sc[1]>=sc[0]);g.rounds.push({a:sc[0],b:sc[1],left:g.boards[0].slice(),right:g.boards[1].slice()})
   if(g.rounds.length>=3||Math.max(...w)>=2)break
   g.boards=R.carryOver(g);g.magic.casts52=[0,0]
   for(let j=0;j<2;j++){const h=g.hands[j],r=g.stocks[j];h.push(...r.splice(0,Math.min(3,10-h.length)));swap(g,j,1)}
   g.pass=[false,false];side=g.rounds.length===1?1-opener:opener;sc=[R.arc(g).score(0),R.arc(g).score(1)]
  }else side=g.pass[t]?side:t
 }
 if(!Number.isFinite(sc[0]+sc[1]))throw Error('Nonfinite score')
 return Math.sign(w[0]-w[1])
}
const [shard='0',shards='1',count='300',folder='.']=process.argv.slice(2)
const record=()=>({n:0,w:0,l:0,d:0,casts:{},swaps:0,returns:0,retaliations:0,themes:Array.from({length:8},()=>[0,0,0]),gods:{}})
const res=[record(),record(),record()]
const begin=Date.now()
for(let k=+shard;k<+count;k+=+shards){
 const variant=k%3,idx=Math.floor(k/3),c=cases[Math.floor(idx/2)%cases.length],r=res[variant],opener=idx%2
 const win=match(variant===2?c.optimized:c.exp,c.opponent,variant===0?1:2,opener,Math.imul(idx+951,2654435761)>>>0,r)
 r.n++;r.w+=Number(win>0);r.l+=Number(win<0);r.d+=Number(win===0);r.themes[c.th][win+1]++
 const god=c.god??'none';(r.gods[god]??=[0,0,0])[win+1]++
 if(r.n%1000===0)writeFileSync(folder+'/part-'+shard+'.json',JSON.stringify({res,elapsed:Date.now()-begin}))
}
writeFileSync(folder+'/part-'+shard+'.json',JSON.stringify({res,elapsed:Date.now()-begin}))
console.log(shard,res.map(a=>[a.n,a.w,a.l,a.d]),Date.now()-begin)
