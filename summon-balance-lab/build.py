from pathlib import Path
p=Path(__file__).parent
s=(p.parent/'aura-lab/rules.mjs').read_text()
def repl(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a))
 s=s.replace(a,b)
repl('function arc(duel,campaign=null){','''const tokenPowerCache=new WeakMap(),smallTokenIds=new Set([400,402,403,405,406,409,410])
function summonPowers(powers,variant){
 if(!variant)return powers;
 let cache=tokenPowerCache.get(powers);
 if(!cache){cache=new Map();tokenPowerCache.set(powers,cache)}
 if(!cache.has(variant))cache.set(variant,powers.map((x,i)=>isToken(i)&&(variant===2||smallTokenIds.has(i))?Math.max(1,x-1):x));
 return cache.get(variant);
}
function arc(duel,campaign=null){''')
repl('basePower=campaign?.basePower??duelPowers(duel)','basePower=campaign?.basePower??summonPowers(duelPowers(duel),duel.magic.tokenPowerTest||0)')
repl('if(auraMode!==1&&auraMode!==2)return eligible(i);','if(auraMode!==1&&auraMode!==2&&auraMode!==4)return eligible(i);')
repl('if(auraMode===3&&isToken(i))','if((auraMode===3||auraMode===4)&&isToken(i))')
(p/'rules.mjs').write_text(s)
