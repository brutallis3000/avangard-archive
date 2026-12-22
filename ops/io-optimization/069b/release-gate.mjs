import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {patchMenu,patchPveField,patchPveConnect} from './patch-menu-pve.mjs';

// Builds candidates only from the locally verified current hosting text snapshots.
// No upload, credentials, production URLs, or activation.
const [input,out]=process.argv.slice(2);
if(!input||!out)throw Error('Usage: release-gate.mjs SNAPSHOT_DIR NEW_OUTPUT_DIR');
const specs=[
 ['menu-067.js','6665d344e3f8b1b5d51a9c4523bc70dcdcb494b93f347f051f942485f7c5f0cd','menu-067-io-test.js',patchMenu],
 ['field-055.js','fea9760649b70d82f2007b1be8f6adf940e76abf5c57e8419ddb408f497a73bd','field-pve-069b.js',patchPveField],
 ['connect-balance069.js','efa5a75f6e4d4a9467ecbf74271f63d521021b1fcd393391f15c206501fb4e1e','connect-balance069-io-test.js',patchPveConnect],
 ['ui-055.js','d19e6acbcf9a7565bd66ff3e6e23fbbeeb3db53822117f80df888dd72786fb04'],
 ['pve-index.html','24790ed2cf2412aba79f61efd877607a89ef24ef751c763539f6dd1f410ae1a9']
];
const sha=v=>createHash('sha256').update(v).digest('hex');
const checked=specs.map(([name,hash,target,patch])=>{
 const source=readFileSync(input+'/'+name,'utf8');
 if(sha(source)!==hash)throw Error('Current source drift: '+name);
 return {name,hash,target,source,patch}
});
const manifest=checked.find(x=>x.name==='pve-index.html').source;
for(const ref of ['/cards/field-055.js?v=055','/pve/connect-balance069.js?v=069']){
 if(manifest.split(ref).length!==2)throw Error('Unexpected PvE manifest: '+ref)
}
const candidates=checked.filter(x=>x.patch).map(x=>({name:x.name,from:x.hash,target:x.target,content:x.patch(x.source)}));
mkdirSync(out,{recursive:false});
for(const x of candidates)writeFileSync(out+'/'+x.target,x.content,{flag:'wx'});
writeFileSync(out+'/qa-build.json',JSON.stringify({status:'candidate-only',releaseAuthorized:false,required:['actual browser test','isolated authenticated database test','current menu manifest inspection','fresh source hash checks','rollback and explicit conditional gate'],assets:candidates.map(x=>({source:x.name,sourceSha256:x.from,file:x.target,sha256:sha(x.content)})),pveReferences:[{old:'/cards/field-055.js?v=055',candidate:'/cards/field-pve-069b.js?v=069b'},{old:'/pve/connect-balance069.js?v=069',candidate:'/pve/connect-balance069-io-test.js?v=069b'}]},null,2),{flag:'wx'});
console.log('QA candidates only, no production deployment:',out);
