import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arc, carryOver, cost, legacyDescription, ordinaryIds, profiles} from './rules.mjs'
import {step} from '../../supabase/functions/grimoire-pve/engine.mjs'

const ids = [68, 71, 81, 93, 102]
function setup(ours, theirs, side = 0, modern = true) {
  const magic = {
    pantheon55:true, diplomacy54:true, balance53:true, casts52:[0,0],
    held:[{},{}], states:[{},{}], dead:[[],[]], discard:[[],[]]
  }
  if (modern) magic.supply1 = true
  const boards = [ours.slice(), theirs.slice()]
  if (side) boards.reverse()
  const g = {a:1, b:2, opener:0, boards, magic, step:0, rounds:[], pass:[false,false]}
  const z = arc(g)
  // Run the same command with the bot's preview flag on a separate snapshot.
  function play(id, target = null, actor = side) {
    const preview = structuredClone(g)
    arc(preview).apply(actor, id, target, true)
    z.apply(actor, id, target)
    assert.deepEqual(g, preview, 'preview differs from live for #' + id)
    g.step++
    return g.magic.fx
  }
  return {g,z,play}
}

for (const s of [0,1]) {
  const e = 1-s
  test('Эдель и Игмунд собирают цели Гарна в Дозоре по порядку выхода, сторона ' + s, () => {
    const {g,z,play} = setup([], [96, 83, 58, 57, 2], s)
    assert.deepEqual(play(68).shift, [83,2,1])
    assert.equal(z.st(e,83).d, 1)
    assert.equal(z.power(s,68), 5)
    assert.equal(z.pos(e,2), 2)
    const fx = play(93)
    assert.deepEqual(fx.shift, [96,0,1])
    assert.deepEqual(fx.hits, [])
    assert.equal(z.power(s,93), 7)
    assert.equal(z.pos(e,57), 0)
    assert.deepEqual(play(81).hits, [[96,0,false],[83,0,false]])
    assert.deepEqual(g.boards[e], [96,83,58,57,2])
    assert.deepEqual(g.boards[e].map(id=>z.st(e,id).d), [1,2,0,0,0])
    assert.equal(z.power(s,93), 5)
    assert.equal(z.power(s,81), 5)
    play(51)
    assert.equal(z.power(s,81), 6)
    play(63)
    assert.equal(z.power(s,81), 5)
    play(88)
    assert.equal(z.power(s,68), 4)
  })

  test('Гарнизон использует текущие ряды для цели и усиления, сторона ' + s, () => {
    for (const [support, damage] of [[null,1], [1,1], [2,2]]) {
      const {z,play} = setup(support==null?[]:[88], [96,57,51], s)
      if (support!=null) z.st(s,88).lane = support
      z.st(e,96).lane = 1
      const fx = play(102)
      assert.equal(fx.v, 57)
      assert.equal(z.st(e,57).d, damage)
      assert.equal(z.st(e,96).d + z.st(e,51).d, 0)
      assert.equal(z.power(s,102), 4)
    }
  })

  test('Азалар выбирает первого раненого, бонус зависит от прошедшего урона, сторона ' + s, () => {
    for (const shield of [0,1,2,4]) {
      const {z,play} = setup([], [2,96,88], s)
      Object.assign(z.st(e,96), {d:1,shield})
      z.st(e,88).d = 3
      const fx = play(71)
      assert.equal(fx.v, 96)
      assert.equal(z.st(e,96).d, 1 + Math.max(0,2-shield))
      assert.equal(z.st(e,96).shield, Math.max(0,shield-2))
      assert.equal(z.st(e,88).d, 3)
      assert.equal(z.power(s,71), shield>=2?6:7)
      assert.deepEqual(fx.rewards??[], shield>=2?[]:[[s,71,1]])
    }
  })

  test('Боги пропускаются, щит блокирует урон и сохраняет Хрупкость, сторона ' + s, () => {
    for (const [id,god,target] of [[68,113,83], [71,116,88], [81,117,88], [93,118,57], [102,108,57]]) {
      const {z,play} = setup([], [god,target], s)
      if (id===71) z.st(e,target).d = 1
      Object.assign(z.st(e,target), {shield:4, fragile:true})
      const before = structuredClone(z.st(e,god))
      const fx = play(id)
      assert.equal(fx.v, target)
      assert.deepEqual(z.st(e,god), before)
      assert.equal(z.st(e,target).fragile, true)
      assert.equal(z.st(e,target).shield, id===93?4:id===71?2:3)
      if (id===93 || id===68) assert.equal(z.pos(e,target),1)
    }
  })
}

test('Перемещение не запускает розыгрыш заново. Щит переносит Гарнизон без повторного залпа', () => {
  const {g,z,play} = setup([57], [])
  play(102, null, 1)
  assert.equal(z.st(0,57).d, 1)
  play(180, 102, 1)
  play(68)
  assert.equal(z.st(0,57).d, 1)
  assert.equal(z.pos(1,102), 1)
  assert.equal(z.st(1,102).shield, 3)
  g.rounds.push({left:g.boards[0],right:g.boards[1]})
  g.boards = carryOver(g)
  assert.deepEqual(g.boards, [[],[102]])
  const next = arc(g)
  assert.equal(next.pos(1,102), 2)
  next.apply(0, 51)
  assert.equal(next.st(0,51).d, 0)
  assert.equal(next.st(1,102).shield, undefined)
})

