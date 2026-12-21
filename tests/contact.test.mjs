import {test} from 'node:test';import assert from 'node:assert/strict';import {segmentContact,bodyZones} from '../src/combat/contact.mjs';
const zones=bodyZones({x:0,z:0});
test('head contact',()=>assert.equal(segmentContact({x:0,y:1.65,z:-2},{x:0,y:1.65,z:2},zones).region,'head'));
test('miss',()=>assert.equal(segmentContact({x:2,y:1,z:-2},{x:2,y:1,z:2},zones),null));
test('leg contact',()=>assert.equal(segmentContact({x:.16,y:.45,z:-2},{x:.16,y:.45,z:2},zones).region,'leg'));
