import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createClock} from '../src/core/clock.mjs';
test('fixed simulation steps',()=>{const c=createClock();let n=0;c.advance(1/120,()=>n++);c.advance(1/120,()=>n++);assert.equal(n,1);});
test('background resume is bounded',()=>{const c=createClock();assert.equal(c.advance(60,()=>{}),5);});
test('reset clears elapsed time',()=>{const c=createClock();c.advance(1/120,()=>{});c.reset();assert.equal(c.advance(1/120,()=>{}),0);});
