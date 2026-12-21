import {test} from 'node:test';import assert from 'node:assert/strict';import {opponentStep} from '../src/ai/opponent.mjs';
test('opponent approaches without overshoot',()=>assert.equal(opponentStep({x:0,z:0},{x:0,z:3},10).position.z,1.5));
test('opponent attacks in range',()=>assert.equal(opponentStep({x:0,z:0},{x:0,z:1},.1).attack,true));
