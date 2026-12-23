import test from 'node:test';import assert from 'node:assert/strict';
import {rigs} from './duel-simulation.test.mjs';import {createMatch,FELD} from '../src/duel/duel.mjs';
test('Am Kartenrand: vorbeischlüpfen bringt einen auf die andere Seite, ohne Kraft und auf beiden Seiten',()=>{for(const seite of [-1,1]){const m=createMatch([rigs[0],rigs[1]],[true,false],()=>.4),[a,b]=m.F;a.p=[seite*(FELD.duell-.05),0,0];b.p=[seite*(FELD.duell-1.6),0,0];a.stam=2;for(let i=0;i<20;i++)m.step(1/60,[{mz:0},{mz:0}]);
  assert.ok(a.rand>0);assert.ok(a.dodge(0,1));for(let i=0;i<45;i++)m.step(1/60,[{mz:0},{mz:0}]);assert.ok((a.p[0]-b.p[0])*seite<-.6,'vorbei: '+a.p[0]+' / '+b.p[0]);assert.ok(Math.abs(a.p[2])<.35);}});
test('Kartenrand: Stöße gegen den Rand gehen an den Angreifer zurück',()=>{const m=createMatch([rigs[0],rigs[1]],[true,false],()=>.4),[a,b]=m.F;a.p=[-FELD.duell+.05,0,0];b.p=[-FELD.duell+1.4,0,0];a.push=[-3,0,0];m.step(1/60,[{mz:0},{mz:0}]);assert.ok(b.push[0]>1);});
