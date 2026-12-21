import {createInput} from './mobile/input.mjs';
import {bindControls} from './mobile/bind-controls.mjs';
import {createClock} from './core/clock.mjs';
import {moveInArena} from './world/arena.mjs';
import {createArena} from './graphics/scene.mjs';
import {createDuel} from './core/duel.mjs';
import {attackInArena} from './combat/arena-combat.mjs';
import {opponentStep} from './ai/opponent.mjs';
const status=document.querySelector('#status');
try{await import('https://cdn.jsdelivr.net/npm/babylonjs@7.54.3/babylon.js');const B=globalThis.BABYLON;if(!B)throw Error('Engine unavailable');const input=createInput();bindControls(document.querySelector('#controls'),input);const {engine,scene,camera,player,enemy}=createArena(B,document.querySelector('#arena'));const clock=createClock();let p={x:0,z:0},duel=createDuel(),wasAttack=false,q={x:0,z:3},cooldown=1;engine.runRenderLoop(()=>{clock.advance(engine.getDeltaTime()/1000,dt=>{const actions=input.snapshot();if(duel.winner===null)p=moveInArena(p,actions,dt);const attack=actions.includes('attack');if(attack&&!wasAttack)duel=attackInArena(duel,0,[p,q]);wasAttack=attack;if(duel.winner===null){const next=opponentStep(q,p,dt);q=next.position;cooldown=Math.max(0,cooldown-dt);if(next.attack&&cooldown===0){duel=attackInArena(duel,1,[p,q]);cooldown=1.5;}}status.textContent=duel.winner===0?'Sieg!':duel.winner===1?'Niederlage!':'Du: '+duel.fighters[0].health+' | Gegner: '+duel.fighters[1].health;});enemy.position.x=q.x;enemy.position.z=q.z;player.position.x=p.x;player.position.z=p.z;camera.target.set(p.x,1,p.z);scene.render();});window.addEventListener('resize',()=>engine.resize());document.addEventListener('visibilitychange',()=>clock.reset());status.textContent='Arena – Bewegungsprototyp';}catch(e){status.textContent='Arena konnte nicht geladen werden: '+e.message;}
