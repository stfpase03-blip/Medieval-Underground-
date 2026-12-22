import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {add,mul,qmul,qrot} from '../src/duel/math.mjs';import {createMatch} from '../src/duel/duel.mjs';import {createFencer} from '../src/ai/fencer.mjs';
function rig(n){const b=fs.readFileSync(new URL(`../assets/models/${n}.glb`,import.meta.url)),l=b.readUInt32LE(12),g=JSON.parse(b.subarray(20,20+l)),bones={};
 const go=(i,pn,pq,pp)=>{const x=g.nodes[i],t=mul(x.translation??[0,0,0],.01),q=qmul(pq,x.rotation??[0,0,0,1]),p=add(pp,qrot(pq,t));bones[x.name]={parent:pn,t,bindQ:q,bindP:p};for(const c of x.children??[])go(c,x.name,q,p);};go(g.nodes.findIndex(x=>x.name==='Hips'),null,[0,0,0,1],[0,0,0]);return {bones};}
export const rigs=[rig('knight'),rig('man-at-arms')];
export function kampf(s,lv=['normal','normal'],armour=[true,false],zaehl={}){let x=s*48271;const rnd=()=>(x=x*16807%2147483647)/2147483647,m=createMatch(armour.map(p=>rigs[p?0:1]),armour,rnd),ai=lv.map(l=>createFencer(l,rnd));
 for(let i=0;i<60*180&&!(m.winner!==null&&m.t-m.endT>5);i++){for(const e of m.step(1/60,[ai[0].think(1/60,m.F[0],m.F[1]),ai[1].think(1/60,m.F[1],m.F[0])])){zaehl[e.type]=(zaehl[e.type]||0)+1;if(e.type==='wunde'){const k=e.who+' '+e.kind+' '+e.zone;zaehl[k]=(zaehl[k]||0)+1;}}
  for(const f of m.F){for(const k in f.pose.W)assert.ok(f.pose.W[k].every(Number.isFinite),k);for(const k in f.j)assert.ok(f.j[k][1]>-.15&&f.j[k][1]<2.4,k+' '+f.j[k][1]);}}return m;}
test('30 ganze Kämpfe: gültige Haltung, Sieger, beide Seiten können gewinnen',()=>{const wins=[0,0];let offen=0;
 for(let s=1;s<=30;s++){const m=kampf(s);if(m.winner===null)offen++;else if(m.winner>=0){wins[m.winner]++;const l=m.F[1-m.winner];assert.ok(l.dead||l.gaveUp,'Verlierer liegt oder kniet');}}
 assert.ok(offen<=3,'offen '+offen);assert.ok(wins[0]>0&&wins[1]>0,wins.join());});
