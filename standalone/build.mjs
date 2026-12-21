import { readFileSync, writeFileSync, mkdirSync, copyFileSync, globSync } from 'node:fs'
import { createHash } from 'node:crypto'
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
  return html.replace(from, () => to)
}

const files = new Set([
  'feedback/index.html', 'feedback/council.css', 'feedback/council.js',
  'assets/vendor/SUPABASE-LICENSE', 'assets/vendor/supabase-2.120.1.js',
  'cards/field.js', 'cards/grimoire.css', 'cards/honor.css',
  'cards/engine/rules.mjs', 'winter26/valley.webp', 'pve/combat.mjs',
  'pve/index.html', 'pve/style.css', 'standalone/remaster/table.js', 'standalone/remaster/table.css'
])
for (const pattern of ['cards/*.webp','cards/*.svg','cards/paintings/**/*.webp',
  'cards/regalia/*.webp','pve/*.js','pve/*.webp','pve/music/*.mp3',
  'standalone/icons/*.png','pve/scenes/*.jpeg','pve/art/*.webp','pve/cards/*.css','pve/cards/backup/*.jpg']) {
  for (const path of globSync(pattern,{cwd:root})) files.add(path)
}
// Only ship the archive portraits referenced by the client and campaign catalogue.
for (const path of [...files, 'cards/grimoire.js', 'standalone/remaster/lobby.css', 'standalone/remaster/table.js']) {
  if (!/\.(m?js|css)$/.test(path) || path.startsWith('assets/')) continue
  for (const [asset] of read(path).matchAll(/\b(?:static\/av|img)\/[\w ().-]+?\.(?:webp|jpg|png|svg)/g)) files.add(asset)
}
for (const path of files) {
  mkdirSync(dirname(join(out,path)), {recursive:true})
  copyFileSync(join(root,path), join(out,path))
}

let game = replaceOnce(read('cards/grimoire.js'), "{'honor':", "{duel:'Дуэль',deck:'Колода',album:'Альбом',shop:'Магазин',auction:'Аукцион',forge:'Кузница','honor':")
game=replaceOnce(game, 'announceChronicles();announceLands()',
  "if(!urlParams.has('section')&&!invitation){announceChronicles();announceLands()}")
// Only the separate site gets the view layer. Preserve the shared client's action handlers.
const parts=['table','lobby','audio','cards','packs']
const bundle=ext=>parts.map(file=>read('standalone/remaster/'+file+'.'+ext)+(file==='table'&&ext==='js'?'\nconst rmBoard = createMarditaBoard({section,ui,dialog,dismiss,show,btn,marks,mineSide,getFaces:()=>faces,getFace:()=>face,getBattle:()=>bot||s.battle,s});\n':'')).join('\n')
game=replaceOnce(game, "if(a==='expand')return toggleScreen();", "if(a==='expand')return rmBoard.expand();")
game=replaceOnce(game, "btn('read','Повторить'):'')+'</section>';return}", "btn('read','Повторить'):'')+'</section>';rmBoard.render();return}")
game=replaceOnce(game, 'loading="lazy" decoding="async"', 'loading="${act===\'zoom\'||act===\'lotCard\'?\'lazy\':\'eager\'}" decoding="async"')
game=replaceOnce(game, 'units.scrollLeft=units.scrollWidth', 'units.scrollLeft=units.scrollWidth; units.scrollTop=units.scrollHeight')
game=replaceOnce(game, ' entrances();', ' rmBoard.render();\n entrances();')
game=replaceOnce(game, 'paint();rpc().then(()=>{',bundle('js')+'\npaint();rpc().then(()=>{')
game=replaceOnce(game, '// STANDALONE_RELEASES', `
 ['6.0.7','Фиксированные ряды','Все шесть горизонтальных рядов сохраняют одинаковую высоту при каждом ходе.'],
 ['6.0.6','Крупнее карты на столе','На компьютере занятые ряды получают больше места. Карты сохраняют пропорции, порядок рядов прежний.'],
 ['6.0.5','Горизонтальный стол','На компьютере ряды снова идут сверху вниз. Число карт соперника видно у его руки. На телефоне кнопка полного экрана всегда доступна.'],
 ['6.0.4','Поиск на аукционе','Ищи карты по названию, выбирай редкость и сортируй по цене. Фильтры действуют на свои лоты и витрину. Убрали эмблемы с Полевого набора и маршалов на столе.'],
 ['6.0.3','Аукцион и редкость карт','На аукционе можно выставить все свободные обычные повторы. У золотых карт цвет рамки показывает редкость, а звезда отмечает золотое оформление. Текст в фильтрах стал контрастнее.'],
 ['6.0.2','Крупные карты на столе','На широком экране твои ряды слева, а ряды соперника справа. Кнопка с полосками рядом со звуком возвращает классический вид. Главное меню и аккаунт теперь в правом верхнем углу.'],
 ['6.0.1','Больше места на поле','Расширили боевые ряды. Карты на столе сохраняют пропорции карт в руке. Под портретом теперь видно имя выбранного героя. Длинные имена переносятся на следующую строку.'],
 ['6.0','Новый облик Гримуара','Стол занимает весь экран. Трофеи раундов отмечены ромбами под портретами. В магазине можно бесплатно посмотреть пример открытия набора. Музыка включается кнопкой с динамиком. Карты, колоды и правила дуэли сохранены.'],`)
