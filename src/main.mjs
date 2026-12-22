import {createClock} from './core/clock.mjs';
import {createStage} from './graphics/stage.mjs';
import {loadModel,createFigure} from './graphics/figure.mjs';
import {createBloodFx} from './graphics/blood.mjs';
import {createMatch} from './duel/duel.mjs';
import {createFencer} from './ai/fencer.mjs';
import {createSound} from './audio/sound.mjs';
import {bindDuelControls} from './mobile/duel-controls.mjs';
import {ZONES} from './injuries/stab-wounds.mjs';
import {add,sub,mul,mad,dot,cross,len,norm,lerp,mix,damp,clamp} from './duel/math.mjs';
const $=s=>document.querySelector(s),B=globalThis.BABYLON,bar=$('#laden i'),say=t=>{$('#laden span').textContent=t;};
const NAMES=['Ritter','Waffenknecht'];
async function boot(){
  if(!B)throw Error('Die 3D-Technik konnte nicht geladen werden. Bist du online?');
  const stage=createStage(B,$('#arena')),{engine,scene,camera}=stage,sound=createSound();
  const got={},size={k:5164020,m:5224852,s:432180},prog=k=>e=>{got[k]=e.loaded;bar.style.width=Math.min(96,100*Object.values(got).reduce((a,b)=>a+b,0)/(size.k+size.m+size.s))+'%';};
  const [knight,arms,sword]=await Promise.all([loadModel(B,scene,'knight.glb',undefined,prog('k')),loadModel(B,scene,'man-at-arms.glb',undefined,prog('m')),loadModel(B,scene,'sword.glb',undefined,prog('s'))]);
  stage.props().catch(()=>{});
  const fx=createBloodFx(B,scene),sparks=makeSparks(B,scene),dust=makeDust(B,scene);
  const both=[createFigure(B,stage,knight,sword,'A_'),createFigure(B,stage,arms,sword,'B_')],clock=createClock(1/60,4);
  let match,figs=[],ai,demo=null,who=0,level='normal',playing=false,slow=1,slowT=0,shake=0,punch=0,camP=null,camT=null,drips=[],breathT=[0,0],ended=false,frames=0;
  const ctl=bindDuelControls($('#steuerung'),$('#arena'));
  function setup(){const e=1-who;both.forEach(f=>f.reset());figs=[both[who],both[e]];
    match=createMatch(figs.map(f=>f.rig),[who===0,e===0],Math.random,innerWidth<innerHeight?2.2:1.07);
    match.F.forEach((f,i)=>{f.clutchAt=()=>{const w=figs[i].wounds.findLast?.(w=>w.zone===f.clutch?.zone);return w?f.fromBind(w.bone,w.pos):null;};f.clutchN=()=>{const w=figs[i].wounds.findLast?.(w=>w.zone===f.clutch?.zone);return w?f.dirFromBind(w.bone,w.n):null;};});
    ai=createFencer(level);demo=createFencer('normal');fx.clear();drips=[];ended=false;camP=null;clock.reset();slow=1;slowT=0;
    $('#nameA').textContent=NAMES[who];$('#nameB').textContent=NAMES[e];$('#wundenA').textContent=$('#wundenB').textContent='';$('#ende').hidden=true;hud();view(1);}
  function hud(){match.F.forEach((f,i)=>{const n='AB'[i];$('#blut'+n).style.transform=`scaleX(${f.body.blood/100})`;$('#kraft'+n).style.transform=`scaleX(${f.stam/100})`;});}
  function chips(i){const el=$('#wunden'+'AB'[i]),c={};for(const w of match.F[i].body.wounds)c[w.zone]=(c[w.zone]||0)+1;el.textContent=Object.entries(c).map(([z,n])=>ZONES[z].text+(n>1?' ×'+n:'')).join(' · ');}
  const pan=p=>{const r=camera.getDirection(B.Axis.X);const d=sub(p,[camera.position.x,camera.position.y,camera.position.z]);return clamp((d[0]*-r.x+d[2]*-r.z)*-.18,-.7,.7);};
  function events(ev){for(const e of ev){const f=match.F[e.who??e.by??0];const at=e.at??e.point??[f.p[0],1.2,f.p[2]],pn=pan(at);
    if(e.type==='schwung'){sound.swing(pn);sound.effort(pn,f.plate);}
    else if(e.type==='schritt'){sound.step(pn,f.plate,e.drag);if(e.v>1.6)dust(e.at,3);}
    else if(e.type==='parade'){sound.clash(pn,true);sparks(at,16);shake=Math.max(shake,.5);if(e.broken)sound.plate(pn);}
    else if(e.type==='platte'){sound.plate(pn);sound.clash(pn);sparks(at,12);shake=Math.max(shake,.6);}
    else if(e.type==='prell'){sound.thud(pn);sound.hurt(pn,'arm',f.plate);shake=Math.max(shake,.6);}
    else if(e.type==='wunde'){const o=figs[e.who].wound(e.w,f.plate);e.w.fig=o;const p=f.fromBind(o.bone,o.pos),n=f.dirFromBind(o.bone,o.n);
      fx.spray(p,add(n,[0,.15,0]),10+14*e.depth|0,1.3,.55);figs[e.by].bloodSword(e.depth);sound.stab(pn);if(!f.dying)sound.hurt(pn,e.zone,f.plate);
      slow=.22;slowT=.42;punch=1;shake=1;drips.push({i:e.who,o,t:0});chips(e.who);navigator.vibrate?.(35);}
    else if(e.type==='gezogen'){const o=e.hit.fig;if(o){const g=match.F[e.hit.who],p=g.fromBind(o.bone,o.pos),n=g.dirFromBind(o.bone,o.n);fx.spray(p,add(n,[0,.3,0]),16+20*o.depth*(o.zone==='hals'?2:1)|0,o.zone==='hals'?2.6:1.9,.4,1.15);sound.pull(pn);}}
    else if(e.type==='sterben')sound.die(pn,f.plate);
    else if(e.type==='aufschlag'){sound.fall(pn,f.plate);dust(at,14);shake=Math.max(shake,.7);f.pool=.01;}
  }}
  function bleed(dt){for(const d of drips){const f=match.F[d.i];d.t-=dt;const w=f.body.wounds.find(x=>x.zone===d.o.zone);if(d.t<=0&&d.o.age<40&&!f.dead){const neck=d.o.zone==='hals',p=f.fromBind(d.o.bone,d.o.pos),n=f.dirFromBind(d.o.bone,d.o.n);
        d.t=neck?.09:.16+d.o.age*.06;fx.spray(p,add(mul(n,neck?1:.5),[0,neck?.25:-.2,0]),neck?3:1+(d.o.age<2),neck?1.5*(.6+.5*Math.abs(Math.sin(f.time*4.4))):.45,.3,neck?1.1:.95);}}
    match.F.forEach((f,i)=>{if(f.pool&&f.falls){f.pool+=dt;const w=figs[i].wounds;if(!f.pooled&&f.pool>.7&&w.length){f.pooled=true;for(const o of w.slice(-4)){const p=f.fromBind(o.bone,o.pos);fx.splat(p[0],p[2],.24+.16*o.depth+(o.zone==='hals'?.15:0),.07);}}}
      breathT[i]-=dt;if(breathT[i]<=0&&f.alive){const e=f.fx,a=clamp((100-f.stam)/70)+e.lung*1.5+e.weak;breathT[i]=1.15-.4*clamp(a/2);f.inn=!f.inn;if(a>.35)sound.breath(pan([f.p[0],1.6,f.p[2]]),Math.min(2,a),f.inn);}
      if(f.klang){f.klang=false;sound.drop(pan([f.p[0],0,f.p[2]]));}});}
  function view(dt){const [a,b]=match.F,asp=engine.getRenderWidth()/engine.getRenderHeight();const pa=[a.p[0],0,a.p[2]],pb=[b.p[0],0,b.p[2]];let d=sub(pb,pa),l=len(d)||1;d=mul(d,1/l);
    if(a.rag||b.rag)d=view.d??d;view.d=view.d?norm(lerp(view.d,d,damp(3,dt))):d;d=view.d;
    const back=mix(1.12,.2,clamp((asp-.5)/1.0)),v=cross([0,1,0],d),dir=add(mul(v,-Math.cos(back)),mul(d,-Math.sin(back)));
    const ht=Math.tan(camera.fov/2)*asp,wide=(Math.min(l,3.4)*Math.cos(back)+(match.winner===null?1.45:2.3))/(2*ht);let dist=Math.max(wide,3.45+(match.winner===null?.3:.85)*Math.min(l,3.4)*Math.sin(back));
    punch=mix(punch,0,damp(3.2,dt));dist*=1-.13*punch;
    const low=Math.min(a.pose.torso.mid[1],b.pose.torso.mid[1]);const t=lerp(pa,pb,.5+.12*Math.sin(back)),T=[t[0],mix(.86,1.08,clamp(low/1.1))-(asp<.8?.12:0),t[2]],P=add(add(t,mul(dir,dist)),[0,1.42+.12*Math.sin(back)*2,0]);
    camP=camP?lerp(camP,P,damp(4.2,dt)):P;camT=camT&&camP!==P?lerp(camT,T,damp(5,dt)):T;shake=mix(shake,0,damp(8,dt));const k=shake*.02;
    camera.position.set(camP[0]+(Math.random()-.5)*k,camP[1]+(Math.random()-.5)*k,camP[2]+(Math.random()-.5)*k);camera.setTarget(new B.Vector3(camT[0],camT[1],camT[2]));stage.frame(t[0],t[2]);}
  function command(){const s=ctl.read(),f=match.F[0];const r=norm([camT[0]-camP[0],0,camT[2]-camP[2]]),x=cross(r,[0,1,0]),w=add(mul(x,s.x),mul(r,-s.y));
    const c={mx:dot(w,f.left()),mz:dot(w,f.fwd()),guard:s.guard};
    if(s.stab&&f.start('stich',s.stab)||s.cut&&f.start('hieb','rumpf')||s.dodge&&(f.dodge(c.mx,c.mz),true))ctl.done();
    if(s.stab)match.F[1].aimH=.2+Math.random()*.85;return c;}
  setup();
  let fpsT=0,fpsN=0;
  const frame=dtR=>{const dt=Math.min(.05,dtR);slowT-=dt;slow=mix(slow,slowT>0?.22:1,damp(slowT>0?30:7,dt));const sdt=dt*slow;
    clock.advance(sdt,h=>{const F=match.F;const c=playing?command():demo.think(h,F[0],F[1]);events(match.step(h,[c,ai.think(h,F[1],F[0])]));bleed(h);});
    match.F.forEach((f,i)=>figs[i].sync(f,sdt));fx.update(sdt);sparks.update(sdt);dust.update(sdt);view(dt);hud();
    if(match.winner!==null&&!ended&&match.t-match.endT>3.4){ended=true;if(playing){$('#ende').hidden=false;$('#ende h2').textContent=match.winner===0?'Sieg':match.winner===1?'Gefallen':'Beide gefallen';$('#ende p').textContent=match.winner===0?(match.F[0].body.wounds.length?`Du stehst noch, mit ${match.F[0].body.wounds.length} ${match.F[0].body.wounds.length===1?'Wunde':'Wunden'}.`:'Ohne einen Kratzer.'):'Block halten, dann nach der Parade zustechen.';}else setup();}
    fpsT+=dtR;fpsN++;if(fpsT>2.5){const fps=fpsN/fpsT,h=engine.getHardwareScalingLevel();if(fps<42&&h<1.1)engine.setHardwareScalingLevel(h*1.22);fpsT=fpsN=0;}};
  await scene.whenReadyAsync();view(1);
  let run=true;engine.runRenderLoop(()=>{if(run)frame(engine.getDeltaTime()/1000);scene.render();});
  addEventListener('resize',()=>engine.resize());document.addEventListener('visibilitychange',()=>{clock.reset();ctl.clear();});
  bar.style.width='100%';$('#laden').hidden=true;$('#menue').hidden=false;
  const begin=()=>{sound.start();playing=true;document.body.classList.add('spielt');$('#menue').hidden=true;ctl.clear();setup();};
  $('#los').onclick=()=>{who=+document.querySelector('[name=wer]:checked').value;level=document.querySelector('[name=stufe]:checked').value;begin();};
  $('#nochmal').onclick=begin;$('#zurueck').onclick=()=>{playing=false;document.body.classList.remove('spielt');$('#menue').hidden=false;setup();};
  $('#ton').onclick=e=>{const m=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',m);e.currentTarget.textContent=m?'Ton aus':'Ton an';sound.mute(m);};
  globalThis.duell={get match(){return match;},get figs(){return figs;},frame,stage,events,pause(v){run=!v;},begin,set(w){who=w;setup();},cam(p,t){camera.position.set(...p);camera.setTarget(new B.Vector3(...t));}};
}
function pool(B,scene,mat,n,mesh){mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;const m=new Float32Array(n*16);mesh.thinInstanceSetBuffer('matrix',m,16,false);return {m,L:[],i:0,n,flush:()=>mesh.thinInstanceBufferUpdated('matrix')};}
function makeSparks(B,scene){const mat=new B.StandardMaterial('funken',scene);mat.emissiveColor=new B.Color3(1,.78,.42);mat.disableLighting=true;const q=pool(B,scene,mat,60,B.MeshBuilder.CreateBox('funke',{size:1},scene));
  const f=(at,n)=>{for(let k=0;k<n;k++)q.L[q.i++%q.n]={p:at.slice(),v:[(Math.random()-.5)*5,Math.random()*3,(Math.random()-.5)*5],t:.12+Math.random()*.22};};
  f.update=dt=>{for(let i=0;i<q.n;i++){const s=q.L[i];if(!s||s.t<=0){q.m.fill(0,i*16,i*16+16);continue;}s.t-=dt;s.v[1]-=9*dt;s.p=mad(s.p,s.v,dt);const y=mul(s.v,.012),n=norm(s.v),x=mul(norm(cross(n,[.3,1,.2])),.0028),z=cross(n,x);q.m.set([...x,0,...y,0,...z,0,...s.p,1],i*16);}q.flush();};return f;}
function makeDust(B,scene){const t=new B.DynamicTexture('staub',64,scene,false),g=t.getContext(),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(196,178,150,.5)');r.addColorStop(1,'rgba(196,178,150,0)');g.clearRect(0,0,64,64);g.fillStyle=r;g.fillRect(0,0,64,64);t.update();t.hasAlpha=true;
  const mat=new B.StandardMaterial('staub',scene);mat.diffuseTexture=t;mat.useAlphaFromDiffuseTexture=true;mat.emissiveColor=new B.Color3(.62,.57,.5);mat.disableLighting=true;mat.backFaceCulling=false;mat.alpha=.55;const P=[];
  const f=(at,n)=>{for(let k=0;k<n;k++){let s=P.find(x=>x.t<=0);if(!s){if(P.length>24)return;const m=B.MeshBuilder.CreatePlane('st',{size:1},scene);m.material=mat;m.billboardMode=7;m.isPickable=false;s={m};P.push(s);}const a=Math.random()*6.28;s.p=[at[0]+Math.cos(a)*.08,.05,at[2]+Math.sin(a)*.08];s.v=[Math.cos(a)*(.25+n*.05),.16,Math.sin(a)*(.25+n*.05)];s.t=s.T=.7+Math.random()*.5;s.s=.1+n*.012;s.m.setEnabled(true);}};
  f.update=dt=>{for(const s of P){if(s.t<=0){s.m.setEnabled(false);continue;}s.t-=dt;s.v=mul(s.v,Math.exp(-2*dt));s.p=mad(s.p,s.v,dt);s.m.position.set(...s.p);const u=1-s.t/s.T;s.m.scaling.setAll(s.s*(1+u*3));s.m.visibility=Math.max(0,(1-u)*.8);}};return f;}
boot().catch(e=>{$('#laden').hidden=false;$('#laden').classList.add('fehler');say('Konnte nicht starten: '+e.message);console.error(e);});
