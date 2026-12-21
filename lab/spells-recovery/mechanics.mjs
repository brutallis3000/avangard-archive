import assert from 'node:assert/strict'
import * as R from './rules.mjs'
let checks=0
function ok(x,msg){assert.ok(x,msg);checks++}
function eq(a,b,msg){assert.deepEqual(a,b,msg);checks++}
function game(a,b,trial=2){return {magic:{...R.modernMagic(),spellTrial:trial},a:1,b:2,opener:1,step:1,rounds:[],pass:[false,false],boards:[a.slice(),b.slice()]}}
function play(g,s,id,v){R.arc(g).apply(s,id,v);g.step++}
for(const side of [0,1])for(const trial of [1,2]){
 const g=game([7,58,101,111,140,12],[3,4,8,15],trial),s=side,t=1-s
 // Every new spell has a valid target plan and updates effect history.
 for(const id of R.spellIds.slice(-10)){
   const h=game([7,58,101,111,140,12],[3,4,8,15],trial)
   const z=R.arc(h),p=z.plans(s,id)[0];
   ok(p!==undefined,id)
   play(h,s,id,p);eq(h.magic.fx.i,id);ok(Number.isFinite(R.arc(h).score(s)+R.arc(h).score(t)))
 }
}
{
 const g=game([7,58,101,111,140,12],[3,4,8,15])
 let z=R.arc(g); const v=12;z.st(0,v).d=2;
 play(g,0,204,[v]);eq(z.st(0,v).d,0);eq(z.st(0,v).shield,1)
 for(const i of [7,58,101])eq(z.st(0,i).shieldBoost,2)
 play(g,0,206,7);for(const i of [7,58,101])eq(z.st(0,i).shieldBoost,2)
 play(g,0,205,[[12,(z.pos(0,12)+1)%3],[101,(z.pos(0,101)+1)%3]])
 eq(z.st(0,12).spellBoost,3);eq(z.st(0,101).spellBoost,2);eq(z.st(0,111).spellBoost,2)
 play(g,0,201,[3]);eq(z.st(0,111).spellBoost,2)
}
{
 const g=game([3,8,15],[4,12,16]);let z=R.arc(g)
 play(g,0,207,[3,8]);eq(z.st(0,3).concentrationBuff,2)
 play(g,1,209,[3,8]);eq(z.st(0,3).concentrationDebuff,-3)
}
{
 const g=game([3,8,15],[4,12,16]);let z=R.arc(g)
 play(g,0,207,[3,8]);play(g,1,209,[3,8]);eq(z.st(0,3).concentrationBuff,2);eq(z.st(0,3).concentrationDebuff,-3)
 play(g,0,208,12);eq(z.st(0,3).concentrationBuff,undefined);eq(z.st(0,3).concentrationDebuff,-3);ok(!g.boards[1].includes(12));
 play(g,0,207,[3]);ok(g.boards[1].includes(12));eq(g.boards[1],[4,12,16]);eq(g.magic.fx.returns,[12]);
 play(g,1,207,[4]);eq(z.st(0,3).concentrationDebuff,undefined);eq(z.st(0,3).concentrationBuff,2)
}
{
 const g=game([3,8,15],[4,12,16]);play(g,0,208,12);g.rounds.push({});const b=R.carryOver(g);eq(g.magic.concentration,[null,null]);ok(g.magic.discard[1].includes(12));ok(!b[1].includes(12));
}
{
 const g=game([7,6],[8,15]);let z=R.arc(g);
 const p=z.power(0,6);play(g,1,209,[6]);eq(R.arc(g).power(0,6),p,'protected row ignores Bane')
}
{
 const g=game([3],[4,8]);const z=R.arc(g);play(g,0,206,3);eq(z.st(0,3).shield,4);play(g,1,175,3);eq(z.st(0,3).shield,0);eq(g.magic.fx.retaliations,undefined)
}
{
 const g=game([3,8],[4,12]);const z=R.arc(g);assert.throws(()=>play(g,0,202,[4,4]));checks++;assert.throws(()=>play(g,0,205,[[3,z.pos(0,3)]]));checks++;assert.throws(()=>play(g,0,208,3));checks++;
}
for(const god of R.divines){
 const g=game([god,7,111,12],[4,8,15,104])
 for(const id of [201,202,203,208,209,210])ok(!R.arc(g).options(0,id).includes(104))
 for(const id of [204,205,206,207])ok(!R.arc(g).options(0,id).includes(god))
 for(const id of R.spellIds.slice(-10)){const h=structuredClone(g),p=R.arc(h).plans(0,id)[0];if(p!==undefined){play(h,0,id,p);ok(Number.isFinite(R.arc(h).score(0)+R.arc(h).score(1)))}}
}
{
 const g=game([3],[8,15]);play(g,0,206,3);play(g,1,74,3);
 ok(g.magic.fx.retaliations?.length===1);eq(g.magic.fx.retaliations[0][0],74);eq(g.magic.fx.retaliations[0][1],4)
}
{
 const g=game([3],[8,15]);play(g,0,206,3);play(g,1,173,[3,3]);eq(R.arc(g).st(0,3).agathys,undefined);eq(R.arc(g).st(0,3).shield,0)
}
{
 const old=game([3],[50],1),candidate=game([3],[50],2);
 eq(R.arc(old).power(1,50),9);ok(R.arc(old).options(0,208).includes(50));ok(!R.arc(candidate).options(0,208).includes(50))
}
{
 const g=game([7,3],[8,-1008,15]);let z=R.arc(g);
 play(g,0,208,-1008);ok(g.boards[1].includes(8));ok(!g.boards[1].includes(-1008));
 play(g,0,207,[3]);eq(g.boards[1],[8,-1008,15]);
}
console.log(checks,'mechanic assertions OK')
