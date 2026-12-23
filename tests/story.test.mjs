import test from 'node:test';import assert from 'node:assert/strict';
import {AUFTRAG,FIGUREN,NAMEN,createSzene,lesezeit} from '../src/spiel/story.mjs';
test('Auftrag: jede Einstellung hat Kamera, bekannte Sprecher und bekannte Figuren',()=>{for(const e of AUFTRAG){assert.equal(e.kam.length,2);if(e.text)assert.ok(NAMEN[e.wer]);for(const n of Object.keys(e.tut??{}))assert.ok(n==='held'||FIGUREN[n],n);assert.ok(lesezeit(e)>=3&&lesezeit(e)<12);}assert.ok(AUFTRAG.at(-1).ende);});
test('Auftrag bleibt am Ende stehen, statt über das Ende zu laufen',()=>{const m=createSzene(AUFTRAG,{},{});for(let i=0;i<60*90;i++)m.step(1/60);assert.equal(m.i,AUFTRAG.length-1);assert.equal(m.weiter(),false);});
