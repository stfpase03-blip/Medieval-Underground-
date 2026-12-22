import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {add,mul,qmul,qrot} from '../src/duel/math.mjs';import {createMatch} from '../src/duel/duel.mjs';import {createFencer} from '../src/ai/fencer.mjs';
function rig(n){const b=fs.readFileSync(new URL(`../assets/models/${n}.glb`,import.meta.url)),l=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+l)),bones={};
 const go=(i,pn,pq,pp)=>{const x=g.nodes[i],t=mul(x.translation??[0,0,0],.01),q=qmul(pq,x.rotation??[0,0,0,1]),p=add(pp,qrot(pq,t));bones[x.name]={parent:pn,t,bindQ:q,bindP:p};for(const c of x.children??[])go(c,x.name,q,p);};go(g.nodes.findIndex(x=>x.name==='Hips'),null,[0,0,0,1],[0,0,0]);return {bones};}
const rigs=[rig('knight'),rig('man-at-arms')];
test('30 ganze Kämpfe: immer gültige Haltung, meist ein Sieger, beide Seiten können gewinnen',()=>{const wins=[0,0];let open=0;
 for(let s=1;s<=30;s++){let x=s*48271;const rnd=()=>(x=x*16807%2147483647)/2147483647,m=createMatch(rigs,[true,false],rnd),ai=[createFencer('normal',rnd),createFencer('normal',rnd)];
  for(let i=0;i<60*180&&!(m.winner!==null&&m.t-m.endT>5);i++){m.step(1/60,[ai[0].think(1/60,m.F[0],m.F[1]),ai[1].think(1/60,m.F[1],m.F[0])]);for(const f of m.F){for(const k in f.pose.W)assert.ok(f.pose.W[k].every(Number.isFinite),k);for(const k in f.j)assert.ok(f.j[k][1]>-.12&&f.j[k][1]<2.3,k+f.j[k][1]);}}
  if(m.winner===null)open++;else if(m.winner>=0){wins[m.winner]++;assert.ok(m.F[1-m.winner].dead,'Verlierer liegt still');}}
 assert.ok(open<=3);assert.ok(wins[0]>0&&wins[1]>0,wins.join());});
