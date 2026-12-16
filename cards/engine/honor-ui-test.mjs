import assert from 'node:assert/strict'
import fs from 'node:fs'
const code=fs.readFileSync(new URL('../grimoire.js',import.meta.url),'utf8')
const source=code.slice(code.indexOf('const HonorUI=(()=>{'),code.indexOf('\nfunction paint(){'))
// Ask the server's own unlock rules which achievement number each item checks.
// With zero achievements, only count-based unlocks return false.
const game=fs.readFileSync(new URL('./game.mjs',import.meta.url),'utf8')
const unlocks=Function('earned','total',[
 game.match(/const clues=.*/)[0],
 game.match(/const allowed=clues\.map.*/)[0],
 'return allowed.map((row,t)=>row.map((id,i)=>id||clues[t][i]))'
].join('\n'))(id=>id,()=>0)
const html=Function('assert','verifyPreview','unlocks',`
const images=[],loaded=new Map();
const section={style:{setProperty:(name,value)=>loaded.set(name,value)}};
class Image{set src(path){this.path=path;images.push(this)}}
const cards=Array.from({length:173},(_,i)=>['Карта '+i]);
const s={me:1,hall:{progress:Array(150).fill(0),allowed:[Array(15).fill(false),Array(10).fill(false),Array(20).fill(false)],self:{name:'Герой',skin:[-1,-1,-1,false],n:0},leaders:[],invites:[],crown:false}};
const faces=[{portrait:'./static/av/self.webp'}],face=0,heroArt=h=>h?.portrait?[h.portrait]:[],esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),btn=(a,t,x='',off=false)=>'<button data-a="'+a+'" data-x="'+x+'" '+(off?'disabled':'')+'>'+t+'</button>';
let mode='Достижения',busy=false,request=null,zoom='',paint=()=>{},rpc=(act,payload)=>{request={act,payload}},show=x=>{zoom=x};
const $=()=>({innerHTML:'',focus(){},scrollIntoView(){}});
${source}
assert.equal((HonorUI.render().match(/<article /g)||[]).length,150)
const guideHtml=HonorUI.render()
assert.equal(guideHtml.split('class="honCoins"').length-1,150)
assert(guideHtml.includes('2350 монет'))
assert.equal(guideHtml.split('class="honGuide"').length-1,150)
assert.doesNotMatch(guideHtml,/<br>(undefined|null|)<[/]div>/)
for(const hint of ['минимум на 5 карт','Удерживать · +2','Преследовать','первые 99 достижений','24 часа'])assert(guideHtml.includes(hint),hint)
mode='Персонализация';assert.equal((HonorUI.render().match(/data-a="honTry"/g)||[]).length,16)
assert.equal(images.length,5)
assert.equal(new Set(images.map(img=>img.path)).size,5)
assert(images.reduce((bytes,img)=>bytes+verifyPreview(img.path),0)<350000)
assert.equal(loaded.size,0)
images[0].onload()
assert.equal(loaded.get('--hon-preview-0'),'url('+images[0].path+')')
HonorUI.action('honTry',0);assert.match(HonorUI.render(),/data-a="honApply"[^>]*disabled/)
assert.equal(images.length,5)
HonorUI.action('honZoom',0);assert.equal(images.at(-1).path,'/cards/regalia/0.webp')
assert(zoom.includes('var(--hon-zoom-0,var(--hon-preview-0,'))
images.at(-1).onload()
assert.equal(loaded.get('--hon-zoom-0'),'url(/cards/regalia/0.webp)')
HonorUI.action('honZoom',0);assert.equal(images.length,6)
s.hall.allowed[0][0]=true;assert.doesNotMatch(HonorUI.render(),/data-a="honApply"[^>]*disabled/)
HonorUI.action('honApply',0);assert.deepEqual(request,{act:'dress',payload:{x:[0,-1,-1,false]}})
HonorUI.action('honTab',1);assert.equal((HonorUI.render().match(/data-a="honTry"/g)||[]).length,11)
assert.equal(images.length,8)
assert(images.slice(6).reduce((bytes,img)=>bytes+verifyPreview(img.path),0)<260000)
images[7].onerror()
HonorUI.action('honTry',9);HonorUI.render()
assert.equal(images.length,9)
assert.equal(images.at(-1).path,images[7].path)
HonorUI.action('honZoom',0)
assert.equal(images.at(-1).path,'/cards/regalia/6.webp')
assert(zoom.includes('var(--hon-zoom-6,var(--hon-preview-6,'))
HonorUI.action('honTab',2);assert.equal((HonorUI.render().match(/data-a="honTry"/g)||[]).length,21)
for(let i=0;i<15;i++)assert.equal(HonorUI.back(i).includes('data-hon-fx="'+i+'"'),[2,11,14].includes(i))
// The opponent's hidden hand is a single zoom control, even with the default back.
assert.equal(HonorUI.handBack(2,0),'')
for(const [i,count] of [[2,10],[14,8],[-1,3],[11,1]]){
 const controls=HonorUI.handBack(i,count).split('<button ')
 assert.equal(controls.length,2)
 const hand=controls[1].split('</button>')[0]
 assert(hand.includes('data-a="honFoeBack"')&&hand.includes('data-x="'+i+'"'))
 assert.equal((hand.match(/class="[^"]*foeSleeve[^"]*"/g)||[]).length,count)
}
HonorUI.action('honFoeBack',2)
assert(zoom.includes('Око Мардиты')&&zoom.includes('data-hon-fx="2"')&&zoom.includes('--hon-zoom-0'))
const opponent={id:2,name:'Дуэлянт',skin:[2,1,1,false]}
const badge=HonorUI.badge(opponent,{})
assert(badge.includes('data-a="honPortrait"')&&badge.includes('/cards/avangard-sun.svg'))
assert(!HonorUI.badge(opponent,undefined).includes('self.webp'))
s.hall.self.id=s.me
s.battle={opponent,rivalFace:null}
HonorUI.action('honPortrait',s.me)
assert(zoom.includes('/static/av/self.webp'))
HonorUI.action('honPortrait',2)
assert(zoom.includes('/cards/avangard-sun.svg')&&!zoom.includes('self.webp'))
s.battle.rivalFace={portrait:'./static/av/rival.webp'}
HonorUI.action('honPortrait',2)
assert(zoom.includes('/static/av/rival.webp')&&zoom.includes('Золото Цитадели'))
s.battle=null
const unsafe=HonorUI.badge({...opponent,name:'<img onerror=alert(1)>'},{})
assert(!unsafe.includes('<img onerror')&&(!unsafe.includes('onerror')||unsafe.includes('&lt;img')))
// A stale filter must not hide a linked achievement or change the current fitting.
s.hall.allowed[0][0]=false;s.hall.progress[0]=1;s.hall.progress[78]=7
mode='Достижения'
HonorUI.query('Пепел');HonorUI.filter('yes');HonorUI.action('honGroup',0)
const filtered=HonorUI.render()
mode='Персонализация'
for(const [tab,row] of unlocks.entries())for(const [i,id] of row.entries()){
 HonorUI.action('honTab',tab);HonorUI.action('honTry',i)
 const before=HonorUI.render()
 const links=before.match(/<button [^>]*data-a="honUnlock"[^>]*>/g)||[]
 assert(links.some(link=>link.includes('data-x="'+i+'"')),'Missing unlock link for '+tab+'/'+i)
 HonorUI.action('honUnlock',i);assert.equal(mode,'Достижения')
 const page=HonorUI.render()
 if(typeof id==='number'){
  const current=page.match(/<article [^>]*aria-current="true"[^>]*>/g)||[]
  assert.equal(current.length,1);assert(current[0].includes('data-hon-id="'+id+'"'))
  if(id===79){assert(page.includes('Живая легенда'));assert(page.includes('7 / 15'))}
 }else{
  assert(page.includes('honGoal')&&new RegExp('1 / '+parseInt(id)+'(?![0-9])').test(page))
  assert.equal((page.match(/<article /g)||[]).length,99)
  assert(!page.includes('data-hon-id="1"'))
 }
 assert(page.includes('data-a="honReturn"'))
 HonorUI.action('honReturn');assert.equal(mode,'Персонализация')
 assert(HonorUI.render()===before,'Fitting changed on return for '+tab+'/'+i)
}
mode='Достижения';assert(HonorUI.render()===filtered,'Lost the previous achievement filters')
mode='Доска розыска';assert.match(HonorUI.render(),/Пока нет игроков/)
s.hall.leaders=[{id:2,name:'<img onerror=alert(1)>',n:10,skin:[2,1,1,false],wait:0}];assert.match(HonorUI.render(),/&lt;img/);assert.match(HonorUI.render(),/1 бустер/)
HonorUI.action('honChallenge',2);assert.deepEqual(request,{act:'challenge',payload:{x:2}})
s.guest=true;assert.match(HonorUI.render(),/Войди в аккаунт/)
return true
`)(assert,path=>{
  assert.match(path,/^\/static\/av\/[0-9a-f]{20}\.webp$/)
  return fs.statSync(new URL('../..'+path,import.meta.url)).size
},unlocks)
assert(html)
console.log('Honor UI: 150 achievements, 45 unlock links, 3 animated backs, PvP hands, portrait visibility, fitting, zoom, bounty and guest isolation OK')
