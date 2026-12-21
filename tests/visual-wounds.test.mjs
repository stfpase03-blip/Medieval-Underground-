import {test} from 'node:test';import assert from 'node:assert/strict';import {createVisualWound,addVisualWound} from '../src/injuries/visual-wounds.mjs';
const make=(id,kind='cut')=>createVisualWound({id,meshId:'body',kind,u:.2,v:.5});
test('cut and thrust have different cosmetic shapes',()=>assert.notEqual(make('a').aspect,make('b','thrust').aspect));
test('wounds retain local coordinates',()=>assert.equal(make('a').u,.2));
test('visual budget bounded and duplicate ignored',()=>{const a=[make('a')];assert.equal(addVisualWound(a,make('a')),a);assert.deepEqual(addVisualWound(a,make('b'),1).map(w=>w.id),['b']);});
