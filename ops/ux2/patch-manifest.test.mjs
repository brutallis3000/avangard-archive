import {test} from 'node:test';
import assert from 'node:assert/strict';
import {patchManifest} from './patch-manifest.mjs';
test('adds only the visual module, retains all original client references and markup',()=>{
 const html='<html><body><section id="tab-cards"></section><script src="/cards/grimoire-balance069.js"></script></body></html>';
 const out=patchManifest(html);
 assert.equal(out.replace('<script defer src="/cards/ux-motion-2.js?v=ux2-test1"></script>\n',''),html);
 assert.throws(()=>patchManifest(out));
});
test('refuses unrelated page or ambiguous body',()=>{
 assert.throws(()=>patchManifest('<html><body>Avangard</body></html>'));
 assert.throws(()=>patchManifest('<section id="tab-cards"></section></body></body>'));
});
