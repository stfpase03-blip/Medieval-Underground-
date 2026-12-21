import {test} from 'node:test';import assert from 'node:assert/strict';import {createDuel} from '../src/core/duel.mjs';import {attackInArena} from '../src/combat/arena-combat.mjs';
test('out of range misses',()=>{const d=createDuel();assert.equal(attackInArena(d,0,[{x:0,z:0},{x:0,z:3}]),d);});
test('in range damages opponent',()=>assert.equal(attackInArena(createDuel(),0,[{x:0,z:0},{x:0,z:1}]).fighters[1].health,90));
