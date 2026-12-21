import {test} from 'node:test';import assert from 'node:assert/strict';import {moveInArena} from '../src/world/arena.mjs';
test('arena bounds constrain movement',()=>assert.equal(moveInArena({x:7,z:0},['right'],1).x,8));
test('diagonal movement is normalized',()=>{const p=moveInArena({x:0,z:0},['right','forward'],1);assert.ok(Math.abs(Math.hypot(p.x,p.z)-3)<1e-9);});
