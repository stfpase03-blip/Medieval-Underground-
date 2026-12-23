import test from 'node:test';import assert from 'node:assert/strict';
import {rigs} from './duel-simulation.test.mjs';import {createFrei,createKreiser,createKamera,lauf,PLATZ,KAM} from '../src/duel/frei.mjs';import {createFencer} from '../src/ai/fencer.mjs';import {readFrei} from '../src/mobile/duel-controls.mjs';
const zufall=s=>{let x=s*48271;return ()=>(x=x*16807%2147483647)/2147483647;};
test('Von hinten: 24 Kämpfe mit Sieger auf beiden Seiten, bleiben auf dem Platz und nutzen die Tiefe',()=>{const wins=[0,0];let offen=0,tiefe=0;for(let s=1;s<=24;s++){const rnd=zufall(s),m=createFrei([rigs[s%2],rigs[1-s%2]],[s%2===0,s%2===1],rnd,[{},{}]),ai=[0,1].map(()=>createKreiser(createFencer('normal',rnd),rnd)),K=createKamera();
  for(let i=0;i<60*150&&m.winner===null;i++){m.step(1/60,[ai[0].think(1/60,m.F[0],m.F[1]),ai[1].think(1/60,m.F[1],m.F[0])]);for(const f of m.F){assert.ok(f.p.every(Number.isFinite));if(f.alive)assert.ok(f.p[0]>=PLATZ[0]&&f.p[0]<=PLATZ[1]&&f.p[2]>=PLATZ[2]&&f.p[2]<=PLATZ[3]);tiefe=Math.max(tiefe,Math.abs(f.p[2]-1));}
    const k=K.frame(1/60,m.F[0],m.F[1],2,false);assert.ok(k.p[2]>KAM[2]-1&&k.p[2]<KAM[3]+1,'Kamera '+k.p);}
  if(m.winner===null)offen++;else if(m.winner>=0)wins[m.winner]++;}
 assert.ok(offen<=2,'offen '+offen);assert.ok(wins[0]>4&&wins[1]>4,wins.join());assert.ok(tiefe>1,'Tiefe '+tiefe);});
test('Steuerkreuz passt zur Kamera: vor = weg von der Kamera, rechts = rechts im Bild',()=>{const f={p:[0,0,0]},g={p:[0,0,2]};let v=lauf(f,g,0,0,1).welt;assert.ok(v[2]>.99);v=lauf(f,g,0,1,0).welt;assert.ok(v[0]<-.99);assert.equal(lauf(f,{p:[0,0,8]},0,0,1).rennt,true);assert.equal(lauf(f,g,0,0,1).rennt,false);});
test('Schläge je Richtung',()=>{assert.deepEqual(readFrei(0,0),['schlag1','rumpf']);assert.equal(readFrei(0,1)[0],'stich');assert.equal(readFrei(-1,0)[1],'hals');assert.equal(readFrei(1,0)[1],'bein');assert.equal(readFrei(0,-1)[0],'sturm');});
