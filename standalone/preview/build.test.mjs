import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,readdirSync,rmSync,existsSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath,pathToFileURL} from 'node:url'

test('Локальная сборка исключает форму входа и внешние запросы, использует обе версии движка из RC',async t=>{
 const temp=mkdtempSync(join(tmpdir(),'mardita-preview-'))
 t.after(()=>rmSync(temp,{recursive:true,force:true}))
 const dir=join(temp,'local')
 execFileSync(process.execPath,[fileURLToPath(new URL('../preview.mjs',import.meta.url)),dir])
 const read=path=>readFileSync(join(dir,path),'utf8')
 for(const path of ['cards/engine/rules.mjs','cards/engine/game.mjs','pve/combat.mjs','supabase/functions/grimoire-pve/engine.mjs']){
  assert(read(path)===readFileSync(new URL('../../'+path,import.meta.url),'utf8'),path)
 }
 for(const path of readdirSync(dir,{recursive:true})){
  if(!/\.(?:html|css|m?js)$/.test(path))continue
  const txt=read(path)
  assert(!/\.supabase\.co|sb_publishable_|https?:\/\/(?!www\.w3\.org)|type="password"|type="email"/.test(txt),path)
  if(path.endsWith('.html'))assert(txt.includes("connect-src 'self'")&&txt.includes('/standalone/preview/boot.js'),path)
 }
 assert(!existsSync(join(dir,'assets/vendor/supabase-2.120.1.js')))
 const menu=read('index.html')
 const version=read('cards/grimoire-6.js').match(/const releases=\[\s*\['([^']+)'/)?.[1]
 assert(version&&menu.includes('Локальный тест · '+version))
 for(const path of ['README.txt','play.py']){
  const content=readFileSync(new URL('launcher/'+path,import.meta.url),'utf8')
  assert(content.includes(version),path)
 }
 assert(read('cards/grimoire-6.js').includes('Натиск Миллера'))
 assert(read('pve/index.html').includes('supply610rc2'))
 assert(read('grimoire/index.html').includes('supply610rc2'))
 assert(menu.indexOf('id="account"')>0&&menu.indexOf('id="account"')<menu.indexOf('/standalone/preview/boot.js'))
 const {previewClient}=await import(pathToFileURL(join(dir,'standalone/preview/profile.mjs')).href)
 let json=null
 const account=previewClient({getItem:()=>json,setItem:(k,v)=>{json=v}})
 const {data}=await account.functions.invoke('grimoire-41',{body:{act:'read',payload:{}}})
 assert.equal(data.deck.length,20)
 assert.equal(data.battle,null)
})
