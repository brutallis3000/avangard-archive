const {chromium}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict')
const deck=[38,8,2,175,104,15,3,7,10,12,16,20,18,1,6,9,13,17,19,23]
const player=me=>({me,deck:[...deck],bag:[...deck],foils:[],packs:0,coins:0,dust:0,wins:0,rev:0,receipts:[],log:[]})
;(async()=>{
 const {run}=await import(process.env.ENGINE||'../supabase/functions/grimoire-41/game.mjs')
 const {arc}=await import((process.env.ENGINE||'../supabase/functions/grimoire-41/game.mjs').replace('game.mjs','rules.mjs'))
 let w
 const call=(id,act,b={})=>run(w,id,act,{rev:w.players[id-1].rev,...b})
 function start(bot=false){w={players:[player(1),player(2)],games:[],offers:[],seq:0};call(1,'read');call(2,'read');call(1,bot?'train':'host',bot?{x:'veteran'}:{});if(!bot)call(2,'join',{x:w.games[0].id});return w.games[0]}
 function playToEnd(bot=false){
  let g=w.games[0]
  for(let n=0;w.games.includes(g)&&n<150;n++){
   if(g.prep){let side=g.prep.findIndex(v=>!v);assert(side>=0);call(side?2:1,'lockHand',{x:[],y:g.id,step:g.step});continue}
   let side=g.turn===g.a?0:1
   assert(!bot||side===0)
   let h=g.hands[side],id=h.find(i=>[38,8,2,15,3,7,10,12,16,20,18,1,6,9,13,17,19,23].includes(i))
   let act=id&&g.boards[side].length<3?'play':'pass'
   let out=call(side?2:1,act,{x:id,target:act==='play'?arc(g).options(side,id)[0]:undefined,y:g.id,step:g.step,review:g.id,playback:false})
   if(!w.games.includes(g))return {g,out,actor:side?2:1}
  }
  throw Error('did not finish')
 }
 let g=start(),id=g.id,finished=playToEnd()
 for(const n of [1,2]){
  let result=call(n,'read',{review:id});assert.equal(result.battle,null);assert(result.finishedBattle.done);assert.deepEqual(result.finishedBattle.boards,finished.g.boards);assert.equal(result.finishedBattle.moves.length,finished.g.moves.length);assert.equal(result.finishedBattle.result,w.players[n-1].log[0].result)
  assert.equal(call(n,'read').finishedBattle,null)
  assert.equal(call(n,'read',{review:id+1}).finishedBattle,null)
 }
 assert.equal(finished.out.finishedBattle.id,id);let rewards=w.players.map(p=>[p.coins,p.wins,p.log.length]);call(1,'read',{review:id});call(2,'read',{review:id});assert.deepEqual(w.players.map(p=>[p.coins,p.wins,p.log.length]),rewards)
 g=start();call(1,'leave',{y:g.id});assert.equal(call(2,'read',{review:g.id}).finishedBattle.result,2);assert.equal(call(1,'read',{review:g.id}).finishedBattle,null)
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']})
 try{
 for(const [width,height,bot] of [[1280,800,false],[390,844,false],[1280,800,true],[390,844,true]]){
  g=start(bot);let errors=[]
  let p=await browser.newPage({viewport:{width,height},hasTouch:width<500,isMobile:width<500})
  p.setDefaultTimeout(4500);p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  await p.exposeFunction('step',({act,payload})=>{try{return call(1,act,payload)}catch(e){return {error:e.message}}})
  await p.route('**/*',r=>{let path=new URL(r.request().url()).pathname.slice(1);return !path?r.fulfill({contentType:'text/html',body:fs.readFileSync('grimoire/index.html','utf8').replace(/<script[\s\S]*?<\/script>/g,'')}):fs.existsSync(path)&&path.startsWith('cards/')?r.fulfill({path}):r.abort()})
  await p.goto('https://localhost/')
  await p.evaluate(()=>{const client={auth:{getSession:async()=>({data:{session:{user:{id:'fresh'}}}}),onAuthStateChange:()=>{}}};window.getNightClient=()=>client;window.GrimoireBridge={invoke:async(c,s,n,b)=>({data:await window.step(b)})};localStorage.setItem('av_grimoire_hunt_launch_v1_fresh','1');localStorage.setItem('av_grimoire_patch_43_seen_fresh','1')})
  await p.addScriptTag({path:'cards/field-039.js'});await p.addScriptTag({path:'cards/combat-fx-037.js'});await p.addScriptTag({content:fs.readFileSync('cards/grimoire-050.js','utf8').replace('paint();rpc()\n})();','window.reviewTest={rpc};paint();rpc()\n})();')})
  await p.locator('[data-a=page][data-x="Дуэль"]').first().click()
  await p.locator('.arena').waitFor()
  if(bot){
   // Drive the real server to completion while keeping the final response for the browser.
   let end=playToEnd(true);await p.exposeFunction('finishedBot',()=>end.out);
   await p.evaluate(async()=>{window.GrimoireBridge.invoke=async()=>({data:await window.finishedBot()});await window.reviewTest.rpc('read');window.GrimoireBridge.invoke=async(c,s,n,b)=>({data:await window.step(b)})});finished=end
  }else{finished=playToEnd();await p.evaluate(()=>window.reviewTest.rpc('read'))}
  await p.locator('.finalReview').waitFor()
  assert.match(await p.locator('.finalReview').innerText(),/Последний ход/)
  assert.match(await p.locator('.finalReview').innerText(),/Последняя карта/)
  const score=finished.g.rounds.at(-1),scores=await p.locator('.arena .score > b').allTextContents()
  assert.deepEqual(scores.map(Number),[score.b,score.a]);console.log(width,bot?'bot':'pvp','final round',score.a,score.b,'displayed',scores)
  assert.equal(await p.locator('[data-a=stop]').innerText(),'К столам')
  assert((await p.locator('[data-a=stop]').boundingBox()).height>=40)
  await p.locator('.finalReview [data-a=turnLog]').click()
  await p.locator('dialog[open] .turns').waitFor()
  await p.locator('dialog[open] .close [data-a=close]').first().click()
  await p.evaluate(()=>window.reviewTest.rpc('read'))
  await p.locator('.finalReview').waitFor()
  if(process.env.SHOTS)await p.screenshot({path:'/tmp/review-'+width+'-'+bot+'.png'})
  await p.locator('.finalNext').click()
  await p.waitForFunction(()=>!document.querySelector('#tab-cards').shadowRoot.querySelector('.finalReview'))
  assert(bot?w.games.some(t=>t.level==='veteran'):w.queue.some(t=>t.id===1))
  assert(!await p.locator('.finalReview').count())
  await p.close();assert.deepEqual(errors,[])
 }
 }finally{await browser.close()}
 console.log('PvP final frame both players, concede, reward idempotency, desktop/mobile exit and next: OK')
})().catch(e=>{console.error(e);process.exitCode=1})
