import {buildRaven,lockHand,ravenTurn} from './game.mjs'
import {cards,cost,checkDeck,divines,divine,isSpell,arc} from './rules.mjs'
const mode=process.argv[2]||'decks',num=+process.argv[3]||100
const stats=initial=>({initial,cards:0,heroes:0,lands:0,fallen:0,support:0,combo:0,links:0,used:[],margin:0})
function mirror(g){
 for(let key of ['boards','hands','stocks','stats','pass','drawn','swaps','spent','prep'])g[key]?.reverse()
 for(let key of ['held','states','dead','discard','casts52'])g.magic[key].reverse()
 ;[g.a,g.b,g.wa,g.wb]=[g.b,g.a,g.wb,g.wa]
 for(let r of g.rounds){[r.left,r.right,r.a,r.b]=[r.right,r.left,r.b,r.a]}
}
const hist={raven:{},flock:{}}
if(mode==='decks'){
 for(let level of ['raven','flock']){
  const counts={},gods={},spells={},os={},combos=new Set(),duplicates={}
  for(let i=0;i<num;i++){const d=buildRaven(level),g=d.find(divine),c=checkDeck(d,undefined,level==='flock'?130:100)
   if(!c.valid||!d.slice(0,10).includes(g)||d.filter(divine).length!==1)throw Error('deck')
   gods[g]=(gods[g]||0)+1;for(const x of d)counts[x]=(counts[x]||0)+1
   const sp=d.filter(isSpell).length;spells[sp]=(spells[sp]||0)+1;os[c.spent]=(os[c.spent]||0)+1
   combos.add(d.slice().sort((a,b)=>a-b).join(','))
  }
  hist[level]={counts,gods,spells,os,unique:combos.size}
 }
}else{
 const out={raven:{w:0,l:0,d:0},flock:{w:0,l:0,d:0}}
 for(let k=0;k<num;k++){
  const da=buildRaven('raven'),db=buildRaven(mode),opener=k%2?1:2
  const g={level:mode,magic:{knights019:true,aura617:true,reserve616:true,balance613:true,balance614:true,supply1:true,pantheon55:true,diplomacy54:true,balance53:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]},boards:[[],[]],pass:[false,false],rounds:[],a:1,b:2,opener,starter:opener,turn:opener,step:0,id:1,tactical:true,stats:[stats(da),stats(db)],hands:[da.slice(0,10),db.slice(0,10)],stocks:[da.slice(10),db.slice(10)],swaps:[0,0],drawn:[[],[]],wa:0,wb:0,prep:[false,false]}
  for(let t=0;!g.done;t++){
   if(t>100)throw Error('loop')
   if(g.prep)for(let s of [0,1])if(g.prep&&!g.prep[s])lockHand(g,s,[])
   if(g.turn===1){mirror(g);g.level='raven';ravenTurn(g);mirror(g);g.level=mode}else ravenTurn(g)
  }
  out[mode][g.wa===g.wb?'d':g.wb>g.wa?'w':'l']++
  if(k%10===9)console.error(k+1,JSON.stringify(out[mode]))
 }
 hist[mode]=out[mode]
}
console.log(JSON.stringify(hist))
