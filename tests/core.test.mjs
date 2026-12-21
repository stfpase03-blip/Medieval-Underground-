import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createFighter,applyHit} from '../src/core/state.mjs';
test('hit persists without mutating original',()=>{const a=createFighter();const b=applyHit(a,{kind:'cut',region:'leg',power:20});assert.equal(a.health,100);assert.equal(b.health,80);assert.equal(b.wounds.length,1);assert.ok(b.effects.mobility<1);});
test('invalid hits rejected',()=>assert.throws(()=>applyHit(createFighter(),{kind:'cut',region:'leg',power:NaN})));
test('health clamped and defeated fighter unchanged',()=>{const a=applyHit(createFighter(),{kind:'blunt',region:'torso',power:100});assert.equal(a.health,0);assert.equal(applyHit(a,{kind:'cut',region:'arm',power:20}),a);});
