import {createClock} from './core/clock.mjs';
import {createStage} from './graphics/stage.mjs';
import {loadModel,createFigure} from './graphics/figure.mjs';
import {createBloodFx} from './graphics/blood.mjs';
import {createMatch} from './duel/duel.mjs';
import {createFencer} from './ai/fencer.mjs';
import {createSound} from './audio/sound.mjs';
import {bindDuelControls,readMove} from './mobile/duel-controls.mjs';
import {ZONES} from './injuries/wounds.mjs';
import {add,sub,mul,mad,cross,dot,len,norm,lerp,mix,damp,clamp} from './duel/math.mjs';
const $=s=>document.querySelector(s),B=globalThis.BABYLON,bar=$('#laden i'),NAMES=['Ritter','Waffenknecht'];
// Kleine Körperfigur je Kämpfer: verletzte Stellen färben sich
const TEILE={kopf:'M20 1h8v9h-8z',hals:'M22 11h4v3h-4z',schulterR:'M10 15h6v6h-6z',schulterL:'M32 15h6v6h-6z',brust:'M17 15h14v11H17z',bauch:'M17 27h14v10H17z',oberarmR:'M9 22h6v9H9z',oberarmL:'M33 22h6v9h-6z',unterarmR:'M7 32h6v11H7z',unterarmL:'M35 32h6v11h-6z',schenkelR:'M16 38h7v12h-7z',schenkelL:'M25 38h7v12h-7z',wadeR:'M16 51h7v13h-7z',wadeL:'M25 51h7v13h-7z'};
for(const n of 'AB')$('#koerper'+n).innerHTML=Object.entries(TEILE).map(([k,d])=>`<path data-z="${k}" d="${d}"/>`).join('');
async function boot(){
  if(!B)throw Error('Die 3D-Technik konnte nicht geladen werden. Bist du online?');
  const stage=createStage(B,$('#arena')),{engine,scene,camera}=stage,sound=createSound(),got={},SUM=8.1e6,prog=k=>e=>{got[k]=e.loaded;bar.style.width=Math.min(96,100*Object.values(got).reduce((a,b)=>a+b,0)/SUM)+'%';};
  const [knight,arms]=await Promise.all([loadModel(B,scene,'knight.glb',prog('k')),loadModel(B,scene,'man-at-arms.glb',prog('m')),stage.village(prog('d'))]);
  const fx=createBloodFx(B,scene),sparks=makeSparks(B,scene),dust=makeDust(B,scene),both=[createFigure(B,stage,knight,'A_',{plate:true,farbe:[.36,.013,.017]}),createFigure(B,stage,arms,'B_',{plate:false,farbe:[.02,.08,.27]})],clock=createClock(1/60,4),ctl=bindDuelControls($('#steuerung'));
  let match,figs=[],ai,demo,who=0,level='leicht',playing=false,slow=1,slowT=0,slowZ=.3,shake=0,punch=0,camP=null,camT=null,drips=[],atemT=[0,0],herzT=0,ended=false,rot=0,meldT=0;
  function setup(){const e=1-who;both.forEach(f=>f.reset());figs=[both[who],both[e]];match=createMatch(figs.map(f=>f.rig),[who===0,e===0]);
    match.F.forEach((f,i)=>{const w=()=>figs[i].wounds.findLast?.(w=>w.zone===f.clutch?.zone&&w.kind!=='platte');f.clutchAt=()=>{const o=w();return o?f.fromBind(o.bone,o.pos):null;};f.clutchN=()=>{const o=w();return o?f.dirFromBind(o.bone,o.n):null;};});
    ai=createFencer(playing?level:'normal');demo=createFencer('normal');fx.clear();drips=[];ended=false;camP=null;clock.reset();slow=1;slowT=0;rot=0;$('#nameA').textContent=NAMES[who];$('#nameB').textContent=NAMES[e];$('#meldung').textContent='';for(const p of document.querySelectorAll('.koerper path')){p.removeAttribute('style');}$('#ende').hidden=true;document.body.classList.remove('aus');hud();view(1);}
  const setze=(id,x)=>{$(id).style.transform=`scaleX(${clamp(x)})`;};
  function hud(){match.F.forEach((f,i)=>{setze('#blut'+'AB'[i],f.body.blood/100);setze('#kraft'+'AB'[i],f.stam/100);});const f=match.F[0];rot=mix(rot,0,.05);$('#schmerz').style.opacity=playing?clamp(rot+f.fx.weak*(.28+.12*Math.sin(f.time*5))):0;}
  function koerper(i,z){const f=match.F[i],w=f.body.wounds.filter(x=>x.zone===z).reduce((s,x)=>s+x.depth*(x.kind==='prellung'?.4:1),0),p=$('#koerper'+'AB'[i]+` [data-z=${z}]`);if(p)p.style.fill=w>1?'#8e0f12':w>.6?'#d3221f':w>0?'#f08a24':'';}
  function meldung(e){const art={stich:'Stich',schnitt:'Schnitt'}[e.kind];$('#meldung').textContent=(e.who?'Treffer: ':'Du bist verletzt: ')+ZONES[e.zone].text+' ('+art+(e.depth>.75?', tief':'')+')';$('#meldung').className=e.who?'gut':'schlecht';meldT=1.9;}
  const pan=p=>clamp((p[0]-(camT?.[0]??0))*.22,-.65,.65);
  function events(ev){for(const e of ev){const f=match.F[e.who??e.by??0],at=e.at??e.point??[f.p[0],1.2,0],pn=pan(at);
    if(e.type==='schwung')sound.schwung(pn,f.plate,e.heavy,e.stich);
    else if(e.type==='schritt'){sound.schritt(pn,f.plate,e.drag,e.v);if(e.v>1.8)dust(e.at,2);}
    else if(e.type==='sprung')sound.sprung(pn,f.plate);
    else if(e.type==='parade'){sound.parade(pn,e);sparks(at,e.perfekt||e.heavy?26:15);shake=Math.max(shake,e.heavy||e.broken?1:.5);if(e.perfekt){slowT=.22;slowZ=.3;punch=.6;if(playing&&e.by===0){$('#meldung').textContent='Perfekt abgewehrt!';$('#meldung').className='gut';meldT=1.2;}}}
    else if(e.type==='platte'){const o=figs[e.who].wound(e.w);sound.platte(pn,{heavy:e.heavy,stich:e.stich,kopf:e.part==='kopf'});sparks(f.fromBind(o.bone,o.pos),e.heavy?20:11);shake=Math.max(shake,e.heavy?1.1:.55);if(e.who===0)rot=.18;}
    else if(e.type==='wunde'){const o=figs[e.who].wound(e.w);e.w.fig=o;const p=f.fromBind(o.bone,o.pos),n=f.dirFromBind(o.bone,o.n),cut=e.kind==='schnitt';
      if(cut)for(const u of [-.7,0,.7])fx.spray(add(p,f.dirFromBind(o.bone,mul(o.line,u))),add(mul(n,.6),mul(e.swing,1.1)),4+7*e.depth|0,2.3,.35);else fx.spray(p,add(n,[0,.15,0]),9+12*e.depth|0,1.3,.55);
      figs[e.by].bloodSword(e.depth);sound.wunde(pn,{kind:e.kind,part:e.part,depth:e.depth,plate:f.plate,tot:f.body.down});
      slowT=e.heavy||!cut?.3:.13;slowZ=e.heavy||!cut?.26:.45;punch=e.heavy||!cut?1:.45;shake=Math.max(shake,.7+.5*e.depth);drips.push({i:e.who,o,t:0});koerper(e.who,e.zone);meldung(e);if(e.who===0){rot=.55;navigator.vibrate?.(40);}}
    else if(e.type==='gezogen'){const o=e.hit.fig;if(o){const g=match.F[e.hit.who];fx.spray(g.fromBind(o.bone,o.pos),add(g.dirFromBind(o.bone,o.n),[0,.3,0]),14+18*o.depth*(o.part==='hals'?2:1)|0,o.part==='hals'?2.6:1.9,.4,1.1);sound.raus(pn);}}
    else if(e.type==='sterben')sound.tod(pn,f.plate,f.dying?.zone==='hals');
    else if(e.type==='ergibt'){sound.stoss(pn,f.plate);}
    else if(e.type==='aufschlag'){sound.sturz(pn,f.plate);dust(at,12);shake=Math.max(shake,.8);f.pool=.01;}}}
  function bluten(dt){for(const d of drips){const f=match.F[d.i];d.t-=dt;if(d.t<=0&&d.o.age<40&&!f.dead){const hals=d.o.part==='hals',p=f.fromBind(d.o.bone,d.o.pos),n=f.dirFromBind(d.o.bone,d.o.n),tief=d.o.part==='schenkel'&&d.o.depth>.7&&d.o.age<6;
        d.t=hals?.08:tief?.12:.16+d.o.age*.06;fx.spray(p,add(mul(n,hals||tief?1:.5),[0,hals?.25:-.2,0]),hals?3:1+(d.o.age<2),hals?1.7*(.5+.6*Math.abs(Math.sin(f.time*4.4))):tief?.9:.45,.3,hals?1.1:.9);if(Math.random()<.07)sound.tropf(pan(p));}}
    match.F.forEach((f,i)=>{if(f.pool&&f.falls){f.pool+=dt;const w=figs[i].wounds.filter(o=>o.kind!=='platte');if(!f.pooled&&f.pool>.7&&w.length){f.pooled=true;for(const o of w.slice(-5)){const p=f.fromBind(o.bone,o.pos);fx.splat(p[0],p[2],.2+.15*o.depth+(o.part==='hals'?.15:0),.07);}}}
      atemT[i]-=dt;const e=f.fx;if(atemT[i]<=0&&f.alive){const a=clamp((100-f.stam)/70)+e.lung*1.4+e.weak;atemT[i]=1.15-.45*clamp(a/2);f.ein=!f.ein;if(a>.4)sound.atem(pan(f.p),f.plate,a,f.ein);}
      if(e.throat>.4&&f.alive&&(f.gurT=(f.gurT??1.5)-dt)<0){f.gurT=1.6;sound.gurgel(pan(f.p),f.plate);}
      if(f.klang){f.klang=false;sound.klinge(pan(f.p));}});
    const f=match.F[0];herzT-=dt;if(playing&&f.alive&&f.body.blood<38&&herzT<=0){herzT=.62+.012*f.body.blood;sound.herz(.5+.5*(1-f.body.blood/38));}}
  function view(dt){const [a,b]=match.F,asp=engine.getRenderWidth()/engine.getRenderHeight(),aus=match.winner!==null,wo=f=>aus?[f.pose.torso.mid[0],0,f.pose.torso.mid[2]]:[f.p[0],0,f.p[2]],pa=wo(a),pb=wo(b),l=Math.abs(pb[0]-pa[0]),d=[1,0,0],v=[0,0,-1];
    const back=mix(1.0,.2,clamp((asp-.5)/1.0)),dir=add(mul(v,-Math.cos(back)),mul(d,-Math.sin(back))),ht=Math.tan(camera.fov/2)*asp,rand=asp<.8?.5:aus?1.1:1.25;
    // Abstand so wählen, dass beide samt Rand ins Bild passen
    const t=lerp(pa,pb,.5),re=norm(cross(dir,[0,1,0])),vor=mul(dir,-1),passt=q=>{const o=sub(q,t);return (Math.abs(dot(o,re))+rand)/ht-dot(o,vor);};let dist=Math.max(passt(pa),passt(pb),3.5);punch=mix(punch,0,damp(3.4,dt));dist*=1-.12*punch;
    const low=Math.min(a.pose.torso.mid[1],b.pose.torso.mid[1]),T=[t[0],mix(.95,1.2,clamp(low/1.1))-(asp<.8?.2:0),t[2]],P=add(add(t,mul(dir,dist)),[0,1.02+.4*Math.sin(back),0]);
    camP=camP?lerp(camP,P,damp(5,dt)):P;camT=camT&&camP!==P?lerp(camT,T,damp(6,dt)):T;shake=mix(shake,0,damp(8,dt));const k=shake*.022,r=()=>(Math.random()-.5)*k;camera.position.set(camP[0]+r(),camP[1]+r(),camP[2]+r());camera.minZ=clamp(len(sub(camP,t))-2.6,.1,2.4);camera.setTarget(new B.Vector3(...camT));stage.frame(t[0],t[2],dt);}
  function command(){const s=ctl.read(),f=match.F[0];
    if(s.dash)f.dodge(0,s.dash>0?1:-1);
    if(s.schlag){const [k,ziel]=readMove(s.x,s.y);match.F[1].aimH=.2+Math.random()*.85;if(f.start(k,ziel))ctl.done();else if(f.act?.angriff&&!f.buf){f.queue(s.x||s.y?k:'weiter',ziel);ctl.done();}}
    return {mz:s.y?0:s.x,guard:s.block};}
  const frame=dtR=>{const dt=Math.min(.05,dtR);slowT-=dt;slow=mix(slow,slowT>0?slowZ:1,damp(slowT>0?34:9,dt));const h0=dt*slow;meldT-=dt;$('#meldung').style.opacity=clamp(meldT*3);
    clock.advance(h0,h=>{const F=match.F;events(match.step(h,[playing?command():demo.think(h,F[0],F[1]),ai.think(h,F[1],F[0])]));bluten(h);});
    match.F.forEach((f,i)=>figs[i].sync(f,h0));fx.update(h0);sparks.update(h0);dust.update(h0);view(dt);hud();
    if(playing)sound.trommeln(match.winner!==null?.12:.3+.35*(1-Math.min(match.F[0].body.blood,match.F[1].body.blood)/100));
    if(match.winner!==null&&!ended&&match.t-match.endT>3){ended=true;if(playing){const [a,b]=match.F,n=a.body.wounds.length;sound.ende(match.winner===0);$('#ende').hidden=false;document.body.classList.add('aus');$('#ende h2').textContent=match.winner===0?(b.gaveUp&&!b.body.down?'Er gibt auf':'Sieg'):match.winner===1?(a.gaveUp&&!a.body.down?'Schwert verloren':'Gefallen'):'Beide gefallen';$('#ende p').textContent=match.winner===0?(n?`Du stehst noch, mit ${n} ${n===1?'Wunde':'Wunden'}.`:'Ohne einen Kratzer.'):'Tipp: Block erst kurz vor dem Treffer drücken, dann sofort zurückschlagen.';}else setup();}};
  setup();await scene.whenReadyAsync();view(1);
  let run=true,fT=0,fN=0;engine.runRenderLoop(()=>{const dt=engine.getDeltaTime()/1000;if(run)frame(dt);scene.render();fT+=dt;if(++fN&&fT>2.5){const h=engine.getHardwareScalingLevel();if(fN/fT<44&&h<1.05)engine.setHardwareScalingLevel(h*1.2);fT=fN=0;}});
  addEventListener('resize',()=>engine.resize());document.addEventListener('visibilitychange',()=>{clock.reset();ctl.clear();sound.pause(document.hidden);});
  bar.style.width='100%';$('#laden').hidden=true;$('#menue').hidden=false;
  const begin=()=>{const neu=sound.start();playing=true;document.body.classList.add('spielt');$('#menue').hidden=true;ctl.clear();setup();Promise.resolve(neu).then(()=>sound.los());};
  $('#los').onclick=()=>{who=+$('[name=wer]:checked').value;level=$('[name=stufe]:checked').value;begin();};
  $('#nochmal').onclick=begin;$('#zurueck').onclick=()=>{playing=false;sound.trommeln(0);document.body.classList.remove('spielt');$('#menue').hidden=false;setup();};
  $('#ton').onclick=e=>{const m=e.currentTarget.getAttribute('aria-pressed')!=='true';e.currentTarget.setAttribute('aria-pressed',m);e.currentTarget.textContent=m?'Ton aus':'Ton an';sound.mute(m);};
  globalThis.duell={get match(){return match;},get figs(){return figs;},frame,stage,events,sound,pause(v){run=!v;},begin,set(w){who=w;setup();}};
}
function pool(B,scene,mat,n,mesh){mesh.material=mat;mesh.isPickable=false;mesh.alwaysSelectAsActiveMesh=true;const m=new Float32Array(n*16);mesh.thinInstanceSetBuffer('matrix',m,16,false);return {m,L:[],i:0,n,flush:()=>mesh.thinInstanceBufferUpdated('matrix')};}
function makeSparks(B,scene){const mat=new B.StandardMaterial('funken',scene);mat.emissiveColor=new B.Color3(1,.82,.45);mat.disableLighting=true;const q=pool(B,scene,mat,80,B.MeshBuilder.CreateBox('funke',{size:1},scene));
  const f=(at,n)=>{for(let k=0;k<n;k++)q.L[q.i++%q.n]={p:at.slice(),v:[(Math.random()-.5)*6,Math.random()*3.6,(Math.random()-.5)*6],t:.14+Math.random()*.26};};
  f.update=dt=>{for(let i=0;i<q.n;i++){const s=q.L[i];if(!s||s.t<=0){q.m.fill(0,i*16,i*16+16);continue;}s.t-=dt;s.v[1]-=9*dt;s.p=mad(s.p,s.v,dt);const y=mul(s.v,.014),n=norm(s.v),x=mul(norm(cross(n,[.3,1,.2])),.0036),z=cross(n,x);q.m.set([...x,0,...y,0,...z,0,...s.p,1],i*16);}q.flush();};return f;}
