import {segmentContact,bodyZones} from './contact.mjs';
import {strike} from '../core/duel.mjs';
export const createCombatState=()=>({stamina:100,recovery:0,guard:false,dodge:0});
export function tickCombat(s,dt,guard=false){return {...s,guard,dodge:Math.max(0,s.dodge-dt),recovery:Math.max(0,s.recovery-dt),stamina:Math.min(100,s.stamina+dt*(guard?3:18))};}
const moves={cut:{cost:18,range:1.8,power:10,recovery:.65},thrust:{cost:24,range:2.1,power:14,recovery:.85}};
export function performAttack(duel,states,positions,attacker,kind,region='torso'){
 const m=moves[kind],s=states[attacker],target=1-attacker;
 if(!['torso','arm','leg','head'].includes(region)||!m||!s||duel.winner!==null||s.recovery>0||s.dodge>0||s.stamina<m.cost)return {duel,states};
 const next=states.slice();next[attacker]={...s,stamina:s.stamina-m.cost,recovery:m.recovery/duel.fighters[attacker].effects.handling};
 const a=positions[attacker],b=positions[target];
 if(Math.hypot(a.x-b.x,a.z-b.z)>m.range)return {duel,states:next};
 const y={head:1.65,torso:1.12,arm:1.1,leg:.45}[region];
 const offset=region==='arm'?.42:region==='leg'?.16:0;
 const start={x:a.x+offset,y,z:a.z};
 const end={x:b.x+offset,y,z:b.z};
 const contact=segmentContact(start,end,bodyZones(b),.025);
 if(!contact)return {duel,states:next};
 region=contact.region;
 let power=next[target].dodge>0?0:m.power*(region==='head'?1.3:region==='torso'?1:.8);
 if(power>0&&next[target].guard&&next[target].stamina>=12){next[target]={...next[target],stamina:next[target].stamina-12};power=0;}
 return {duel:strike(duel,attacker,{kind,region,power}),states:next,contact:power>0?contact:null};
}

export function beginDodge(s){if(s.recovery>0||s.dodge>0||s.stamina<25)return s;return {...s,stamina:s.stamina-25,dodge:.25,recovery:.55,guard:false};}