const css=bundle('css')
game=replaceOnce(game, 'root.append(rarityFrameStyle);',
  'root.append(rarityFrameStyle);\nconst rmStyle=document.createElement("style");rmStyle.textContent='+JSON.stringify(css)+';root.append(rmStyle);')
const addAnalytics=html=>replaceOnce(html,'</head>','<script defer src="/metrika.js"></script></head>')
write('metrika.js',read('standalone/metrika.js'))
write('pve/index.html',addAnalytics(read('pve/index.html')))
const version=text=>createHash('sha256').update(text).digest('hex').slice(0,12)
write('cards/grimoire-6.js',game)
let html = replaceOnce(read('grimoire/index.html'), ' · Вторая экспедиция</title>', '</title>')
html = replaceOnce(html, '← Архив Авангарда', '← Главное меню')
html = replaceOnce(html, 'href="/?cabinet=1"', 'href="' + archive.href + '?cabinet=1"')
html = replaceOnce(html, '</head>', '<link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/book.svg"><link rel="apple-touch-icon" sizes="180x180" href="/standalone/icons/mardita-180.png"><meta name="apple-mobile-web-app-title" content="Гримуар"><meta name="apple-mobile-web-app-capable" content="yes"></head>')
html=replaceOnce(html,html.match(/\/cards\/grimoire\.js\?v=[\w.-]+/)?.[0] || '/cards/grimoire.js','/cards/grimoire-6.js?v='+version(game))
html=replaceOnce(html,'</style>',`html:has(#tab-cards.rm-battle),body:has(#tab-cards.rm-battle){overflow:hidden;padding:0}
body:has(#tab-cards.rm-battle)>footer{display:none}</style>`)
write('grimoire/index.html', addAnalytics(html))
const music=read('standalone/menu.js')+'\n'+read('standalone/remaster/audio-menu.js')
const endpoint=html.match(/const AVANGARD_SB_URL = '(https:\/\/[a-z]+\.supabase\.co)'/)[1]
const publicKey=html.match(/const AVANGARD_SB_KEY = '(sb_publishable_[a-zA-Z0-9_-]+)'/)[1]
const menu=replaceOnce(read('standalone/menu.html'),'<main>',`<main data-counter="${endpoint}" data-publishable="${publicKey}">`)
write('index.html',addAnalytics(replaceOnce(menu,'/menu.js','/menu-6.js?v='+version(music))))
write('menu-6.js',music)
write('book.svg', read('standalone/book.svg'))
copyFileSync(join(root,'standalone/favicon.ico'),join(out,'favicon.ico'))
write('manifest.webmanifest', JSON.stringify({
  id:'/', name:'Гримуар Мардиты', short_name:'Гримуар', lang:'ru',
  start_url:'/', scope:'/', display:'standalone',
  background_color:'#0b1019', theme_color:'#0b1019',
  icons:[...([192,512].map(size=>({src:'/standalone/icons/mardita-'+size+'.png?v=20261221-gemini',sizes:size+'x'+size,type:'image/png',purpose:'any'}))),{src:'/standalone/icons/mardita-maskable-512.png?v=20261221-gemini',sizes:'512x512',type:'image/png',purpose:'maskable'}]
}, null, 2))
console.log('Гримуар собран в',out)

