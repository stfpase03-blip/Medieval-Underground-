import {createInput} from './mobile/input.mjs';
import {bindControls} from './mobile/bind-controls.mjs';
import {createClock} from './core/clock.mjs';
import {moveInArena} from './world/arena.mjs';
import {createArena} from './graphics/scene.mjs';
const status=document.querySelector('#status');
try{await import('https://cdn.jsdelivr.net/npm/babylonjs@7.54.3/babylon.js');const B=globalThis.BABYLON;if(!B)throw Error('Engine unavailable');const input=createInput();bindControls(document.querySelector('#controls'),input);const {engine,scene,camera,player}=createArena(B,document.querySelector('#arena'));const clock=createClock();let p={x:0,z:0};engine.runRenderLoop(()=>{clock.advance(engine.getDeltaTime()/1000,dt=>{p=moveInArena(p,input.snapshot(),dt);});player.position.x=p.x;player.position.z=p.z;camera.target.set(p.x,1,p.z);scene.render();});window.addEventListener('resize',()=>engine.resize());document.addEventListener('visibilitychange',()=>clock.reset());status.textContent='Arena – Bewegungsprototyp';}catch(e){status.textContent='Arena konnte nicht geladen werden: '+e.message;}
