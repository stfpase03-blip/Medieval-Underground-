import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createAnimationController} from '../src/graphics/animation-controller.mjs';
test('switches clips without restarting looping state',()=>{
 const events=[];
 const groups=['Idle','Attack'].map(name=>({name,start(loop){events.push([name,loop]);},stop(){events.push([name,'stop']);}}));
 const c=createAnimationController(groups,{idle:'Idle',attack:'Attack',block:'Block'});
 assert.equal(c.play('idle'),true);
 c.play('idle');
 assert.equal(c.play('block'),false);
 c.play('attack',false);
 c.stop();
 assert.deepEqual(events,[['Idle',true],['Idle','stop'],['Attack',false],['Attack','stop']]);
 assert.deepEqual(c.missing(),['block']);
});
