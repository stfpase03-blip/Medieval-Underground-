import {validateHit} from '../combat/hit.mjs';
import {injuryEffects} from '../injuries/effects.mjs';
export const createFighter = () => ({health:100,wounds:[],effects:injuryEffects([])});
export function applyHit(fighter, event) {
 const hit = validateHit(event);
 if (fighter.health === 0 || hit.power === 0) return fighter;
 const wounds = [...fighter.wounds,{kind:hit.kind,region:hit.region,power:hit.power}];
 return {health:Math.max(0,fighter.health-hit.power),wounds,effects:injuryEffects(wounds)};
}
