import {createFighter,applyHit} from './state.mjs';
export const createDuel=()=>({fighters:[createFighter(),createFighter()],winner:null});
export function strike(duel,attacker,hit){if(attacker!==0&&attacker!==1)throw new RangeError('Invalid attacker');if(duel.winner!==null)return duel;const target=1-attacker;const fighters=duel.fighters.slice();fighters[target]=applyHit(fighters[target],hit);return {fighters,winner:fighters[target].health===0?attacker:null};}