function makeDust(B,scene){const t=new B.DynamicTexture('staub',64,scene,false),g=t.getContext(),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(226,212,190,.5)');r.addColorStop(1,'rgba(226,212,190,0)');g.clearRect(0,0,64,64);g.fillStyle=r;g.fillRect(0,0,64,64);t.update();t.hasAlpha=true;
  const mat=new B.StandardMaterial('staub',scene);mat.diffuseTexture=t;mat.useAlphaFromDiffuseTexture=true;mat.emissiveColor=new B.Color3(.75,.7,.62);mat.disableLighting=true;mat.backFaceCulling=false;mat.alpha=.5;const P=[];
  const f=(at,n)=>{for(let k=0;k<n;k++){let s=P.find(x=>x.t<=0);if(!s){if(P.length>22)return;const m=B.MeshBuilder.CreatePlane('st',{size:1},scene);m.material=mat;m.billboardMode=7;m.isPickable=false;s={m};P.push(s);}const a=Math.random()*6.28;s.p=[at[0]+Math.cos(a)*.08,.05,at[2]+Math.sin(a)*.08];s.v=[Math.cos(a)*(.25+n*.05),.16,Math.sin(a)*(.25+n*.05)];s.t=s.T=.6+Math.random()*.4;s.s=.1+n*.012;s.m.setEnabled(true);}};
  f.update=dt=>{for(const s of P){if(s.t<=0){s.m.setEnabled(false);continue;}s.t-=dt;s.v=mul(s.v,Math.exp(-2*dt));s.p=mad(s.p,s.v,dt);s.m.position.set(...s.p);const u=1-s.t/s.T;s.m.scaling.setAll(s.s*(1+u*3));s.m.visibility=Math.max(0,(1-u)*.8);}};return f;}
boot().catch(e=>{$('#laden').hidden=false;$('#laden').classList.add('fehler');$('#laden span').textContent='Konnte nicht starten: '+e.message;console.error(e);});
