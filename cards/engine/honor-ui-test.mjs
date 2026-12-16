import assert from 'node:assert/strict'
import fs from 'node:fs'
const code=fs.readFileSync(new URL('../grimoire.js',import.meta.url),'utf8')
const source=code.slice(code.indexOf('const HonorUI=(()=>{'),code.indexOf('\nfunction paint(){'))
const html=Function('assert',`
const cards=Array.from({length:173},(_,i)=>['Карта '+i]);
const s={me:1,hall:{progress:Array(100).fill(0),allowed:[Array(15).fill(false),Array(10).fill(false),Array(20).fill(false)],self:{name:'Герой',skin:[-1,-1,-1,false],n:0},leaders:[],invites:[],crown:false}};
const faces=[],face=0,heroArt=()=>[],esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),btn=(a,t,x='',off=false)=>'<button data-a="'+a+'" data-x="'+x+'" '+(off?'disabled':'')+'>'+t+'</button>';
let mode='Достижения',busy=false,request=null,zoom='',paint=()=>{},rpc=(act,payload)=>{request={act,payload}},show=x=>{zoom=x};
const $=()=>({innerHTML:''});
${source}
assert.equal((HonorUI.render().match(/<article /g)||[]).length,100)
mode='Персонализация';assert.equal((HonorUI.render().match(/data-a="honTry"/g)||[]).length,16)
HonorUI.action('honTry',0);assert.match(HonorUI.render(),/data-a="honApply"[^>]*disabled/)
HonorUI.action('honZoom',0);assert(zoom.includes("regalia/0.webp"))
s.hall.allowed[0][0]=true;assert.doesNotMatch(HonorUI.render(),/data-a="honApply"[^>]*disabled/)
HonorUI.action('honApply',0);assert.deepEqual(request,{act:'dress',payload:{x:[0,-1,-1,false]}})
HonorUI.action('honTab',1);assert.equal((HonorUI.render().match(/data-a="honTry"/g)||[]).length,11)
HonorUI.action('honTab',2);assert.equal((HonorUI.render().match(/data-a="honTry"/g)||[]).length,21)
mode='Доска розыска';assert.match(HonorUI.render(),/Пока нет игроков/)
s.hall.leaders=[{id:2,name:'<img onerror=alert(1)>',n:10,skin:[2,1,1,false],wait:0}];assert.match(HonorUI.render(),/&lt;img/);assert.match(HonorUI.render(),/1 бустер/)
HonorUI.action('honChallenge',2);assert.deepEqual(request,{act:'challenge',payload:{x:2}})
s.guest=true;assert.match(HonorUI.render(),/Войди в аккаунт/)
return true
`)(assert)
assert(html)
console.log('Honor UI: 100 achievements, 15 backs, 10 frames, 20 titles, locked apply, zoom, bounty and guest isolation OK')
