// Build a fully local, static RC. Never point a preview at the public database.
import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,unlinkSync} from 'node:fs'
import {dirname,join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {Script} from 'node:vm'
import {createHash} from 'node:crypto'

const root=fileURLToPath(new URL('../',import.meta.url))
const out=resolve(process.argv[2]||join(root,'dist/preview'))
const read=file=>readFileSync(join(out,file),'utf8')
const write=(file,body)=>writeFileSync(join(out,file),body)
function sub(source,pattern,replacement){
 let hits=0
 const updated=source.replace(pattern,()=>{hits++;return replacement})
 if(hits!==1)throw Error('Проверь шаблон локальной сборки '+pattern)
 return updated
}

execFileSync(process.execPath,[join(root,'standalone/build.mjs'),out])
for(const path of ['standalone/preview/boot.js','standalone/preview/profile.mjs',
 'cards/engine/game.mjs','supabase/functions/grimoire-pve/engine.mjs']){
 mkdirSync(dirname(join(out,path)),{recursive:true})
 copyFileSync(join(root,path),join(out,path))
}
for(const file of ['assets/vendor/supabase-2.120.1.js','assets/vendor/SUPABASE-LICENSE'])unlinkSync(join(out,file))

const csp='<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\' \'unsafe-inline\'; style-src \'self\' \'unsafe-inline\'; img-src \'self\' data: blob:; media-src \'self\' blob:; connect-src \'self\'; object-src \'none\'; frame-src \'none\'; form-action \'none\'; base-uri \'self\'">'
const boot='<script src="/standalone/preview/boot.js"></script>'
const localTitle='Тест 6.1.5 · '
function page(html){
 let content=sub(html,'<head>','<head>'+csp)
 content=sub(content,'<title>','<title>'+localTitle)
 if(/\.supabase\.co|sb_publishable_|https?:\/\/(?!www\.w3\.org)|type="password"|type="email"/.test(content))
   throw Error('В тестовой странице осталась внешняя ссылка или форма входа')
 return content
}

let menu=sub(read('index.html'),/<main data-counter="[^"]+" data-publishable="[^"]+">/,'<main>')
menu=sub(menu,'Хроники Авангарда','Хроники Миллера')
menu=sub(menu,'<footer>','<footer style="letter-spacing:.04em"><button type="button" id="account" style="border:0;color:inherit;background:none;cursor:pointer;font:inherit">↺ Сбросить тест</button>')
menu=sub(menu,/<a href="\/grimoire\/">✧　Поручения<\/a><span>Версия [^<]+<\/span>/,'<span>Локальный тест · 6.1.5</span>')
menu=sub(menu,'</footer>','</footer>'+boot)
write('index.html',page(menu))

let game=read('cards/grimoire-6.js')
// Reuse the two-column arena for local test instructions plus the bot selector.
game=sub(game,/ '<h3>Против игрока · PvP<\/h3>'\+[\s\S]*?(?= '<h3>Против бота<\/h3>')/,
 ` '<h3>Засада в Дозоре</h3><div><p style="margin-bottom:14px">Эдель и Игмунд сдвигают врагов в Дозор. Затем Гарн бьёт по двум целям, Азалар добивает раненого, а Гарнизон обстреливает Авангард.</p>'+btn('chronicles','Против Миллера','','','gold')+'</div>'+\n`)
game=sub(game,'Награда за весь матч. Сыграйте минимум два раунда и выложите хотя бы по три карты каждый. Завершите бой без сдачи до полуночи по Москве.','Локальный тест 6.1.5 · Коллекция, награды и прогресс сохраняются только в этом браузере. Сетевые бои отключены.')
game=sub(game,"'Магазин','Аукцион','История',...HonorUI.pages","'Магазин','История',...HonorUI.pages.filter(t=>t!=='Доска розыска')")
game=sub(game,/ btn\('leaders','<span>♛[^\n]+/," '</div>'")
game=sub(game,"const identity=s.guest?'Гость':'Игрок №'+s.me", "const identity='Тест 6.1.5'")
game=sub(game,"label.textContent=s.guest?'Гость':'№'+s.me","label.textContent=identity")
game=sub(game,"if(!s.guest)label.className='rm-player-id'","label.title='Локальный профиль'")
game=sub(game,"Награды за вход обновляются в полночь по Москве","Тестовый профиль · Всё сохраняется в этом браузере")
game=sub(game,'invitation=Number(urlParams.get(\'table\'))||0','invitation=0')
game=sub(game,'announceChronicles();announceLands()','/* Test profile has the complete collection. */')
new Script(game,{filename:'preview-grimoire.js'})
write('cards/grimoire-6.js',game)
const digest=createHash('sha256').update(game).digest('hex').slice(0,12)
const vendor='<link rel="preload" as="script" href="/assets/vendor/supabase-2.120.1.js">'
let lobby=sub(read('grimoire/index.html'),vendor,'')
lobby=sub(lobby,/<footer>[\s\S]+?(?=<script src="\/cards\/field\.js)/,
 '<footer><a href="/">← Меню</a><button type="button" id="account" title="Сбросить тестовый профиль">↺ Сброс теста</button></footer>'+boot)
lobby=sub(lobby,/grimoire-6\.js\?v=\w+/,'grimoire-6.js?v='+digest)
write('grimoire/index.html',page(lobby))
let story=sub(read('pve/index.html'),vendor,'')
story=sub(story,/<script>const AVANGARD_SB_URL[\s\S]+?<\/script>/,boot)
story=sub(story,'class="nav">Хроники Авангарда','class="nav">Хроники · Тест 6.1.5')
write('pve/index.html',page(story))
write('pve/ui.js',sub(read('pve/ui.js'),'Глава I <i></i> Предательство в Цитадели','Тест 6.1.5 <i></i> Предательство в Цитадели'))
const manifest=JSON.parse(read('manifest.webmanifest'))
write('manifest.webmanifest',JSON.stringify({...manifest,name:localTitle+manifest.name,short_name:'Мардита · Тест'},null,2))
console.log('Готова локальная версия в',out)
