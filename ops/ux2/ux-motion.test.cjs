const test=require('node:test');
const assert=require('node:assert/strict');
const {transferTarget,swipeDirection,amount,neighbor}=require('../../cards/ux-motion-2.js');
test('only legal transfers between reserve and active draft',()=>{
 for(const a of ['currentCards','reserveCards','arena','hand',null])
 for(const b of ['currentCards','reserveCards','arena','hand',null])
 for(const action of ['add','remove','play','buy',null])
 for(const enabled of [true,false]){
 const expected=enabled&&(a==='currentCards'&&b==='reserveCards'&&action==='remove'||a==='reserveCards'&&b==='currentCards'&&action==='add');
 assert.equal(transferTarget(a,b,action,enabled),expected);
 }
});
test('horizontal swipe threshold, vertical scroll, slow gesture',()=>{
 assert.equal(swipeDirection(-90,10,250),1);
 assert.equal(swipeDirection(90,10,250),-1);
 assert.equal(swipeDirection(40,0,100),0);
 assert.equal(swipeDirection(90,80,100),0);
 assert.equal(swipeDirection(90,0,901),0);
});
test('album only navigates within current filtered list without wrap',()=>{
 assert.equal(neighbor(['9','4','7'],'4',1),'7');
 assert.equal(neighbor(['9','4','7'],'4',-1),'9');
 assert.equal(neighbor(['9','4','7'],'7',1),undefined);
 assert.equal(neighbor(['9','4','7'],'9',-1),undefined);
 assert.equal(neighbor(['9','4','7'],'8',1),undefined);
});
test('wallet animation reads displayed nonnegative exact values only',()=>{
 for(const [input,n] of [['1 234',1234],['✧ 9 001',9001],['◉ 0',0],['—',null],['-3',null],['1.5',null],['9007199254740992',null]])assert.equal(amount(input),n);
});
test('no game APIs, account writes, network calls or game state references',()=>{
 const source=require('fs').readFileSync(require.resolve('../../cards/ux-motion-2.js'),'utf8');
 assert.doesNotMatch(source,/\b(fetch|XMLHttpRequest|WebSocket|localStorage|sessionStorage|supabase|rpc|sendTurn|GrimoireBridge)\b/);
 assert.doesNotMatch(source,/data-a=["'](?:play|pass|buy|writeSlot|approve)/);
 assert.match(source,/prefers-reduced-motion/);
 assert.match(source,/button\.click\(\)/);
});
test('round effects recognize only the rendered round/result titles',()=>{
 const {roundLabel}=require('../../cards/ux-motion-2.js');
 for(const s of ['Раунд 1 / 3','Раунд 2 / 3','Раунд 3 / 3','Победа!','Поражение','Ничья'])assert.equal(roundLabel(s),s);
 for(const s of ['Раунд 4 / 3','Твой ход','Пас','Выбери карту','','Победа'])assert.equal(roundLabel(s),'');
});
