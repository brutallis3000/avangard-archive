import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

test('Сборка Гримуара для отдельного домена', async t => {
  const temp = mkdtempSync(join(tmpdir(), 'mardita-'))
  t.after(() => rmSync(temp,{recursive:true,force:true}))
  const dir = join(temp,'site')
  const build = () => execFileSync(process.execPath,[fileURLToPath(new URL('build.mjs',import.meta.url)),dir],{stdio:'pipe'})
  build()
  const read = path => readFileSync(join(dir,path),'utf8')
  const manifest = JSON.parse(read('manifest.webmanifest'))
  assert.equal(manifest.start_url,'/')
  assert.ok(existsSync(join(dir,manifest.icons[0].src)))
  const menu = read("index.html")
  for(const name of ["duel","album","deck","shop"]){
    assert.ok(menu.includes("/grimoire/?section="+name))
    assert.ok(read("cards/grimoire-6.js").includes(name+":"))
  }
  for(const asset of ["menu-6.js","pve/archive.webp","pve/index.html"])assert.ok(existsSync(join(dir,asset)))
  const client = read('cards/grimoire-6.js')
  assert.ok(client.includes("auction:'Аукцион'") && client.includes("forge:'Кузница'"))
  assert.doesNotMatch(client,/mine\.length\s*>=\s*5|Сними один лот, чтобы выставить новый/)
  const release = client.match(/const releases=\[\s*\['([^']+)'/)?.[1]
  assert.ok(release && menu.includes('Версия '+release), 'Одинаковая версия в меню и журнале изменений')
  const original = readFileSync(new URL('../cards/grimoire.js', import.meta.url),'utf8')
  const engine = js => js.slice(js.indexOf('const guestRun='),js.indexOf('return run\n})()')+14)
  assert.ok(engine(original).length>29000)
  assert.equal(engine(client),engine(original))
  assert.doesNotThrow(()=>new Function(client))
  assert.doesNotThrow(()=>new Function(read('menu-6.js')))
  assert.ok(client.includes("const rmBoard ="))
  for (const [,file] of client.matchAll(/['"(]\.?\/(cards\/paintings\/[^'")]+|static\/av\/[\w.-]+|pve\/[\w-]+\.webp)['")]/g)) {
    if (!file.includes('+') && !file.includes('$')) assert.ok(existsSync(join(dir,file)),file)
  }
  const page = read('grimoire/index.html')
  assert.match(page, /<base href="\/"/)
  const host = readFileSync(new URL('../CNAME',import.meta.url),'utf8').trim()
  assert.ok(page.includes('href="https://'+host+'/?cabinet=1"'))
  assert.ok(read('index.html').includes('location.search + location.hash'))
  for (const html of [page,read('pve/index.html')]) {
    for (const [,path] of html.matchAll(/(?:src|href)="\/([^"?]+)/g)) {
      assert.ok(existsSync(join(dir,path)),path)
    }
  }
  const {cards} = await import(pathToFileURL(join(dir,'pve/combat.mjs')))
  assert.ok(cards.length > 0)
  for (const card of cards) {
    if (card && typeof card[2] === 'string' && /\.(jpg|webp|png|svg)$/.test(card[2])) {
      assert.ok(existsSync(join(dir,card[2])),card[2])
    }
  }
  for (const file of readdirSync(dir,{recursive:true})) {
    assert.doesNotMatch(file, /(?:\.sql|\.ts|\.test\.mjs|CNAME|db\.json|sw\.js)$/)
  }
  assert.throws(build, /EEXIST|Command failed/)
})
