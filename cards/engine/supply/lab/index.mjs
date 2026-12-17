import { supplyRules } from '../rules.mjs'
import { revised } from './proposed.mjs'
export { revised }
export const { cost, checkDeck } = supplyRules(revised)
