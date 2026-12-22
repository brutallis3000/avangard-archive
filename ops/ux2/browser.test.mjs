import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
let chromium;try{({chromium}=require('playwright'))}catch{}
const executable=process.env.CHROMIUM_PATH||chromium?.executablePath();
const available=!!chromium&&!!executable&&existsSync(executable);
const modulePath=fileURLToPath(new URL('../../cards/ux-motion-2.js',import.meta.url));
const fixture=`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<section id="tab-cards"></section><script>
 const r=document.querySelector('#tab-cards').attachShadow({mode:'open'});
 r.innerHTML='<style>.tile{width:85px;height:120px}.deckItem{display:inline-grid;margin:6px}#reserveCards,#currentCards{min-height:180px;border:1px solid #ba9;display:block}.detail{display:flex;gap:12px}.detail>.tile{width:180px;height:286px}dialog{background:#15202e;color:white}.vault b{display:inline-block}</style><div class="ui"></div><dialog></dialog>';
 const ui=r.querySelector('.ui'),d=r.querySelector('dialog');let tab='Альбом',current=['1'],reserve=['2','3'];window.calls=[];
 function tile(id,act){return '<button class="tile" data-a="'+act+'" data-x="'+id+'">Карта '+id+'</button>'}
 function deck(ids,act){return ids.map(id=>'<div class="deckItem">'+tile(id,'study')+'<button data-a="'+act+'" data-x="'+id+'" '+(id==='3'?'disabled':'')+'>'+act+'</button></div>').join('')}
 function draw(){ui.innerHTML='<div class="tabs">'+['Альбом','Колода'].map(t=>'<button data-a="page" data-x="'+t+'" class="'+(tab===t?'active':'')+'">'+t+'</button>').join('')+'</div><div class="vault"><button data-a="currency" data-x="coins"><b>100</b></button></div>'+(tab==='Альбом'?'<div id="albumCards">'+['1','2','3'].map(id=>tile(id,'zoom')).join('')+'</div>':'<div id="currentCards">'+deck(current,'remove')+'</div><div id="reserveCards">'+deck(reserve,'add')+'</div>')}
 r.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b||b.disabled)return;let a=b.dataset.a,id=b.dataset.x;
 if(a==='page'){tab=id;draw()}
 if(a==='zoom'){d.innerHTML='<button data-a="close">Закрыть</button><div class="detail">'+tile(id,'close')+'<div>Описание</div></div>';if(!d.open)d.showModal()}
 if(a==='close')d.close();
 if(a==='add'||a==='remove'){window.calls.push([a,id]);if(a==='add'){reserve=reserve.filter(x=>x!==id);current.push(id)}else{current=current.filter(x=>x!==id);reserve.push(id)}draw()}
 });draw();
 </script>`;
async function launch(options,run){
 const browser=await chromium.launch({executablePath:executable,headless:true});
 try {
  const page=await browser.newPage(options);
  await page.route('**/*',route=>route.abort());
  await page.setContent(fixture);
  await page.addScriptTag({path:modulePath});
  await run(page);
 } finally {await browser.close()}
}
test('browser desktop: keyboard album, filtered limits, exact single draft transfer', {skip:!available&&'Chromium/Playwright unavailable'},async()=>{
 await launch({viewport:{width:1440,height:900}},async page=>{
  await page.locator('#albumCards [data-x="1"]').click();
  await page.locator('.gux-swipe-nav').waitFor();
  assert.equal(await page.locator('.gux-swipe-nav button').first().isDisabled(),true);
  await page.locator('.gux-swipe-nav button').last().click();
  await page.locator('dialog .detail [data-x="2"]').waitFor();
  await page.keyboard.press('ArrowRight');
  await page.locator('dialog .detail [data-x="3"]').waitFor();
  await page.locator('dialog > [data-a="close"]').click();
  await page.locator('[data-a="page"][data-x="Колода"]').click();
  await page.locator('#reserveCards .gux-deck-grip[data-x="2"]').waitFor();
  await page.locator('#reserveCards .tile[data-x="2"]').dragTo(page.locator('#currentCards'));
  await page.locator('#currentCards .tile[data-x="2"]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.calls),[['add','2']]);
  assert.equal(await page.locator('#reserveCards .tile[data-x="3"]').evaluate(el=>el.draggable),false);
 });
});
test('browser mobile: dialog bounds, reduced motion and original tap paths', {skip:!available&&'Chromium/Playwright unavailable'},async()=>{
 await launch({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'},async page=>{
  await page.locator('#albumCards [data-x="1"]').tap();
  const dialog=page.locator('dialog[data-gux-inspect]');
  await dialog.waitFor();
  const rect=await dialog.boundingBox();
  assert.ok(rect.width<=390&&rect.height<=844);
  assert.equal(await page.locator('dialog .detail>.tile').evaluate(e=>e.getAnimations().length),0);
  await page.locator('.gux-swipe-nav button').last().tap();
  await page.locator('dialog .detail [data-x="2"]').waitFor();
  await page.locator('dialog > [data-a="close"]').tap();
  await page.locator('[data-a="page"][data-x="Колода"]').tap();
  await page.locator('#reserveCards button[data-a="add"][data-x="2"]').tap();
  await page.locator('#currentCards .tile[data-x="2"]').waitFor();
  assert.deepEqual(await page.evaluate(()=>window.calls),[['add','2']]);
 });
});
