import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const script = readFileSync(new URL('./metrika.js', import.meta.url), 'utf8')
function run(href, navigator={}) {
  const appended = [], calls = []
  const window = {ym: (...args)=>calls.push(args)}
  const document = {referrer:'https://example.org/a?private=1#private',createElement:()=>({}),head:{append:x=>appended.push(x)}}
  const context = {window,document,location:new URL(href),URL,URLSearchParams,navigator}
  runInNewContext(script,context)
  runInNewContext(script,context)
  return {appended,calls}
}
test('Only one sanitized hit is queued and no replay or game data is configured',()=>{
  const {appended,calls}=run('https://grimoireofmardita.com/grimoire/?section=duel&utm_term=private')
  assert.equal(appended.length,1)
  assert.equal(appended[0].referrerPolicy,'no-referrer')
  assert.equal(calls.length,2)
  assert.equal(calls[0][0],115182020)
  for(const key of ['webvisor','ecommerce','trackHash','trackLinks','clickmap','sendTitle']) assert.equal(calls[0][2][key],false)
  assert.equal(calls[1][2],'https://grimoireofmardita.com/grimoire/')
  assert.equal(calls[1][3].referer,'https://example.org')
})
test('External hosts, redirects, privacy requests and identifying URLs skip the tag',()=>{
  for(const href of ['https://archive.example/grimoire/','https://grimoireofmardita.com/?section=duel','https://grimoireofmardita.com/grimoire/?table=123','https://grimoireofmardita.com/grimoire/#access_token=x']){
    assert.equal(run(href).calls.length,0)
  }
  assert.equal(run('https://grimoireofmardita.com/',{globalPrivacyControl:true}).calls.length,0)
  assert.equal(run('https://grimoireofmardita.com/pve/').calls.length,2)
})
