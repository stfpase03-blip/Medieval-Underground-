import {test} from 'node:test';import assert from 'node:assert/strict';import {viewportSize} from '../src/graphics/viewport.mjs';import {detectGraphics} from '../src/graphics/capabilities.mjs';
test('scaled landscape viewport',()=>assert.deepEqual(viewportSize(800,400,.8),{width:640,height:320}));
test('invalid viewport rejected',()=>assert.throws(()=>viewportSize(0,400)));
test('unsupported graphics handled',()=>assert.deepEqual(detectGraphics({getContext:()=>null}),{webgl2:false,maxTextureSize:0}));
