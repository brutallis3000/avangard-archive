const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const deck=[38,8,2,18,15,175,104,3,7,10,12,16,20,1,6,9,13,17,19,23]
const make=()=>({players:[{me:1,deck:deck.slice(),bag:[...deck,4,22],foils:[],packs:0,coins:0,dust:0,wins:0,rev:0,receipts:[],log:[]}],games:[],offers:[],seq:0})
;(async()=>{
 const {run}=await import(process.env.ENGINE||'../supabase/functions/grimoire-41/game.mjs')

 // Server-only adversarial checks on an isolated fresh world, not production.
 {
  const w=make(),player=w.players[0];let g
  const call=(act,b={})=>{const out=run(w,1,act,{rev:player.rev,y:g?.id,step:g?.step,...b});g=out.battle;return out}
  call('read');const original=structuredClone(player)
  function start(){call('lessonStart');call('lockHand',{x:[]})}
  function ready(){if(g.preparing)call('lockHand',{x:[]})}
  function play(x,target){call('play',{x,target})}
  function pass(){call('pass')}
  start();pass();ready();pass();assert(g.done);assert.equal(player.coins,original.coins);assert.equal(player.packs,original.packs)
  for(let n=0;n<2;n++){
   start();play(38);play(8);pass();ready();play(175,7);play(2);pass();ready();play(15);play(104);play(7);play(10);pass()
   assert(g.done&&g.wa===2&&g.wb===1);assert.equal(player.coins,original.coins+100);assert.equal(player.packs,original.packs+1)
   assert.deepEqual(player.log,original.log);assert.deepEqual(player.tasks,original.tasks)
  }
  start();play(38);const id=g.id;call('read');assert.equal(g.id,id);assert.deepEqual(g.boards[0],[38]);call('leave')
  assert.equal(w.games.length,0);assert.equal(player.coins,original.coins+100);assert.equal(player.packs,original.packs+1)
  console.log('Engine: early pass no reward, full repeat idempotent, read resumes, leave isolated')
 }
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']})
 try{
 for(const [width,height,guest] of [[1280,800,false],[390,844,false],[390,844,true]]){
  let w=make(),errors=[],p=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500,reducedMotion:width===1280?'no-preference':'reduce'})
  p.setDefaultTimeout(12000);p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack.slice(0,600))})
  p.on('dialog',d=>d.accept())
  await p.exposeFunction('step',({act,payload})=>{let copy=structuredClone(w);try{const v=run(copy,1,act,payload);w=copy;return v}catch(e){console.error(act,e.message);return {error:e.message}}})
  await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname.slice(1);return !path?r.fulfill({contentType:'text/html',body:fs.readFileSync('grimoire/index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,'')}):fs.existsSync(path)&&path.startsWith('cards/')?r.fulfill({path}):r.abort()})
  async function load(){
   await p.goto('https://localhost/')
   await p.evaluate(guest=>{window.getNightClient=()=>({auth:{getSession:async()=>({data:{session:guest?null:{user:{id:'fresh'}}}}),onAuthStateChange:()=>{}}});window.GrimoireBridge={invoke:async(c,s,n,b)=>({data:await window.step(b)})}},guest)
   for(const path of ['cards/field-039.js','cards/combat-fx-037.js','cards/grimoire-050.js'])await p.addScriptTag({path})
  }
  const coach=p.locator('.lessonCoach'), click=async selector=>p.locator(selector).first().click(), wait=async selector=>p.locator(selector).first().waitFor()
  async function play(i,byrow=true){await click('.hand [data-a=choose][data-x="'+i+'"]');if(byrow){let g=guest?null:w.games[0];await click('.rank.aim')}else await click('.forecast [data-a=play]')}
  async function pass(){await click('[data-a=pass]')}
  async function ready(){await click('[data-a=lockHand]');await p.locator('[data-a=lockHand]').waitFor({state:'hidden'})}
  try{
   await load();await coach.waitFor();assert.match(await coach.innerText(),/Шаг 0/)
   const before=structuredClone(w.players[0])
   await click('[data-a=add].lessonFocus');await click('[data-a=add].lessonFocus');await click('[data-a=supplyFill]');await click('[data-a=writeSlot]')
   await coach.getByText('Шаг 1',{exact:false}).waitFor();await click('[data-bt=fight]')
   await wait('.rmTable.lessonTable');await coach.waitFor();await wait('[data-a=lockHand]')
   assert.equal(await p.locator('.hand [data-a=choose]').count(),10)
   await ready();await play(38);await play(8)
   await wait('.rank .tile[data-x="8"]')
   if(!guest){assert.deepEqual(w.games[0].boards[0],[38,8]);await load();await wait('.rmTable.lessonTable');assert.deepEqual(w.games[0].boards[0],[38,8])}
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/real-baptism-'+width+'-r1.png'})
   await pass();await ready()
   await click('.hand [data-a=choose][data-x="175"]');await wait('.readyTarget[data-x="7"]')
   if(process.env.SHOTS)await p.screenshot({path:'/tmp/real-baptism-'+width+'-spell.png'})
   await click('.readyTarget[data-x="7"]');await play(2);await pass();await ready()
   await click('[data-bt=hints]');assert.match(await coach.innerText(),/Подсказки скрыты/);await click('[data-bt=hints]')
   await play(15);await play(104);await play(7);await play(10);await pass()
   await wait('.finalReview');assert.match(await p.locator('.match h2').innerText(),/Победа/)
   assert.equal(await coach.count(),0)
   if(!guest){
    const after=w.players[0];assert.equal(after.coins,before.coins+100);assert.equal(after.packs,before.packs+1);assert.equal(after.lesson,'done')
    assert.deepEqual(after.log,before.log);assert.deepEqual(after.deck,before.deck);assert.deepEqual(after.tasks,before.tasks);assert.deepEqual(after.dailies,before.dailies)
    assert.equal(after.slots[1].cards.length,20);assert.equal(w.games.length,0)
   }
   await click('.finalReview [data-a=turnLog]');await wait('dialog[open] .turns');await click('dialog[open] .close [data-a=close]')
   await click('.finalNext');await wait('.lessonTable');await ready();await click('[data-bt=abandon]');await click('dialog[open] [data-a=approve]');await p.locator('.lessonTable').waitFor({state:'hidden'})
   if(!guest){
    assert.equal(w.players[0].coins,before.coins+100);assert.equal(w.players[0].packs,before.packs+1);assert.equal(w.games.length,0)
    await click('[data-a=page][data-x="Колода"]')
    await click('[data-bt-link="38"]');await wait('[data-bt-view="8"].btIn');await click('[data-bt-clear]')
    // Re-enter and skip the editor; no saved slot or active deck is overwritten.
    const slots=structuredClone(w.players[0].slots)
    await click('[data-bt-menu]:visible');await click('#baptism [data-bt=begin]');await wait('.lessonCoach');await click('[data-a=add].lessonFocus');await click('[data-bt=skip]')
    assert.deepEqual(w.players[0].slots,slots);assert.deepEqual(w.players[0].deck,before.deck)
   }
   console.log(width,guest?'guest':'new account','real editor, full board, 3 rounds, spell targeting, final view, skip OK')
   assert.deepEqual(errors,[])
  }catch(e){console.error('STATE',await p.locator('#tab-cards').evaluate(el=>el.shadowRoot.innerText?.slice(0,1200)||el.shadowRoot.textContent.slice(-1500)));await p.screenshot({path:'/tmp/lesson-error-'+width+'.png'});throw e}
  await p.close()
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
