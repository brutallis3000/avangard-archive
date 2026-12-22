import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
export function patchManifest(html){
  if(typeof html!=='string'||!/<section\b[^>]*\bid=["']tab-cards["']/.test(html)||!/<\/body>/i.test(html))throw Error('Not a recognized Grimoire page');
  if((html.match(/<\/body>/gi)||[]).length!==1)throw Error('Ambiguous body');
  if(html.includes('/cards/ux-motion-2.js'))throw Error('Already patched');
  return html.replace(/<\/body>/i,'<script defer src="/cards/ux-motion-2.js?v=ux2-test1"></script>\n</body>');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const [source,out]=process.argv.slice(2);
  if(!source||!out)throw Error('Usage: patch-manifest.mjs source.html new-test.html');
  writeFileSync(out,patchManifest(readFileSync(source,'utf8')),{flag:'wx'});
}
