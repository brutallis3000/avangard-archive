import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
// Exact, fail-closed replacements for the 069a client read from REG.RU.
export function patch(source) {
 const edits=[
 ["let liveChannel=null,liveOwner='',liveClient=null,liveReady=false,dirty=false,epoch=0,liveRoot=null", "let liveChannel=null,liveOwner='',liveClient=null,liveReady=false,dirty=false,epoch=0,liveRoot=null,liveRetryAt=0"],
 [" if(owner===liveOwner&&client===liveRoot)return\n const token=++epoch", " if(owner===liveOwner&&client===liveRoot){\n  if(!liveRetryAt||Date.now()<liveRetryAt)return\n }\n const token=++epoch;liveRetryAt=0"],
 [" }catch{if(token===epoch){liveReady=false;liveOwner=''}}})()", " }catch{if(token===epoch){liveReady=false;liveRetryAt=Date.now()+15000+Math.floor(Math.random()*3000)}}})()"],
 [" const delay=liveDuel?(liveReady?30000:5000):lobby?15000+pollJitter:35000+pollJitter;", " // Only slow passive collection views; queue, duel, bot and commerce retain the previous cadence.\n const passive=!s.battle&&!bot&&['Альбом','Колода','Кузница','История'].includes(mode);\n const delay=liveDuel?(liveReady?30000:5000):lobby?15000+pollJitter:(passive?60000:35000)+pollJitter;"]
 ];
 for(const [a,b] of edits){if(source.split(a).length!==2)throw Error('Source mismatch: '+a.slice(0,90));source=source.replace(a,b)}
 return source;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const [input,output]=process.argv.slice(2);if(!input||!output||input===output)throw Error('Use separate input and output paths');
 const s=readFileSync(input,'utf8');const result=patch(s);writeFileSync(output,result,{flag:'wx'});
 console.log('source sha256',createHash('sha256').update(s).digest('hex'));
}
