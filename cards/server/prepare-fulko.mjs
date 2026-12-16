// Run on a clean local export of grimoire-41 v11 before deployment.
// node prepare-fulko.mjs /path/to/grimoire-41
import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
export function upgrade(source) {
 const changes = [
 ['rareIds=[55,65,75','rareIds=[55,65,67,75'],
 ['"Внутренний враг",4,"ruin",1,"−2 каждой вражеской постройке."', '"Внутренний враг",6,"ruin",1,"−3 каждой вражеской постройке в любом ряду. Остальным врагам в ряду напротив −1."'],
 ['case 67:if(building)total+=-2;break;', 'case 67:if(building)total-=classic?2:3;else if(!classic&&x===r)total--;break;'],
 ['const previous={','const previous={"67":[4,"−2 каждой вражеской постройке."],']
 ]
 for(const [old,next] of changes){
  if(source.split(old).length!==2)throw Error('Unexpected rules version: '+old)
  source=source.replace(old,next)
 }
 return source
}
const dir=process.argv[2]
const rules=resolve(dir,'rules.mjs'),game=resolve(dir,'game.mjs')
const next=upgrade(readFileSync(rules,'utf8'))
const engine=readFileSync(game,'utf8')
if(!engine.includes('const gift=(p,i,g=false)')||engine.includes('awardFulko'))throw Error('Check game version')
writeFileSync(rules,next)
writeFileSync(game,engine+"\n// Invoke only from a server-verified final victory, inside the account commit.\n// The caller supplies the persisted player. Never expose this as a client action.\nexport function awardFulko(p){\n if(p.hunterPreyCleared)return false\n gift(p,67,true)\n p.coins+=300\n p.dust+=200\n p.hunterPreyCleared=true\n return true\n}\n")