test('Урон снимает Хрупкость, оберег предотвращает гибель, следующий удар завершает бой за цель', () => {
  const {g,z,play} = setup([], [83,2])
  Object.assign(z.st(1,83), {d:2, fragile:true, ward:true})
  const fx = play(68)
  assert.deepEqual(fx.hits, [[83,0,true]])
  assert.deepEqual(fx.saves, [[1,83]])
  assert.equal(z.power(1,83), 1)
  assert.equal(z.st(1,83).fragile, false)
  assert.deepEqual(play(81).deaths, [[1,83]])
  assert.deepEqual(g.boards[1], [2])
  assert.deepEqual(g.magic.dead[1], [83])
})

test('Удержание отменяет эффекты. Автоматическую цель нельзя подменить командой игрока', () => {
  for (const id of ids) {
    const {g,z,play} = setup([], [96,88,83])
    z.st(1,88).d = 1
    assert.deepEqual(z.options(0,id), [])
    assert.throws(()=>z.apply(0,id,88), /Выбери доступную цель/)
    assert.throws(()=>z.apply(0,id,'skipDamage'), /Выбери доступную цель/)
    g.magic.held[0][id] = true
    const fx = play(id)
    assert.equal(fx.v, null)
    assert.equal(fx.shift, undefined)
    assert.deepEqual(fx.hits, [])
    assert.equal(z.power(0,id), profiles[id][1])
    const empty = setup([], [])
    assert.deepEqual(empty.play(id).hits, [])
    assert.deepEqual(empty.g.boards, [[id],[]])
  }
})

test('Геррал усиливает только первые две карты с уроном. В старых дуэлях остаётся прежний список', () => {
  for (const pair of [[68,71],[81,102]]) {
    for (const modern of [true,false]) {
      const board = [93,...pair,4,74]
      const {z,play} = setup([...board,51,57], [], 0, modern)
      const before = board.map(id=>z.power(0,id))
      play(108)
      const delta = board.map((id,k)=>z.power(0,id)-before[k])
      assert.deepEqual(delta, modern?[0,2,2,0,0]:[0,0,0,2,2])
    }
  }
})

test('Старое сохранение сохраняет описание, пассивную силу и ряды', () => {
  for (const [id,own,power] of [[68,[],7],[71,[],8],[81,[51,57],8],[93,[],8],[102,[2],6]]) {
    const {g,z,play} = setup(own, [96,88,83,2,3], 0, false)
    z.st(1,88).d = 1
    const fx = play(id)
    assert.deepEqual(fx.hits, [])
    assert.equal(fx.shift, undefined)
    assert.equal(z.power(0,id), power)
    assert.deepEqual(g.boards[1].map(x=>z.pos(1,x)), [0,1,2,2,2])
    assert.notEqual(legacyDescription(id), profiles[id][4])
  }
})

test('На сервере Хроник оба Миллера под защитой, обычный Подложный приказ остаётся доступен', () => {
  const bag = [...ids, ...ordinaryIds.filter(x=>!ids.includes(x)).sort((a,b)=>cost(a)-cost(b))]
  const deck = bag.slice(0,20)
  for (const boss of [204,205]) for (const id of ids) {
    const state = step({bag}, {act:'start',x:deck,stage:boss===204?2:3})
    state.hands[0] = [id,1]
    state.boards = [[],[boss,206]]
    const lane = id===68?2:id===81?1:0
    const status = {lane, d:id===71?1:0, plus:0, mute:false}
    state.magic.states[1] = {[boss]:{...status},206:{...status}}
    const result = step({bag,state}, {act:'play',x:id})
    assert.equal(result.magic.fx.v,206)
    assert.deepEqual(result.magic.states[1][boss],status)
    assert.ok(result.magic.fx.hits.every(([x])=>x===206))
  }
})

test('Две копии одной карты после Дипломатии получают по одному урону от Гарна', () => {
  const {g,z,play} = setup([], [4,88])
  // Make 4 the only recruit. Diplomacy is deliberately unresolved in a preview.
  z.apply(0,61)
  assert.deepEqual(g.boards, [[61,4],[88]])
  play(179,61,1)
  play(4,88)
  assert.equal(z.pos(0,61), 2)
  assert.equal(z.power(0,4), 4)
  const before = z.score(0)
  play(81,null,1)
  assert.equal(z.power(0,4), 3)
  assert.equal(before-z.score(0), 2)
})

test('При переходе в Дозор меняется сила соседей, пересчитываются защита ряда и гибель от ауры', () => {
  const {g,z,play} = setup([159], [56,2,88])
  // Brinna buffs 2 in the Keep. Two wounds, a hit and the enemy aura should kill her after the shift.
  assert.equal(z.power(1,2), 6)
  assert.equal(z.power(1,88), 5)
  z.st(1,56).d = 2
  const fx = play(68)
  assert.deepEqual(fx.shift, [56,2,1])
  assert.deepEqual(fx.deaths, [[1,56]])
  assert.deepEqual(g.boards[1], [2,88])
  assert.equal(z.power(1,2), 5)
  assert.equal(z.power(1,88), 5)
  const safe = setup([159], [56,2,58,88])
  safe.z.st(1,56).d = 2
  assert.deepEqual(safe.play(68).deaths, [])
  assert.equal(safe.z.power(1,56), 1)
  assert.equal(safe.z.power(1,88), 7)
  assert.equal(safe.z.power(1,2), 5)
})
