import { readFileSync, writeFileSync, mkdirSync, copyFileSync, globSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = path => readFileSync(join(root, path), 'utf8')
const archive = new URL('https://' + read('CNAME').trim())
const out = resolve(process.argv[2] || join(root, 'dist/grimoire'))
// Never merge a release with stale files or overwrite an existing site.
mkdirSync(dirname(out), {recursive:true})
mkdirSync(out)
function write(path, data) {
  mkdirSync(dirname(join(out,path)), {recursive:true})
  writeFileSync(join(out,path), data)
}
function replaceOnce(html, from, to) {
  if (html.split(from).length !== 2) throw Error('Проверь шаблон Гримуара: ' + from)
  return html.replace(from, to)
}

const files = new Set([
  'cards/grimoire.js',
  'assets/vendor/SUPABASE-LICENSE', 'assets/vendor/supabase-2.120.1.js',
  'cards/field.js', 'cards/grimoire.css', 'cards/honor.css',
  'cards/engine/rules.mjs', 'winter26/valley.webp', 'pve/combat.mjs',
  'pve/index.html', 'pve/style.css'
])
for (const pattern of ['cards/*.webp','cards/*.svg','cards/paintings/**/*.webp',
  'cards/regalia/*.webp','pve/*.js','pve/*.webp','pve/music/*.mp3',
  'pve/art/*.webp','pve/cards/*.css','pve/cards/backup/*.jpg']) {
  for (const path of globSync(pattern,{cwd:root})) files.add(path)
}
// Only ship the archive portraits referenced by the client and campaign catalogue.
for (const path of [...files]) {
  if (!/\.(m?js|css)$/.test(path) || path.startsWith('assets/')) continue
  for (const [asset] of read(path).matchAll(/\b(?:static\/av|img)\/[\w ().-]+?\.(?:webp|jpg|png)/g)) files.add(asset)
}
for (const path of files) {
  mkdirSync(dirname(join(out,path)), {recursive:true})
  if(path !== 'cards/grimoire.js') copyFileSync(join(root,path), join(out,path))
}

const game = replaceOnce(read('cards/grimoire.js'), "{'honor':", "{duel:'Дуэль',deck:'Колода',album:'Альбом',shop:'Магазин','honor':")
write('cards/grimoire.js',replaceOnce(game, 'announceChronicles();announceLands()',
  "if(!urlParams.has('section')&&!invitation){announceChronicles();announceLands()}"))
let html = replaceOnce(read('grimoire/index.html'), ' · Вторая экспедиция</title>', '</title>')
html = replaceOnce(html, '← Архив Авангарда', '← Главное меню')
html = replaceOnce(html, 'href="/?cabinet=1"', 'href="' + archive.href + '?cabinet=1"')
html = replaceOnce(html, '</head>', '<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/book.svg"></head>')
write('grimoire/index.html', html)
write('index.html', read('standalone/menu.html'))
write('menu.js', read('standalone/menu.js'))
write('book.svg', read('standalone/book.svg'))
write('manifest.webmanifest', JSON.stringify({
  id:'/', name:'Гримуар Мардиты', short_name:'Гримуар', lang:'ru',
  start_url:'/', scope:'/', display:'standalone',
  background_color:'#0b1019', theme_color:'#0b1019',
  icons:[{src:'/book.svg', sizes:'any', type:'image/svg+xml'}]
}, null, 2))
console.log('Гримуар собран в',out)
