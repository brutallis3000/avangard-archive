import assert from 'node:assert/strict'
const R=await import(process.argv.includes('--pve')?'../supabase/functions/grimoire-pve/rules.mjs':'../supabase/functions/grimoire-41/rules.mjs')
let n=0
const equal=(a,b,msg)=>{assert.deepEqual(a,b,msg);n++}
const ok=(a,msg)=>{assert.ok(a,msg);n++}
const game=(a,b,patch=true)=>({magic:{...R.modernMagic(),ladron058:patch},a:1,b:2,opener:1,step:1,rounds:[],pass:[false,false],boards:[a.slice(),b.slice()]})
const play=(g,s,i,v=null)=>{R.arc(g).apply(s,i,v);g.step++}
const god=104
for(const side of [0,1]){
 const enemy=1-side
 const g=game(side? [god,4]:[72,3],side?[72,3]:[god,4])
 let z=R.arc(g)
 for(const i of [230,231,232,238,239])ok(z.options(side,i).includes(god))
 for(const i of [233,234,235,236])ok(!z.options(enemy,i).includes(god))
 // A god with enough damage can be banished; cannot select healthy >8.
 z.st(enemy,god).d=4;ok(z.options(side,237).includes(god))
 play(g,side,237,god);ok(!g.boards[enemy].includes(god))
 play(g,side,236,[3]);ok(g.boards[enemy].includes(god));equal(g.magic.fx.returns,[god])
 // No second strike when concentration returns a god or another card is played.
 equal(R.arc(g).st(side,72).ladronAttackRound,1)
 const p=R.arc(g).health(enemy,god),pos=R.arc(g).pos(enemy,god)
 play(g,side,230,[god]);equal(R.arc(g).health(enemy,god),p-2);equal(R.arc(g).pos(enemy,god),pos)
 play(g,side,239,[god,god,god]);ok(!g.boards[enemy].includes(god));ok(g.magic.dead[enemy].includes(god))
}
{
 const g=game([3],[god,4]);let z=R.arc(g)
 for(const id of [230,231,232,237,238,239,175])ok(!z.options(0,id).includes(god))
 play(g,0,72);z=R.arc(g);equal(z.st(1,god).d,2);equal(g.magic.fx.ladronHits,[[1,god,2]])
 z.st(0,72).mute=true
 for(const id of [230,231,232,237,238,239,175])ok(!R.arc(g).options(0,id).includes(god))
}
{
 const g=game([3],[4,15,12]);const z=R.arc(g),strong=g.boards[1].slice().sort((x,y)=>z.power(1,y)-z.power(1,x))[0]
 play(g,0,72);equal(R.arc(g).st(1,strong).d,2);equal(g.magic.fx.ladronHits,[[1,strong,2]])
 play(g,1,16);ok(!g.magic.fx.ladronHits)
 play(g,1,god);equal(R.arc(g).st(1,god).d,0);ok(R.arc(g).options(0,231).includes(god))
}
{
 const g=game([3],[15]);R.arc(g).st(1,15).shield=1;play(g,0,72);equal(R.arc(g).st(1,15).shield,0);equal(R.arc(g).st(1,15).d,1)
}
{
 const g=game([],[]);play(g,0,72);ok(!g.magic.fx.ladronHits);play(g,1,15);equal(R.arc(g).st(1,15).d,2)
}
{
 const g=game([72],[god]);const z=R.arc(g);z.st(1,god).d=4;play(g,0,237,god);g.rounds.push({});R.carryOver(g);ok(g.magic.discard[1].includes(god));ok(!g.boards[1].includes(god))
}
{
 const g=game([3],[god]);play(g,0,72);const hp=R.arc(g).health(1,god);play(g,0,238,[god]);equal(R.arc(g).health(1,god),hp);equal(R.arc(g).power(1,god),Math.max(0,hp-3))
}
{
 const g=game([3],[4,15],false);play(g,0,72);ok(!g.magic.fx.ladronHits);play(g,1,god);equal(R.arc(g).st(1,god).d,2);ok(!R.arc(g).options(0,231).includes(god))
}
console.log(n,'checks passed')
