// Run from the repository root with playwright and Chromium. Entirely offline.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const engine=process.env.ENGINE||'../supabase/functions/grimoire-41/game.mjs'
const deck=[38,8,2,175,104,15,3,7,10,12,16,20,18,1,6,9,13,17,19,23]
const fresh=()=>({players:[{me:1,deck,bag:[...deck,9,4],foils:[],packs:0,coins:0,dust:0,wins:0,rev:0,receipts:[],log:[]}],games:[],offers:[],seq:0})
;(async()=>{
 const {run}=await import(engine)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
 for(const [width,height] of [[1280,800],[390,844]]){
  let w=fresh(),errors=[]
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500})
  p.setDefaultTimeout(2500)
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,500))})
  await p.exposeFunction('step',({act,payload})=>{
   const copy=structuredClone(w)
   try{const data=run(copy,1,act,payload);w=copy;return data}
   catch(e){console.error(act,e.stack.slice(0,350));return {error:e.message}}
  })
  await p.route('**/*',r=>{
   const path=new URL(r.request().url()).pathname.slice(1)
   if(!path)return r.fulfill({contentType:'text/html',body:fs.readFileSync('grimoire/index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,'')})
   return (path.startsWith('cards/')||path.startsWith('static/'))&&fs.existsSync(path)?r.fulfill({path}):r.abort()
  })
  const load=async(guest=false)=>{
   await p.goto('https://localhost/')
   await p.evaluate(guest=>{
    const client={auth:{getSession:async()=>({data:{session:guest?null:{user:{id:'fresh'}}}}),onAuthStateChange:()=>{}}}
    window.getNightClient=()=>client
    window.GrimoireBridge={invoke:async(c,s,n,b)=>({data:await window.step(b)})}
   },guest)
   for(const path of ['cards/field-039.js','cards/combat-fx-037.js','cards/grimoire-050.js'])await p.addScriptTag({path})
  }
  const box=p.locator('#baptism'),click=async id=>{
   const btn=box.locator('[data-bt="'+id+'"]')
   await btn.last().click()
   assert(await box.evaluate(b=>b.scrollWidth<=b.clientWidth+1))
  }
  try{
   await load()
   await box.waitFor()
   const before=structuredClone(w.players[0])
   for(const id of ['deck','add','add','fill','deckSave','fight'])await click(id)
   for(const i of [38,8,0,2,18,0,15,175,8,104,3,0]){
    await click('move'+i)
    if(i===104)assert(await box.locator(".btUnit b").evaluateAll(nodes=>nodes.length===5&&nodes.every(el=>el.clientHeight<30)))
    if(process.env.SHOTS&&[8,104].includes(i))await p.screenshot({path:'/tmp/lesson'+width+'-'+i+'.png'})
   }
   assert.match(await box.innerText(),/Победа · 2 : 1/)
   await click('claim')
   await box.getByText(/100 золота/).waitFor()
   await click('exit')
   const after=w.players[0]
   assert.equal(after.coins,before.coins+100)
   assert.equal(after.packs,before.packs+1)
   assert.equal(after.slots[1].cards.length,20)
   for(const k of ['activeSlot','deck','log','wins','tasks','dailies','bag'])assert.deepEqual(after[k],before[k])
   const view=run(w,1,'read',{})
   assert.equal(view.hall.progress[150],1)
   assert.equal(view.hall.allowed[2][20],true)
   console.log(width,'passed',after.lesson)
   const menu=p.locator('[data-bt-menu]:visible').first()
   await menu.click()
   await click('Ветеран')
   await click('Опытный')
   await click('Новичок')
   await click('begin')
   for(const id of ['deck','add','add','fill','deckSave','fight'])await click(id)
   for(const i of [38,8,0,2,18,0,15,175,8,104,0])await click('move'+i)
   assert.match(await box.innerText(),/Повторных наград нет/)
   await click('exit')
   assert.deepEqual(w.players[0].slots,after.slots)
   await p.locator('[data-a=page][data-x="Колода"]').first().click()
   await p.locator('[data-bt-link="38"]').click()
   await p.locator('[data-bt-view="8"].btIn').waitFor()
   await p.locator('[data-bt-filter]').click()
   assert.equal(await p.locator('.deckItem').count(),2)
   await p.locator('[data-bt-clear]').click()
   await p.locator('[data-bt-link="2"]').click()
   await p.locator('[data-bt-view="100"].btMissing').waitFor()
   await p.locator('[data-bt-view="100"].btMissing').click()
   await p.locator("dialog[open] .detail").waitFor()
   await p.locator("dialog[open] .close [data-a=close]").first().click()
   await p.locator('[data-bt-link="13"]').click()
   await p.locator('[data-bt-view="4"].btHave').waitFor()
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/combo'+width+'.png'})
   const good=[38,8,0,2,18,0,15,175,8,104,3,7,10,0]
   const attempt=(act,payload)=>run(w,1,act,{rev:w.players[0].rev,...payload})
   attempt('baptism',{trace:good})
   assert.equal(w.players[0].coins,after.coins)
   assert.equal(w.players[0].packs,after.packs)
   assert.throws(()=>attempt('lessonDeck',{slot:0,deck}))
   assert.throws(()=>attempt('baptism',{trace:[0]}))
   assert.throws(()=>attempt('baptism',{trace:good.slice(0,-1)}))
   assert.throws(()=>attempt('baptism',{trace:good.concat(0)}))
   assert.throws(()=>attempt('baptism',{trace:good.with(8,38)}))
   await p.evaluate(()=>localStorage.clear())
   w=fresh()
   w.players[0].deck=deck.filter(i=>i!==38).concat(4)
   w.players[0].bag=w.players[0].deck.slice()
   await load()
   await box.waitFor()
   const initial=structuredClone(w.players[0])
   await click('deck')
   await click('add')
   await click('exit')
   await load()
   await p.locator('[data-a=page]').first().waitFor({state:'attached'})
   assert.equal(await box.isVisible(),false)
   assert.deepEqual(initial,w.players[0])
   console.log(width,'replay, combinations, invalid claims and skip passed')
   await p.evaluate(()=>localStorage.clear())
   w.players[0].slots=Array.from({length:5},(_,i)=>({name:'Колода '+i,cards:w.players[0].deck.slice()}))
   const occupied=structuredClone(w.players[0].slots)
   await load()
   await p.locator('[data-a=page]').first().waitFor({state:'attached'})
   assert.equal(await box.isVisible(),false)
   const notice=p.locator('dialog[open] [data-a=close]').first()
   if(await notice.isVisible())await notice.click()
   await menu.click()
   await click('begin')
   for(const id of ['deck','add','add','fill','deckSave','fight','move38','exit'])await click(id)
   assert.deepEqual(w.players[0].slots,occupied)
   const unchanged=structuredClone(w)
   await load(true)
   await box.waitFor()
   for(const id of ['deck','add','add','fill','deckSave','fight'])await click(id)
   for(const i of [38,8,0,2,18,0,15,175,8,104,10,7,3,0])await click('move'+i)
   assert.match(await box.innerText(),/Урок пройден/)
   await click('exit')
   assert.deepEqual(w,unchanged)
   console.log(width,'existing player, full slots and guest passed')
   assert.deepEqual(errors,[])
  }catch(e){console.error((await p.locator('#tab-cards').evaluate(a=>a.shadowRoot?.textContent?.slice(-470))),await box.count()?await box.innerText():'missing');throw e}
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
