import {strike} from '../core/duel.mjs';
export const createCombatState=()=>({stamina:100,recovery:0,guard:false});
export function tickCombat(s,dt,guard=false){return {...s,guard,recovery:Math.max(0,s.recovery-dt),stamina:Math.min(100,s.stamina+dt*(guard?3:18))};}
const moves={cut:{cost:18,range:1.8,power:10,recovery:.65},thrust:{cost:24,range:2.1,power:14,recovery:.85}};
export function performAttack(duel,states,positions,attacker,kind){
 const m=moves[kind],s=states[attacker],target=1-attacker;
 if(!m||!s||duel.winner!==null||s.recovery>0||s.stamina<m.cost)return {duel,states};
 const next=states.slice();next[attacker]={...s,stamina:s.stamina-m.cost,recovery:m.recovery};
 const a=positions[attacker],b=positions[target];
 if(Math.hypot(a.x-b.x,a.z-b.z)>m.range)return {duel,states:next};
 let power=m.power;
 if(next[target].guard&&next[target].stamina>=12){next[target]={...next[target],stamina:next[target].stamina-12};power=0;}
 return {duel:strike(duel,attacker,{kind,region:'torso',power}),states:next};
}
