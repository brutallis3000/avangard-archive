import {cost,checkDeck,allIds} from '../../rules.mjs'
export {checkDeck}
export const revised=Object.freeze(Object.fromEntries([0,...allIds].map(i=>[i,cost(i)])))
