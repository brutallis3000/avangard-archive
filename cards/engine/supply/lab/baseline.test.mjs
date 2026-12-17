import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as archived from './baseline/rules.mjs'
import * as current from '../../rules.mjs'

test('baseline matches the original experiment at 3333754',()=>{
  const hashes={
    'game.mjs':'75da327fdd68d74b1a7abb60487a18cc1ba3bf22edb94f4356dfdfc603dfb02d',
    'rules.mjs':'3436aea1b6786ae3109aa3fb460af54f36161840ebdd36aafd65de93fe17d9df'
  }
  for(const [name,expected] of Object.entries(hashes)){
    const source=readFileSync(new URL('./baseline/'+name,import.meta.url),'utf8').replaceAll('\r\n','\n')
    assert.equal(createHash('sha256').update(source).digest('hex'),expected,name)
  }
})

test('decks.mjs still receives the same ordered pools of cards, gods and spells',()=>{
  // The generator is shared with the release candidate. Ordering affects seeded draws.
  for(const field of ['allIds','divines','spellIds']){
    assert.deepEqual(current[field],archived[field],field)
  }
  for(const id of [0,...archived.allIds]){
    assert.equal(current.divine(id),archived.divine(id))
    assert.equal(current.isSpell(id),archived.isSpell(id))
  }
})
