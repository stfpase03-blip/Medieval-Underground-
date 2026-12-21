import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDuel} from '../src/core/duel.mjs';
import {createCombatState,tickCombat,performAttack} from '../src/combat/actions.mjs';
const setup=()=>[createDuel(),[createCombatState(),createCombatState()],[{x:0,z:0},{x:0,z:1.5}]];
test('thrust costs stamina and prevents immediate repeat',()=>{let [d,s,p]=setup();let r=performAttack(d,s,p,0,'thrust');assert.equal(r.duel.fighters[1].health,86);assert.equal(r.states[0].stamina,76);assert.equal(performAttack(r.duel,r.states,p,0,'cut').duel,r.duel);});
test('guard blocks and consumes stamina',()=>{let [d,s,p]=setup();s[1]=tickCombat(s[1],0,true);let r=performAttack(d,s,p,0,'cut');assert.equal(r.duel.fighters[1].health,100);assert.equal(r.states[1].stamina,88);});
test('miss still costs stamina',()=>{let [d,s,p]=setup();p[1].z=4;let r=performAttack(d,s,p,0,'cut');assert.equal(r.duel,d);assert.equal(r.states[0].stamina,82);});
