/* Grimoire of Mardita: original cinematic presentation, patch 036.
   Receives only confirmed public combat data. Never modifies the game. */
window.MarditaCombatFX=(()=>{
 'use strict';
 const TAU=Math.PI*2, clamp=(n)=>Math.max(0,Math.min(1,n)), mix=(a,b,t)=>a+(b-a)*t;
 const tempo=()=>window.GrimoireField?.timing||{spellDuration:2120,abilityDuration:1520,godLead:540,solarLead:790,solarDuration:2100};
 const spellIds=[...Array.from({length:12},(_,i)=>173+i),...Array.from({length:10},(_,i)=>230+i)];
 const profiles={
  173:['#bf8aff','projectile',0],174:['#ff702a','fire',.05],175:['#8bcaff','storm',.30],
  176:['#8aebff','ice',.04],177:['#e4b7ff','dispel',.34],178:['#b17cf5','chains',.06],
  179:['#a8e7ff','wind',.07],180:['#74c5ff','shield',.12],181:['#69ffc4','heal',.15],
  182:['#ffdb85','ward',.04],183:['#fff0ab','raise',.13],184:['#ff4a75','drain',.10],
 230:['#bbf5ff','wind',.07],231:['#a4d5ff','storm',.18],232:['#e4b7f4','dispel',.15],233:['#78ff9b','heal',.10],234:['#ad8dff','raise',.08],235:['#94eaff','shield',.12],236:['#ffdd8a','ward',.10],237:['#9f73e8','chains',.09],238:['#b68bdf','drain',.10],239:['#ff7728','fire',.05]
 };
 const gods={24:'#ff96bc',104:'#ffb11b',105:'#fff4bf',106:'#ff772b',107:'#5cffe4',108:'#ff3049',113:'#cb94ff',114:'#83a0ff',115:'#ffd989',116:'#6edcff',117:'#8cc6ff',118:'#ffb230',119:'#aff944',120:'#e47358'};
 const godIds=Object.keys(gods).map(Number), audioIds=[...spellIds,...godIds];
 const spellAudio={230:179,231:175,232:177,233:181,234:183,235:176,236:182,237:178,238:184,239:174};
 const audioPath=id=>'/cards/'+(godIds.includes(id)?'god-sounds':'combat-sounds')+'/'+(spellAudio[id]??id)+'.mp3';
 const announceAudio=id=>{try{document.dispatchEvent(new CustomEvent('mardita-combat-audio',{detail:{id}}))}catch{}};
 const semantic={hit:['#ff835b','hit'],death:['#f55763','hit'],buff:['#ffda82','ward'],debuff:['#889ff1','dispel'],heal:['#69ffc4','heal'],summon:['#75ead4','raise'],shift:['#96d9ff','wind'],shield:['#87d9ff','shield'],mute:['#b17cf5','chains'],revive:['#fff0ab','raise'],recruit:['#ffda82','ward'],ability:['#baa7f8','projectile']};
 const friend=new Set([24,116,180,181,182,183,192,193,197,198,233,234,235,236]);
 const pool=[...spellIds,74,4,6,22,27,47,67,89,134,108,68,71,81,93,102];
 const colors=['c492ff','ff782e','74afff','83efff','c8acff','ffd272','cadfff','55afff','63ffc2','ffe188','fff4aa','ff395e','97fa56','ffd88d','c093fc','ff82bc','ad62ff','ff9848','65e4cc','f3a5ff','ffe9ac','c72f55','65f2ca','ff925e','ffb871','88ceff','f5c27b'];
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const soundEnabled=()=>{try{return localStorage.getItem('mardita.music')==='on'&&!document.hidden}catch{return false}};
 let ac,priming=false;const buffers=new Map(),activeSounds=new Set();
 function stopSound(){for(const a of activeSounds){try{a.stop?a.stop():a.pause()}catch{}}activeSounds.clear()}
 function prime(){
  if(!soundEnabled())return;
  try{
   const AudioClass=window.AudioContext||window.webkitAudioContext;
   if(!AudioClass)return;
   ac??=new AudioClass();if(ac.state==='suspended')ac.resume().catch(()=>{});
   if(priming)return;priming=true;
   for(const id of audioIds)fetch(audioPath(id)).then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)).then(b=>buffers.set(id,b)).catch(()=>{});
  }catch{}
 }
 function sound(id){
  if(!audioIds.includes(id)||!soundEnabled())return;
  if(activeSounds.size>=2){const first=activeSounds.values().next().value;try{first.stop?first.stop():first.pause()}catch{}activeSounds.delete(first)}
  if(ac?.state==='running'&&buffers.has(id)){
   try{const source=ac.createBufferSource(),gain=ac.createGain();source.buffer=buffers.get(id);gain.gain.value=.58;source.connect(gain);gain.connect(ac.destination);activeSounds.add(source);source.onended=()=>activeSounds.delete(source);source.start();announceAudio(id);return}catch{}
  }
  try{const a=new Audio(audioPath(id));a.volume=.58;activeSounds.add(a);a.onended=()=>activeSounds.delete(a);a.play().then(()=>announceAudio(id)).catch(()=>activeSounds.delete(a))}catch{}
 }
 // The audio file contains its own pre-impact rise: begin at the manifestation's first frame.
 const heardArrivals=new WeakSet();
 function godArrival(slot,id,wait){
  id=Number(id);if(!godIds.includes(id)||!soundEnabled()||heardArrivals.has(slot))return;
  heardArrivals.add(slot);prime();
  const root=slot.getRootNode(),side=slot.querySelector('button')?.dataset.side;
  const start=Math.max(0,wait-(id===104?tempo().solarLead:tempo().godLead)+(id===104?305:150));
  const play=()=>{if(!soundEnabled())return;if(!slot.isConnected&&!root.querySelector?.('.arena .units button[data-x="'+id+'"][data-side="'+side+'"]'))return;sound(id)};
  if(reduced()||start===0)play();else setTimeout(play,start);
 }
 document.addEventListener('click',()=>{if(soundEnabled())prime();else stopSound()},true);
 document.addEventListener('musicchange',()=>{if(soundEnabled())prime();else stopSound()});
 window.addEventListener('storage',e=>{if(e.key==='mardita.music'&&!soundEnabled())stopSound()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSound()});
 window.addEventListener('pagehide',stopSound);
 // Fixed canvas, bounded particle count. All drawing is additive/local; no screen-wide flashing.
 const seed=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
 function line(c,points,width,color,alpha=1){if(width<=0||alpha<=0)return;c.save();c.globalAlpha*=clamp(alpha);c.beginPath();points.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();c.restore()}
 function ring(c,x,y,r,ratio,col,w,a=1,start=0,end=TAU){if(r<.1||a<=0)return;c.save();c.globalAlpha*=clamp(a);c.beginPath();c.ellipse(x,y,r,Math.max(.1,r*ratio),0,start,end);c.strokeStyle=col;c.lineWidth=w;c.stroke();c.restore()}
 function bloom(c,x,y,r,col,a){if(r<.1||a<=0)return;c.save();c.globalAlpha*=clamp(a);const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.24,col+'90');g.addColorStop(1,col+'00');c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()}
 function diamond(c,x,y,r,h,col,alpha){if(alpha<=0)return;c.save();c.translate(x,y);c.rotate(h);c.globalAlpha*=clamp(alpha);c.beginPath();c.moveTo(0,-r);c.lineTo(r*.26,0);c.lineTo(0,r*.42);c.lineTo(-r*.26,0);c.closePath();c.fillStyle=col;c.fill();c.restore()}
 function seal(c,x,y,r,col,a,spin=0,n=12){
  if(r<1||a<=0)return;
  ring(c,x,y,r,.42,col,1.8,a);ring(c,x,y,r*.84,.42,'#fff5db',.8,a*.7);
  for(let k=0;k<n;k++){let h=k*TAU/n+spin,px=x+Math.cos(h)*r,py=y+Math.sin(h)*r*.42;diamond(c,px,py,4.2,h,col,a)}
 }
 function premium(c,profile,a,b,p,scale=1,detail=1){
  const [col,kind]=profile, q=clamp(p/.36), z=clamp((p-.36)/.64), e=1-(1-z)**3, fade=1-z, sn=scale;
  const [x,y]=b,[sx,sy]=a, px=mix(sx,x,q),py=mix(sy,y,q), attack=['projectile','fire','storm','ice','wind','drain','hit'].includes(kind);
  c.save();c.globalCompositeOperation='lighter';
  if(!z){
   const o=attack?[sx,sy]:b, r=(20+32*q)*sn;
   bloom(c,...o,r*1.6,col,.24*Math.sin(Math.PI*q));
   seal(c,o[0],o[1]+14*sn,r,col,.8*(1-q*.6),q*.9,8);
   for(let j=0;j<10;j++){let th=j*TAU/10-q*4,rad=(45-20*q)*sn;diamond(c,o[0]+Math.cos(th)*rad,o[1]+Math.sin(th)*rad,4*sn,th,col,q*.65)}
   if(attack){
    const ang=Math.atan2(y-sy,x-sx);
    for(let k=0;k<8;k++){let f=clamp(q-k*.035),xx=mix(sx,x,f),yy=mix(sy,y,f),w=(1-k/8);bloom(c,xx,yy,(kind==='fire'?18:12)*sn,col,w*.16)}
    bloom(c,px,py,26*sn,col,.72);bloom(c,px,py,9*sn,'#ffffff',.9);
    diamond(c,px,py,17*sn,ang+Math.PI/2,'#fff6e2',.88);
   }
  }else{
   const r=(16+78*e)*sn;
   bloom(c,x,y,(46+62*e)*sn,col,.35*fade);bloom(c,x,y,27*sn,'#fffdf2',Math.exp(-z*13)*.75);
   ring(c,x,y,r,.56,col,2.4*sn,fade*.9);ring(c,x,y,r*.74,.56,'#fff4d5',1*sn,fade*.75);
   for(let j=0;j<(detail>1?34:18);j++){const th=j*2.399+seed(j)*.34,rad=(18+seed(j+77)*86)*e*sn, xx=x+Math.cos(th)*rad,yy=y+Math.sin(th)*rad*(kind==='wind'?.42:.74)+(kind==='fire'||kind==='heal'||kind==='raise'?-44:22)*z*z*sn;
    const size=(2+seed(j+87)*7)*sn*(.4+fade*.6);
    if(kind==='ice'||kind==='dispel'||kind==='shield')diamond(c,xx,yy,size,th+z,col,fade*.9);
    else line(c,[[xx,yy],[xx+Math.cos(th)*size*2,yy+Math.sin(th)*size]],Math.max(.6,size*.19),j%4?col:'#fff9e8',fade*.9);
   }
   if(['shield','ward','raise','heal','chains'].includes(kind)){
    seal(c,x,y+18*sn,Math.max(10,62*sn*e),col,fade*.95,z*2,12);
    const top=y-85*sn*(1-.35*z);
    if(kind==='raise'||kind==='heal'||kind==='ward'){
     for(let j=-2;j<=2;j++){const xx=x+j*13*sn;line(c,[[xx,y+30*sn],[xx+j*6*sn,top]],j===0?2.4:1,col,fade*.7)}
    }else if(kind==='shield'){
     for(let j=0;j<6;j++){const t=j*TAU/6;line(c,[[x+r*.5*Math.cos(t),y+r*.6*Math.sin(t)],[x+r*.5*Math.cos(t+TAU/6),y+r*.6*Math.sin(t+TAU/6)]],2,col,fade*.8)}
    }else for(let j=-3;j<=3;j++)ring(c,x+j*11*sn,y+j*8*sn,6*sn,.66,col,2,fade,0,TAU);
   }
  }
  c.restore();
 }
