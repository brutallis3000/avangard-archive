import assert from 'node:assert/strict';
import * as R from './edge/rules.mjs';
import * as O from '../release026/edge/game.mjs';
import * as N from './edge/game.mjs';
import {readFileSync} from 'node:fs';
let seed=1;
Object.defineProperty(globalThis,'crypto',{value:{getRandomValues(a){for(let i=0;i<a.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a[i]=seed}return a}}});
let n=0,spend=[],themes=[];
for(let god of R.divines)for(let k=0;k<100;k++){
 const key=god*1000+k;seed=key;const a=O.buildRaven('flock',god);seed=key;const b=N.buildRaven('flock',god,false);assert.deepEqual(a,b);n++;
 seed=key;const c=N.buildRaven('flock',god,true);const d=R.checkDeck(c,undefined,135);assert.equal(c.length,20);assert.equal(d.valid,true);assert.equal(d.gods,1);assert.ok(c.slice(0,10).includes(god));assert.ok(d.spells<=4);assert.ok(d.spent<=135);spend.push(d.spent);n+=6;
 seed=key;const e=O.buildRaven('raven',god);seed=key;const f=N.buildRaven('raven',god);assert.deepEqual(e,f);n++;
}
const client=readFileSync('release027/web/cards/grimoire-027.js','utf8'),server=readFileSync('release027/edge/game.mjs','utf8');
const core=s=>s.slice(s.indexOf('const ravenBudget='),s.indexOf('function reserveValue'));
assert.equal(core(client),core(server));n++;assert.ok(client.includes('135 ОС, усиленная'));n++;
console.log(JSON.stringify({assertions:n,decks:spend.length,min:Math.min(...spend),max:Math.max(...spend),average:spend.reduce((a,b)=>a+b)/spend.length}));
