import {strike} from '../core/duel.mjs';
export function attackInArena(duel,attacker,positions){if(attacker!==0&&attacker!==1)throw new RangeError('Invalid attacker');const a=positions[attacker],b=positions[1-attacker];if(Math.hypot(a.x-b.x,a.z-b.z)>1.8)return duel;return strike(duel,attacker,{kind:'cut',region:'torso',power:10});}
