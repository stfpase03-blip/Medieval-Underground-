import {test} from 'node:test';import assert from 'node:assert/strict';import {createInput} from '../src/mobile/input.mjs';
test('multi touch release is independent',()=>{const i=createInput();i.set(1,'move');i.set(2,'attack');i.release(1);assert.deepEqual(i.snapshot(),['attack']);});
test('cancel clears input',()=>{const i=createInput();i.set(1,'attack');i.clear();assert.deepEqual(i.snapshot(),[]);});
