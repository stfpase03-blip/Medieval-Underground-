import {test} from 'node:test';import assert from 'node:assert/strict';import {createDuel,strike} from '../src/core/duel.mjs';
test('duel targets opponent and ends at defeat',()=>{const a=createDuel();const b=strike(a,0,{kind:'cut',region:'torso',power:100});assert.equal(b.winner,0);assert.equal(b.fighters[0].health,100);assert.equal(a.fighters[1].health,100);assert.equal(strike(b,1,{kind:'cut',region:'arm',power:10}),b);});
test('invalid attacker rejected',()=>assert.throws(()=>strike(createDuel(),2,{})));