function magicFX(c,i,a,b,p,returnTo,shatter=false,arrows=3){
 const tau=2*Math.PI, tint='#'+(colors[pool.indexOf(i)]||'baa7f8'),white='#fffaff'
 const clamp=x=>Math.min(1,Math.max(0,x)), rnd=n=>{let v=Math.sin(n*823.73+13)*47351;return v-Math.floor(v)}
 const u=clamp(p/.36), z=clamp((p-.36)/.64), wave=1-(1-z)**3
 const add=([x,y],dx,dy)=>[x+dx,y+dy], polar=(pt,t,r)=>add(pt,Math.cos(t)*r,Math.sin(t)*r)
 const mix=(l,r,t)=>l.map((x,j)=>x+(r[j]-x)*t)
 c.save();c.shadowBlur=0;c.globalCompositeOperation='lighter';c.lineJoin=c.lineCap='round'
 const alpha=c.globalAlpha
 function glow([x,y],r,col=tint,o=1){
  if(r<.1)return
  let g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(.28,col+'72');g.addColorStop(1,col+'00')
  c.fillStyle=g;c.globalAlpha=alpha*clamp(o);c.fillRect(x-r,y-r,2*r,2*r);c.globalAlpha=alpha
 }
 function stroke(pts,w,col=tint,opacity=1,fill=false){
  if(w<=0)return
  c.beginPath();for(let pt of pts)c.lineTo(...pt)
  c.globalAlpha=alpha*clamp(opacity);c.fillStyle=c.strokeStyle=col;c.lineWidth=w
  if(fill)c.fill();else c.stroke();c.globalAlpha=alpha
 }
 function shine(pts,w,col=tint){
  stroke(pts,w*6,col,.09);stroke(pts,w*2.6,col,.33);stroke(pts,w,white,.94)
 }
 function arc(pt,r,h=0,span=tau,ratio=1,w=1,col=tint,o=.8){
  stroke(Array.from({length:41},(_,j)=>add(pt,r*Math.cos(h+j*span/40),r*ratio*Math.sin(h+j*span/40))),w,col,o)
 }
 function shard(pt,h,r,col=tint){
  let l=polar(pt,h+1.57,r*.21),right=polar(pt,h-1.57,r*.21),tip=polar(pt,h,r),foot=polar(pt,h+3.14,r*.43)
  stroke([foot,l,tip,right],1,col,.56,true);stroke([foot,l,tip],.8,white,.79);stroke([right,tip],.6,col)
 }
 function bolt(l,r,seed,w){
  let pts=[l],len=Math.hypot(l[0]-r[0],l[1]-r[1])
  for(let n=1;n<22;n++){
   let f=n/22,d=Math.sin(f*Math.PI)*Math.min(27,len*.17)
   pts.push(add(mix(l,r,f),d*(rnd(seed+n)-.5)*1.8,d*(rnd(seed-n)-.5)))
  }
  pts.push(r);shine(pts,w);return pts
 }
 function trail(l,r,t,bend,w,col=tint){
  let q=f=>add(mix(l,r,f),bend*Math.sin(f*Math.PI),-.32*Math.abs(bend)*Math.sin(f*Math.PI))
  for(let n=15;n>0;n--){
   let v=t-n*.033
   if(v<0||v>1)continue
   stroke([q(v),q(Math.min(1,v+.035))],w*(1-n/16),col,(1-n/16)**2)
  }
  let head=q(clamp(t));glow(head,w*2,col,.6);glow(head,w*.62,white);return head
 }
 const frost=()=>{
  for(let n=0;n<12;n++){
   let h=n*tau/12,r=(18+27*rnd(n))*wave
   let root=polar(b,h,shatter?wave*48:8),tip=polar(root,h,r)
   shard(root,h,r,'#67dfff')
   for(let f of [-1,1])stroke([mix(root,tip,.45),polar(mix(root,tip,.45),h+f*.65,r*.42)],1,'#bdffff')
  }
 }
 if(z){
  glow(b,85,tint,.62*(1-z));glow(b,42,white,Math.exp(-z*14))
  if(shatter)frost()
  for(let n=1;n<=28;n++){
   let h=n*2.4,r=(18+rnd(n)*60)*wave,pt=add(polar(b,h,r),0,z*z*(i===181?-60:20))
   stroke([pt,polar(pt,h,1+7*rnd(-n)*(1-z))],.45+rnd(n),n%4?tint:white,1-z)
  }
 }else glow(a,32,tint,.45)
 if(i===175){
  let top=add(b,-Math.min(170,Math.abs(b[0]-a[0])*.42), -Math.min(330,Math.max(130,b[1]+24))),seed=100*Math.floor(p*26)
  if(u<.55){glow(top,76,tint,u);for(let n=0;n<5;n++)bolt(top,polar(top,n*1.25,45*u),seed+n,.42)}
  else if(z<.55){
   let head=mix(top,b,clamp((u-.55)/.45)),w=z?(.6+.4*Math.cos(30*z))*(1-z):1
   let trunk=bolt(top,head,seed,2.4*w)
   for(let n=3;n<21;n+=3){
    let pt=trunk[n],end=add(pt,(n%2?1:-1)*(20+rnd(n+seed)*45),38*rnd(seed-n))
    let branch=bolt(pt,end,seed+n,.85*w);bolt(branch[9],add(end,14,-14),seed+n+5,.34*w)
   }
   glow(head,57,tint,w);if(z)for(let n=0;n<4;n++)bolt(b,polar(b,n*1.57+p,48),seed+n,.7*w)
  }
 }else if(i===74){
  if(!z){
   for(let n=0;n<20;n++){
    let f=clamp(u-n*.021),q=add(mix(a,b,f),38*Math.sin(f*Math.PI),-56*Math.sin(f*Math.PI))
    glow(add(q,8*Math.sin(n+p*17),0),18+n*.65,'#65bb12',.22*(1-n/20))
    if(n===0){glow(q,11,'#ebff69');shard(q,Math.atan2(b[1]-a[1]+160,b[0]-a[0]-110),15)}
   }
  }else for(let n=1;n<=32;n++){
   let r=rnd(n),q=add(b,(rnd(n+6)-.5)*78*wave,(-18-r*76)*wave+z*z*(n%3?16:125))
   glow(q,12+12*r,'#61bd14',.26)
   if(n%3){arc(q,1+r*4,0,tau,1,.8,'#b1fd43',.65);arc(q,1+r*4,3.8,1,1,1,white)}
   else shard(q,1.57,9*r,'#baff24')
  }
 }else if(i===176){
  let q=mix(a,b,clamp((u-.16)/.84))
  if(z<.28){
   glow(q,36);shine([a,q],3*(1-z*3))
   for(let h of [-1,1]){
    let pts=Array.from({length:50},(_,j)=>add(mix(a,q,j/49),h*Math.sin(j*.38-p*27)*8*Math.sin(j*Math.PI/49),h*Math.cos(j*.38-p*27)*5))
    stroke(pts,1.25,'#98eeff',1-z*3)
   }
   for(let n=0;n<18;n++)shard(add(mix(a,q,(rnd(n)+p*3)%1),20*rnd(-n)-10,0),n+p*5,3+rnd(n)*6)
  }
  if(z)frost()
 }else if(i===173||i===174){
  if(!z)for(let h of i===173?(arrows===1?[0]:arrows===2?[-.65,.65]:[-1,0,1]):[0])trail(a,b,u,74*h,i===174?19:7)
  if(i===174){
   let core=z?b:mix(a,b,u)
   for(let n=0;n<26;n++){
    let q=add(polar(core,2.4*n,(z?wave*64:14)*rnd(n)),0,-(z?44*z:12)*rnd(-n))
    glow(q,10+12*rnd(n),n%3?'#fb3905':'#ffb225',.48*(1-z))
   }
   if(z)arc(b,76*wave,0,tau,.46,2,'#ffb34e',1-z)
  }
 }else if([177,89,178,67,180,181,182,183].includes(i)){
  let r=63-28*u+([177,89].includes(i)?wave*47:0)
  for(let n=0;n<8;n++){
   let h=n*tau/8+(i===89?-1:1)*p*1.8
   arc(b,r,h,.64,1,1.5);shard(polar(b,h,r),h+1.57,6)
  }
  if(i===178||i===67){
   for(let f of [-1,1])for(let n=-5;n<=5;n++){
    let q=add(b,n*7,f*n*7+f*(1-u)*40)
    if(i===67)shard(q,f*.785,6);else arc(q,4.7,0,tau,n%2?.62:1,1.4)
   }
  }else if(i===180){
   for(let n=-3;n<=3;n++)for(let m=-3;m<=3;m++){
    let x=n*12,y=m*14+(n%2)*7
    if(x*x+y*y>1500*u)continue
    let pt=add(b,x,y);stroke(Array.from({length:7},(_,j)=>polar(pt,j*tau/6,7.8)),1,tint,.7);glow(pt,10,tint,.25)
   }
  }else if([181,182,183].includes(i)){
   for(let n=0;n<24;n++){
    let f=(rnd(n)+p)%1,q=add(b,31*Math.sin(n+p*5),44-f*94)
    glow(q,6,tint,.66);stroke([q,add(q,0,i===183?48:5)],1,tint,.5)
   }
   if(i===182)for(let f of [-1,1])for(let n=0;n<7;n++)shard(add(b,f*(13+3*n),12-n*4),-1.57+f*(.3+n*.17),31*u)
   if(i===183)shine([add(b,0,39),add(b,0,-160*u)],3*(1-z))
   if(i===181)for(let f of [-1,1])arc(add(b,0,35-p*70),29,f*p*6,4,.32,1.6)
  }else for(let n=0;n<14;n++)shard(polar(b,n*2.4,r*wave),n*2.4+(i===89?1.57:0),16)
 }else if(i===179||i===68||i===93){
  for(let n=0;n<4;n++){
   let f=clamp((p*3.6-n*.13)),q=mix(a,b,f)
   arc(q,7+f*39+wave*42,0,tau,.5,2,tint,1-z);arc(q,10+f*39+wave*42,3.45,2.5,.5,1,white,1-z)
  }
 }else if(i===184){
  for(let h of [-1,1])if(!z)trail(a,b,u,h*29,8);else if(returnTo)trail(b,returnTo,z,h*48,9,'#fe2249')
 }else if(i===27||i===108){
  let pts=[add(b,0,48)]
  for(let n=1;n<=18*u;n++)pts.push(add(b,22*rnd(n)-11,48-n*5))
  shine(pts,2.5);if(z)for(let n=0;n<9;n++)shard(polar(b,n*2.4,wave*34),n,17*(1-z))
 }else if(i===22||i===134||i===71||i===81||i===102){
  for(let h of [-1,1]){let q=polar(b,h*p*9,45*(1-u));shine([a,q],.75);if(z)shine([add(b,-31,h*28),add(b,31,-h*28)],1-z)}
 }else if(i===6){
  if(!z)trail(a,b,u,-70,10)
  for(let n=0;n<12;n++)shard(polar(b,n*2.4+p,48*(1-u+z)),n*2.4+p,11)
 }else if(i===4||i===47){
  for(let f of i===47?[-1,0,1]:[0]){
   let l=add(b,-48,f*14+(i===4?36:-42)),r=add(b,43,f*14+(i===4?-36:42))
   shine([mix(l,r,z),mix(l,r,u)],(i===4?3:1.2)*(1-z))
  }
 }
 c.restore()
}
 function capture(ui){
  const map=new Map();
  for(const node of ui.querySelectorAll('.arena .units button.tile[data-x][data-side]')){
   const r=node.getBoundingClientRect();if(r.width&&r.height)map.set(node.dataset.side+':'+node.dataset.x,{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height})
  }
  return map
 }
 function spellSignature(c,id,a,b,p,scale=1){
  if(id<230||id>239)return;
  const col=profiles[id][0],q=clamp((p-.16)/.74),k=Math.sin(Math.PI*q),dx=b[0]-a[0],dy=b[1]-a[1];
  if(k<=0)return;c.save();c.globalAlpha=k*.9;c.strokeStyle=col;c.lineWidth=2*scale;c.shadowColor=col;c.shadowBlur=10*scale;
  const line=pts=>{c.beginPath();pts.forEach(([x,y],j)=>j?c.lineTo(x,y):c.moveTo(x,y));c.stroke()};
  const circle=(x,y,r,ratio=1)=>{c.beginPath();c.ellipse(x,y,Math.max(1,r),Math.max(1,r*ratio),0,0,TAU);c.stroke()};
  const orbit=(n,r,phase=0)=>{for(let j=0;j<n;j++){let t=j*TAU/n+phase;circle(b[0]+Math.cos(t)*r,b[1]+Math.sin(t)*r,3*scale)}};
  let r=(20+55*q)*scale;
  switch(id){
   case 230:for(let j=0;j<5;j++)line(Array.from({length:26},(_,h)=>{let t=h/25;return [a[0]+dx*t,b[1]+dy*(t-1)+Math.sin(t*7-q*9+j)*24*scale+j*7*scale]}));break;
   case 231:for(let j=0;j<3;j++)line(Array.from({length:11},(_,h)=>{let t=h/10;return [a[0]+dx*t+Math.sin(h*4+j*7+Math.floor(p*20))*15*k,a[1]+dy*t+Math.cos(h*3+j)*12*k]}));break;
   case 232:for(let j=0;j<3;j++)circle(b[0],b[1],r*(.5+j*.35),.45);for(let j=0;j<8;j++){let t=j*TAU/8;line([[b[0]+Math.cos(t)*r,b[1]+Math.sin(t)*r],[b[0]+Math.cos(t+.18)*r*1.35,b[1]+Math.sin(t+.18)*r*1.35]])}break;
   case 233:orbit(12,r,-q*2);for(let j=0;j<5;j++){let x=b[0]+Math.sin(j*3)*r*.6,y=b[1]+r*(.7-q*1.5);line([[x-5,y],[x+5,y]]);line([[x,y-5],[x,y+5]])}break;
   case 234:for(const pt of [a,b]){circle(pt[0],pt[1],r,.6);circle(pt[0],pt[1],r*.72,.6)}orbit(8,r,q*4);break;
   case 235:for(let j=0;j<6;j++){let t=j*TAU/6;line([[b[0],b[1]],[b[0]+Math.cos(t)*r,b[1]+Math.sin(t)*r]]);circle(b[0]+Math.cos(t)*r*.65,b[1]+Math.sin(t)*r*.65,5)}circle(b[0],b[1],r);break;
   case 236:circle(b[0],b[1]-18*scale,r,.4);orbit(6,r*.8,q*2);break;
   case 237:circle(b[0],b[1],r*(1-q*.5));orbit(9,r,-q*7);for(let j=0;j<4;j++)circle(b[0],b[1],r*(.35+j*.15));break;
   case 238:for(let j=0;j<3;j++)circle(b[0],b[1],r*(.4+j*.25),.6);line([[b[0]-r*.6,b[1]-r*.6],[b[0]+r*.6,b[1]+r*.6]]);line([[b[0]+r*.6,b[1]-r*.6],[b[0]-r*.6,b[1]+r*.6]]);break;
   case 239:for(let j=-1;j<=1;j++){let t=q;line([[a[0],a[1]+j*10*scale],[a[0]+dx*t,a[1]+dy*t+j*8*scale],[b[0],b[1]]])}break;
  }c.restore()
 }
 function position(ui,side,id,mine,old){
  const key=side===mine?'own':'foe';
  const node=Number.isInteger(id)?ui.querySelector('.arena .units [data-side="'+key+'"][data-x="'+id+'"]'):null;
  if(node){const r=node.getBoundingClientRect();if(r.width&&r.height)return [r.left+r.width/2,r.top+r.height/2]}
  if(Number.isInteger(id)&&old?.has(key+':'+id)){const a=old.get(key+':'+id);return [a.x,a.y]}
  const bar=ui.querySelectorAll('.arena .score')[side===mine?1:0];if(!bar)return null;
  const r=bar.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]
 }
 function classify(fx,changes){
  const i=fx.i,s=fx.s,spell=spellIds.includes(i),targets=new Map();
  function add(side,id,kind,force=false){if(!Number.isInteger(id)||!Number.isInteger(side)||id===i&&side===s&&!force)return;const key=side+':'+id;if(!targets.has(key)||force)targets.set(key,{side,id,kind})}
  const t=friend.has(i)?s:1-s;
  for(const [side,id,a,b] of (spell&&(fx.v!=null||fx.hits?.length||fx.volley?.length||fx.returned!=null||fx.targets?.length)?[]:changes||[])){
   if(a==null){if(id!==i&&side===s)add(side,id,'summon');continue}
   if(b==null){add(side,id,'death');continue}
   if(b!==a)add(side,id,b>a?'buff':'debuff')
  }
  for(const [id,block] of fx.hits||[])add(t,id,block?'shield':'hit',true);
  for(const id of fx.volley||[])add(t,id,'hit',true)
  for(const id of fx.mended||[])add(s,id,'heal',true)
  for(const id of fx.summoned||[])add(s,id,'summon',true)
  for(const [side,id] of fx.rewards||[])add(side,id,'buff',true)
  for(const [side,id] of fx.saves||[])add(side,id,'shield',true)
  for(const [side,id] of fx.deaths||[])add(side,id,'death',true)
  if(fx.returned!=null)add(s,fx.returned,'revive',true)
  if(fx.healed!=null)add(s,fx.healed,'heal',true)
  if(fx.execution!=null)add(1-s,fx.execution,'death',true)
  if(fx.shift)add(t,fx.shift[0],'shift',true)
  for(const [id] of fx.shifts||[])add(t,id,'shift',true)
  for(const id of fx.returns||[])add(1-s,id,'revive',true)
  if(fx.banished!=null)add(t,fx.banished,'debuff',true)
  for(const [id] of fx.retaliations||[])add(s,id,'hit',true)
  if(fx.v!=null)add(t,fx.v,i===61?'recruit':i===178||i===67?'mute':'ability')
  for(const id of fx.targets||[])add(t,id,'ability')
  if(spell&&!targets.size)add(s,i,'ability',true)
  return Array.from(targets.values()).slice(0,12)
 }
 function eventsFrom(prior,g){
  if(!prior||prior.id!==g?.id||!Number.isFinite(prior.step)||g.step<=prior.step)return [];
  const recent=new Map((g.magic?.recent||[]).filter(f=>f.step>prior.step&&f.step<=g.step).map(f=>[f.step,f]));
  const moves=(g.moves||[]).filter(m=>m[0]>prior.step&&m[0]<=g.step&&Number.isInteger(m[3]));
  const events=[];
  for(const [step,,s,i,,changes,summary] of moves){
   const f={...(summary||{}),...(recent.get(step)||{}),step,s,i};
   const targets=classify(f,changes);
   if(targets.length)events.push({f,targets});recent.delete(step);
  }
  for(const f of recent.values()){
   if(!Number.isInteger(f.i)||!Number.isInteger(f.s))continue;const targets=classify(f,[]);
   if(targets.length)events.push({f,targets});
  }
  return events.sort((a,b)=>a.f.step-b.f.step).slice(-5)
 }
 function pveEvent(before,after,g){
  if(!before||!after||before.turn===after.turn||!Number.isInteger(g.played))return [];
  const f=g.magic?.fx;if(!f||f.i!==g.played||!Number.isInteger(f.s))return [];
  const changes=[];
  for(let side=0;side<2;side++)for(const id of new Set([...before.boards[side],...after.boards[side]])){
   const a=before.boards[side].indexOf(id),b=after.boards[side].indexOf(id);
   const v=a<0?null:before.values[side][a],w=b<0?null:after.values[side][b];
   if(v!==w)changes.push([side,id,v,w])
  }
  const targets=classify(f,changes);return targets.length?[{f:{...f,step:after.turn},targets}]:[]
 }
 const running=new WeakMap(),seen=new WeakMap();
 function show(ui,events,mine,old,gameKey){
  if(!events.length||document.hidden||!ui.querySelector('.arena'))return;
  let memory=seen.get(ui);if(!memory||memory.key!==gameKey){memory={key:gameKey,step:-1};seen.set(ui,memory)}
  events=events.filter(e=>e.f.step>memory.step);if(!events.length)return;
  memory.step=Math.max(...events.map(e=>e.f.step));
  // Preserve the active animation across quick turns; cap the pending queue.
  const motion=!reduced(),root=ui.getRootNode();
  const next=events.map(({f,targets})=>{
   const style=profiles[f.i],from=position(ui,f.s,f.i,mine,old),returnTo=Number.isInteger(f.healed)?position(ui,f.s,f.healed,mine,old):null;
   const dest=targets.map(t=>({...t,xy:position(ui,t.side,t.id,mine,old)})).filter(t=>t.xy);
   return {f,style,from,dest,returnTo,duration:motion?(style?tempo().spellDuration:tempo().abilityDuration):Math.min(800,style?tempo().spellDuration:tempo().abilityDuration)}
  });
  const active=running.get(ui);
  if(active?.gameKey===gameKey&&active.motion===motion){active.enqueue(next);return}
  active?.cancel();
  let canvas,c,d=1,raf=0,stopped=false,start,played=-1;
  if(motion){
   canvas=document.createElement('canvas');canvas.setAttribute('aria-hidden','true');
   canvas.dataset.cinematicFx='037';canvas.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:2147483645;width:100vw;height:100vh;mix-blend-mode:screen';
   d=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.ceil(innerWidth*d);canvas.height=Math.ceil(innerHeight*d);c=canvas.getContext('2d');
   if(c){c.scale(d,d);(root===document?(document.fullscreenElement||document.body):root).append(canvas)}
  }
  const prepared=[],marks=[];let total=0,current=0;
  function enqueue(batch){
   const pending=prepared.slice(current+1).concat(batch).slice(-3);
   if(prepared.length){prepared.splice(current+1);marks.splice(current+1);total=marks[current]+prepared[current].duration}
   for(const e of pending){marks.push(total);prepared.push(e);total+=e.duration}
  }
  enqueue(next);
  const control={gameKey,motion,enqueue,cancel(){stopped=true;cancelAnimationFrame(raf);canvas?.remove();if(running.get(ui)===control)running.delete(ui)}};
  running.set(ui,control);
  function frame(now){
   if(stopped||document.hidden||!ui.isConnected||!ui.querySelector('.arena'))return control.cancel();
   start??=now;const elapsed=now-start;let k=marks.length-1;while(k>=0&&marks[k]>elapsed)k--;
   if(k<0||elapsed>=total)return control.cancel();
   current=k;const e=prepared[k],p=clamp((elapsed-marks[k])/e.duration),{f,style,from,returnTo,dest}=e;
   if(style&&k!==played&&p>=style[2]){played=k;sound(f.i)}
   if(c){
    c.clearRect(0,0,innerWidth,innerHeight);
    const scale=Math.max(.56,Math.min(1,innerWidth/720)),detail=dest.length<=2?2:1;
    const multi=dest.length>1;
    for(const [targetIndex,t] of dest.entries()){
     const returned=f.i===184&&t.side===f.s;const pr=returned?semantic.heal:style||semantic[t.kind]||semantic.ability,a=from||t.xy;
     const visualP=clamp(p);
     if(pool.includes(f.i)&&style&&!returned&&targetIndex<3){c.save();c.globalAlpha=.88;magicFX(c,spellAudio[f.i]??f.i,a,t.xy,visualP,returnTo,(f.hits||[]).some(h=>h[0]===t.id&&h[2]),f.volley?.filter(x=>x===t.id).length||1);c.restore()}
     if(targetIndex<6){premium(c,pr,a,t.xy,visualP,scale*(multi?.85:1),detail);spellSignature(c,f.i,a,t.xy,visualP,scale)}
     else {const q=clamp((visualP-.36)/.64);if(q)ring(c,t.xy[0],t.xy[1],(15+35*q)*scale,.65,pr[0],2,1-q)}
    }
   }
   raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame);
 }
 function duel(ui,prior,g,mine,old){show(ui,eventsFrom(prior,g),mine,old,'duel:'+g?.id)}
 function campaign(ui,before,after,g,old,key){show(ui,pveEvent(before,after,g),0,old,'pve:'+key)}
 function cancel(ui){running.get(ui)?.cancel()}
 // Layered seal, light shaft and floating motes behind the existing 14 bespoke manifestations.
 function godLayer(c,id,t){
  const color=gods[id];if(!color||t<0||t>=1)return;
  const e=1-(1-clamp(t/.55))**3,a=Math.sin(Math.PI*t)*.95,impact=clamp((t-.22)/.48);
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha*=a;
  bloom(c,0,0,220,color,.26);bloom(c,0,0,72,'#fff6d8',.52*(1-t));
  const radius=60+112*e;
  seal(c,0,48,radius,color,.95,t*((id%2)?2:-2),16);
  ring(c,0,0,radius*.98,1,color,1.3,.55,-1.7+t,4.2+t);
  ring(c,0,0,radius*1.17,1,'#ffeecc',.7,.45,t,t+4.3);
  for(let i=0;i<32;i++){const h=i*2.399+t*(id%2?1:-1),r=(48+seed(i+id)*135)*e;diamond(c,Math.cos(h)*r,Math.sin(h)*r*.72-75*t,3+seed(i)*6,h,color,.9*(1-t))}
  if(id===24){ // Jeyra: stems, leaves and opening petals, individual growth delays.
   for(let i=0;i<12;i++){
    const th=i*TAU/12,rootX=Math.cos(th)*101,rootY=58+Math.sin(th)*31,g=clamp((t-.10-i%4*.035)/.48);
    if(!g)continue;
    const h=(33+seed(i+24)*60)*g,x=rootX+Math.cos(th)*h*.38,y=rootY-h;
    line(c,[[rootX,rootY],[rootX+Math.cos(th)*h*.15,rootY-h*.45],[x,y]],2.2,'#91e5a3',.9);
    diamond(c,rootX+8*Math.cos(th),rootY-h*.36,12*g,th+.7,'#8dcf83',.9);
    const open=clamp((g-.25)/.75),r=(8+seed(i)*8)*open;
    if(r>0){c.save();c.translate(x,y);for(let j=0;j<7;j++){
     c.save();c.rotate(j*TAU/7+th);c.beginPath();c.ellipse(0,-r*.7,r*.48,r,.0,0,TAU);
     c.fillStyle=j%2?'#ffadc9':'#ffe6e4';c.globalAlpha*=.68;c.fill();c.restore();
    }c.restore();bloom(c,x,y,9*open,'#ffe9a8',.9)}
   }
   for(let i=0;i<18;i++){const th=i*2.399+t*1.3,r=(20+seed(i)*120)*impact;diamond(c,Math.cos(th)*r,Math.sin(th)*r-55*t,5+seed(i)*6,th,'#ffb1d1',.66)}
  }else if(id===104){ // Corona blossoms after the solar descent.
   for(let i=0;i<48;i++){const th=i*TAU/48+t*.28,r=radius*(i%3?1.12:1.55);line(c,[[Math.cos(th)*radius*.56,Math.sin(th)*radius*.56],[Math.cos(th)*r,Math.sin(th)*r]],i%3?.8:2.4,i%3?'#ffc84a':'#fff4c2',.89*(1-t))}
  }else if(id===105){for(let i=0;i<9;i++){let h=i*TAU/9+t*.9,r=radius*.84;diamond(c,Math.cos(h)*r,Math.sin(h)*r,23*e,h,'#fff3c1',.78);line(c,[[0,0],[Math.cos(h)*r*1.2,Math.sin(h)*r*1.2]],1,'#fff4e3',.5)}}
  else if(id===106){for(let i=0;i<32;i++){let h=i*2.4,r=(25+seed(i)*140)*impact,x=Math.cos(h)*r,y=46-Math.abs(Math.sin(h))*r+140*t*t;line(c,[[x,y],[x+Math.cos(h)*14,y-10]],2,i%5?'#ff8b38':'#fff4b1',1-t)}line(c,[[-45,-120+115*e],[24,-40+115*e]],8,'#fff0bd',1-t);line(c,[[-55,-115+115*e],[-16,-146+115*e],[17,-119+115*e]],10,'#ffc47d',1-t)}
  else if(id===107){ring(c,0,0,110*e,1,color,2,.8);for(let i=0;i<8;i++){const h=i*TAU/8-t*2;diamond(c,Math.cos(h)*130*e,Math.sin(h)*130*e,i%2?13:24,h+Math.PI/2,'#b1ffec',.9)}}
  else if(id===108){for(let i=0;i<5;i++){const h=-.85+i*.35;line(c,[[-145*e,-100*e+i*22],[0,i*12],[140*e,95*e-i*16]],5*(1-t),i%2?'#ff3155':'#ffd1bb',.86)}}
  else if(id===113){c.save();c.globalCompositeOperation='source-over';bloom(c,0,0,108*e,'#160d31',.72);c.restore();for(let i=0;i<7;i++){const h=i*TAU/7-t*3;ring(c,0,0,35+i*14*e,1,color,2,.7,h,h+2.6)}}
  else if(id===114){for(let i=0;i<12;i++){const h=i*TAU/12+t*.6,x=Math.cos(h)*radius,y=Math.sin(h)*radius;c.save();c.translate(x,y);c.rotate(h);line(c,[[-7,-8],[0,9],[7,-8],[-7,-8]],1.8,color,.95);line(c,[[-8,2],[8,2]],1.5,'#e1e6ff',.85);c.restore()}}
  else if(id===115){for(let i=0;i<4;i++){const h=i*TAU/4+.75;for(let j=0;j<7;j++){const r=(30+j*21)*e;ring(c,Math.cos(h)*r,Math.sin(h)*r,10*e,j%2?.36:.75,'#ffe0a2',2,.9)}}}
  else if(id===116){for(const sign of [-1,1])for(let i=0;i<12;i++){const x=sign*(34+i*9)*e,y=-55-i*7*e;diamond(c,x,y,24*e,sign*(.45+i*.08),'#b2f3ff',.78*(1-t));bloom(c,x,y+12,7,'#6edcff',.4)}}
  else if(id===117){for(let i=0;i<6;i++){const h=i*TAU/6+t*.14;const pts=Array.from({length:10},(_,j)=>[Math.cos(h)*j*17*e+(seed(i*11+j)-.5)*18,Math.sin(h)*j*17*e+(seed(i*11-j)-.5)*18]);line(c,pts,3,'#9ccfff',.9*(1-t));line(c,pts,1,'#fffaff',.95*(1-t))}}
  else if(id===118){let pts=[[-65,-80],[0,-105],[65,-80],[55,28],[0,85],[-55,28],[-65,-80]].map(([x,y])=>[x*e,y*e]);line(c,pts,5,'#ffb230',.95);line(c,pts,1.2,'#fff1c8',.9);for(let i=0;i<9;i++)diamond(c,(i-4)*16*e,73*e,7*e,0,'#ffe1a0',.85)}
  else if(id===119){for(let i=0;i<28;i++){const h=i*2.399,r=(10+seed(i)*145)*impact,x=Math.cos(h)*r,y=Math.sin(h)*r*.62+100*t*t;ring(c,x,y,2+seed(i+1)*8,1,'#baff52',1.8,.85*(1-t));bloom(c,x,y,10,'#81df26',.36*(1-t))}}
  else if(id===120){for(let i=0;i<16;i++){const h=i*TAU/16+t*.92,r=(46+seed(i)*115)*e,x=Math.cos(h)*r,y=55+Math.sin(h)*r*.43;c.save();c.translate(x,y);c.rotate(h+1.57);c.globalCompositeOperation='source-over';c.fillStyle='#432820';c.beginPath();c.ellipse(0,0,9,5,0,0,TAU);c.fill();c.beginPath();c.ellipse(0,-6,5,4,0,0,TAU);c.fill();c.restore();line(c,[[x,y],[x-Math.cos(h)*13,y-Math.sin(h)*11],[x-Math.cos(h)*22,y-4]],1.5,'#d58c60',.8);bloom(c,x-2,y-2,3,'#ffb37d',.8)}}
  c.restore()
 }
 // Kegador alone gets a full-height sun descent, anchored to his landing tile.
 function solarArrival(host,slot,wait){
  if(reduced()||document.hidden)return;
  const root=host===document?(document.fullscreenElement||document.body):host;
  const canvas=document.createElement('canvas'),c=canvas.getContext('2d');if(!c)return;
  const d=Math.min(1.5,devicePixelRatio||1);canvas.width=innerWidth*d;canvas.height=innerHeight*d;canvas.setAttribute('aria-hidden','true');
  canvas.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:10001;width:100vw;height:100vh;mix-blend-mode:screen';
  root.append(canvas);c.scale(d,d);const start=performance.now()+Math.max(0,wait-tempo().solarLead);
  function frame(now){
   const t=(now-start)/tempo().solarDuration;if(t<0){requestAnimationFrame(frame);return}
   if(t>=1||document.hidden||!root.querySelector('.arena')){canvas.remove();return}
   const target=slot.isConnected?slot:root.querySelector('.arena .units button[data-x="104"][data-side="'+(slot.querySelector('button')?.dataset.side||'own')+'"]');
   if(!target){canvas.remove();return}
   const b=target.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
   c.clearRect(0,0,innerWidth,innerHeight);
   const p=clamp(t/.42),q=p*p*(3-2*p),h=1-clamp((t-.42)/.58),sy=mix(-40,y,q),r=Math.max(18,Math.min(96,innerWidth*.14))*(.8+.2*q);
   c.save();c.globalCompositeOperation='lighter';c.globalAlpha=h;
   const beam=c.createLinearGradient(x,0,x,Math.max(1,sy));beam.addColorStop(0,'#ffc75e00');beam.addColorStop(.8,'#ffd57f66');beam.addColorStop(1,'#fff7c0cc');
   c.fillStyle=beam;c.beginPath();c.moveTo(x-r*.28,0);c.lineTo(x+r*.28,0);c.lineTo(x+r*.85,sy);c.lineTo(x-r*.85,sy);c.closePath();c.fill();
   bloom(c,x,sy,r*3.4,'#ff9b23',.52);bloom(c,x,sy,r*1.55,'#ffdc62',.78);bloom(c,x,sy,r*.72,'#fff9e2',.98);
   for(let i=0;i<36;i++){const a=i*TAU/36+t*.3,rr=r*(1.15+seed(i)*.76);line(c,[[x+Math.cos(a)*r*.73,sy+Math.sin(a)*r*.73],[x+Math.cos(a)*rr,sy+Math.sin(a)*rr]],i%3?1.2:3,'#ffe8a0',.8)}
   if(p===1){const z=1-h;ring(c,x,y,r*(.5+z*2.7),.58,'#ffdc87',3,h);seal(c,x,y+25,r*(.8+z*.8),'#fff0b0',h,z,12)}
   c.restore();requestAnimationFrame(frame)
  }requestAnimationFrame(frame)
 }

 return {capture,duel,campaign,cancel,godLayer,solarArrival,godArrival,profiles,eventsFrom,pveEvent,classify,premium,magicFX,prime,sound};
})();
