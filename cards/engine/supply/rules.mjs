// Isolated proposal. Live matches and earlier deck versions keep their own rules.
import { divine, isSpell } from './lab/baseline/rules.mjs'
import { costs as initial } from './prices.mjs'

export const budget = 100
export const size = 20

export function supplyRules(costs) {
  for (const id of Object.keys(initial)) {
    if (!Number.isSafeInteger(costs[id]) || costs[id] <= 0) throw new RangeError('Некорректная цена ОС')
  }
  if (Object.keys(costs).length !== Object.keys(initial).length) throw new RangeError('Неизвестная карта')
  costs = Object.freeze({...costs})
  function cost(id) {
    if (!Number.isInteger(id) || !Object.hasOwn(costs, id)) {
      throw new RangeError('Карта недоступна для сборки')
    }
    return costs[id]
  }

  // A bag can contain duplicates. Only one copy of each distinct ID can be used.
  // The cheapest completion is exact because spell and god groups are disjoint.
  function checkDeck(ids, bag = Object.keys(costs).map(Number)) {
    const owned = new Set(bag)
    const selected = new Set(ids)
    if (selected.size !== ids.length) return { valid:false, error:'Повтор карты' }
    if (ids.length > size) return { valid:false, error:'Больше 20 карт' }
    if (ids.some(id => !Number.isInteger(id) || !Object.hasOwn(costs, id) || !owned.has(id))) {
      return { valid:false, error:'Карта недоступна' }
    }
    const spent = ids.reduce((n,id) => n + cost(id), 0)
    const left = budget - spent
    let gods = ids.filter(divine).length, spells = ids.filter(isSpell).length
    const draft = { valid:false, spent, left, gods, spells }
    if (gods > 1) return { ...draft, error:'Не больше одного бога' }
    if (spells > 4) return { ...draft, error:'Не больше четырёх заклинаний' }
    if (left < 0) return { ...draft, error:'Превышен бюджет' }
    if (ids.length === size) return { ...draft, valid:true, reserve:0 }
    let reserve = 0, missing = size - ids.length
    const pool = [...owned].filter(id => Number.isInteger(id) && Object.hasOwn(costs, id) && !selected.has(id))
    for (const id of pool.sort((a,b) => cost(a) - cost(b))) {
      if (divine(id) && gods >= 1 || isSpell(id) && spells >= 4) continue
      if (divine(id)) gods++
      if (isSpell(id)) spells++
      reserve += cost(id)
      if (--missing === 0) break
    }
    if (missing) return { ...draft, error:'Не хватает доступных карт' }
    if (reserve > left) return { ...draft, reserve, error:'Не хватит ОС на оставшиеся карты' }
    return { ...draft, reserve }
  }
  return { cost, checkDeck }
}

export const { cost, checkDeck } = supplyRules(initial)
