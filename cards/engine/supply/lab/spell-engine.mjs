// Interactive test entry point, isolated from the website and existing saves.
// Uses the same game and rule hooks as the win-rate benchmark, without any
// speed optimisations or automatic moves. No connection to user accounts.
import {readFileSync} from 'node:fs'
import {checkDeck} from './index.mjs'
import * as shield from './shield-hooks.mjs'
import * as spell from './spell-effects.mjs'
const asModule=src=>'data:text/javascript;base64,'+Buffer.from(src).toString('base64')
const load=file=>readFileSync(new URL('./baseline/'+file,import.meta.url),'utf8')
const url=asModule(spell.patchRules(shield.patchRules(load('rules.mjs'))))
const body=load('game.mjs')
 .replace("'./rules.mjs'",JSON.stringify(url))
 .replace("deploy,capError,pick","deploy,pick")
 .replace('swaps:g.magic&&g.boards.some(b=>b.length)?0:g.swaps[i]', 'swaps:g.prep?g.swaps[i]:0')
globalThis.supplyTrialCap=ids=>checkDeck(ids).error||''
const game=await import(asModule(spell.patchGame(shield.patchGame(body))+
 '\nconst capError=globalThis.supplyTrialCap;export {seat,table,startHands,lockHand,move,project}'))
export const {arc,cards,profiles,spellIds}=await import(url)
export const {lockHand,move}=game
export function fresh(a,b,opener=1){
 for(const deck of [a,b])if(!checkDeck(deck).valid)throw Error('Выбери 20 разных карт на сумму до 100 ОС')
 if(![1,2].includes(opener))throw Error('Первый ход должен принадлежать игроку 1 или 2')
 const g=game.table({seq:0,games:[]},{me:1,deck:a.slice()},null)
 game.seat(g,{me:2,deck:b.slice()})
 g.b=2;g.turn=g.opener=g.starter=opener
 g.method='reworkCounter';g.audit={}
 game.startHands(g)
 return g
}
export function view(g,seat){
 return game.project(g,{me:seat+1},{players:[]})
}
export function position(left,right){
 return {a:1,b:2,step:0,rounds:[],boards:[left.slice(),right.slice()],pass:[false,false],method:'reworkCounter',audit:{},
  magic:{balance53:true,diplomacy54:true,pantheon55:true,casts52:[0,0],held:[{},{}],states:[{},{}],dead:[[],[]],discard:[[],[]]}}
}
