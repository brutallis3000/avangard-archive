// The canonical current rules module is versioned to avoid stale-client cache conflicts.
// Run from repository root: node scripts/sync-grimoire-combat.mjs [--check]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
const canonical='cards/engine/rules-045.mjs';
const source=readFileSync(canonical);
for(const target of ['supabase/functions/grimoire-41/rules.mjs','supabase/functions/grimoire-pve/rules.mjs']){
 if(process.argv.includes('--check')){
  if(!source.equals(readFileSync(target)))throw Error('Shared combat rules drift: '+target);
 }else{mkdirSync(dirname(target),{recursive:true});writeFileSync(target,source);}
 console.log('OK '+target);
}
