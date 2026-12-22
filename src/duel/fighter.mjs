// Ein Kämpfer: Zustand, Bewegung und Ganzkörper-Animation (berechnet, keine fertigen Clips).
import {add,sub,mul,mad,dot,cross,len,norm,lerp,mix,clamp,smooth,damp,orth,qmul,qinv,qrot,qaxis,qslerp,qframe,qbasis,turn,ik} from './math.mjs';
import {createBody,addStab,tickBody,effects} from '../injuries/stab-wounds.mjs';
import {createRagdoll} from './ragdoll.mjs';
export const BLADE=1.08,UP=[0,1,0];
const T={stich:{w:.32,s:.13,h:.12,r:.48,cost:20},hieb:{w:.36,s:.2,h:.04,r:.42,cost:24}};
const GUARD={hilt:[-.07,1.1,.45],dir:[.06,.3,.95],pitch:.09,twist:-.2,crouch:.07,hips:-.42,head:.02,rate:11};
const spring=()=>({x:[0,0,0],v:[0,0,0]});
const spr=(s,k,c,dt)=>{for(let i=0;i<3;i++){s.v[i]+=(-k*s.x[i]-c*s.v[i])*dt;s.x[i]+=s.v[i]*dt;}};
export function createFighter(rig,{plate=false,p=[0,0],yaw=0,seed=1}={}){
  const B=rig.bones,L=(a,b)=>len(sub(B[a].bindP,B[b].bindP));
  const dim={uaL:L('LeftArm','LeftForeArm'),faL:L('LeftForeArm','LeftHand'),uaR:L('RightArm','RightForeArm'),faR:L('RightForeArm','RightHand'),
    thL:L('LeftUpLeg','LeftLeg'),shL:L('LeftLeg','LeftFoot'),thR:L('RightUpLeg','RightLeg'),shR:L('RightLeg','RightFoot'),ankL:B.LeftFoot.bindP[1],ankR:B.RightFoot.bindP[1]};
  let sd=seed*7919;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  const f={plate,p:[p[0],0,p[1]],yaw,vel:[0,0,0],push:[0,0,0],stam:100,body:createBody(),act:null,guard:false,guardT:0,openT:0,clutch:null,clutchW:0,time:rnd()*9,ev:[],
    hasSword:true,dead:false,rag:null,won:false,pose:null,cur:{hilt:GUARD.hilt.slice(),dir:norm(GUARD.dir),pitch:0,twist:-.3,crouch:.05,hips:-.4,head:0,roll:0},
    sp:{chest:spring(),head:spring(),hips:spring(),armL:spring(),armR:spring(),kneeL:spring(),kneeR:spring()},gait:0,breath:0,legs:{},dim,rig,rnd,
    get fx(){return effects(f.body);},get alive(){return !f.body.down&&!f.dying;},dying:null};
  const fwd=()=>[Math.sin(f.yaw),0,Math.cos(f.yaw)],left=()=>[Math.cos(f.yaw),0,-Math.sin(f.yaw)];
  const toW=(v,o=f.p)=>add(o,add(add(mul(left(),v[0]),[0,v[1],0]),mul(fwd(),v[2])));
  const rotW=v=>add(add(mul(left(),v[0]),[0,v[1],0]),mul(fwd(),v[2]));
  const rotL=v=>[dot(v,left()),v[1],dot(v,fwd())];
  const home=s=>s==='L'?[.13,0,.24]:[-.15,0,-.23];
  for(const s of ['L','R'])f.legs[s]={at:toW(home(s)),from:null,to:null,t:1,dur:.3,lift:0,yaw:f.yaw,pitch:0};
  f.toW=toW;f.fwd=fwd;f.left=left;
  f.busy=()=>!!f.act;
  // ---------- Befehle ----------
  f.start=(kind,aim)=>{const e=f.fx,m=T[kind];if(!f.alive||f.act||!f.hasSword||f.stam<m.cost*.6)return false;
    f.stam=Math.max(0,f.stam-m.cost*(plate?1.1:1));f.act={k:kind,t:0,aim,hit:false,sp:1/(e.handling*(plate?.93:1)),lunge:0,prev:null,sw:false};f.clutch=null;return true;};
  f.dodge=(mx,mz)=>{if(!f.alive||f.act||f.stam<16||f.fx.kneel)return false;f.stam-=16;const l=Math.hypot(mx,mz);const d=l>.2?[mx/l,0,mz/l]:[0,0,-1];f.act={k:'weg',t:0,d:rotW(d)};return true;};
  const interrupt=(k,dur,x={})=>{f.act={k,t:0,dur,...x};f.guard=false;f.guardT=0;};
  f.parried=()=>{interrupt('abgelenkt',.5);f.openT=.65;f.sp.armR.v=add(f.sp.armR.v,mul(left(),2.2*(rnd()<.5?-1:1)));f.sp.chest.v=mad(f.sp.chest.v,fwd(),-.8);};
  f.shove=(dir,power)=>{f.push=mad(f.push,dir,power*1.1);f.sp.chest.v=mad(f.sp.chest.v,dir,power*1.5);f.sp.head.v=mad(f.sp.head.v,dir,power*1.1);};
  f.daze=(dir,power)=>{f.shove(dir,power);f.stam=Math.max(0,f.stam-14);interrupt('benommen',.34+power*.12);f.openT=.6;};
  // ---------- Treffer mit echter Wunde ----------
  f.stab=(zone,depth,point,dir)=>{
    f.body=addStab(f.body,zone,depth);const e=f.fx,s=f.sp,k=.7+depth*.6;
    f.openT=.9;
    const S=zone.endsWith('L')?'L':'R';
    if(zone==='brust'){f.push=mad(f.push,dir,1.5*k);s.chest.v=mad(s.chest.v,dir,3.1*k);s.head.v=add(s.head.v,[dir[0]*-1.4,-.6,dir[2]*-1.4]);s.hips.v=mad(s.hips.v,dir,.9);}
    else if(zone==='bauch'){f.push=mad(f.push,dir,1.1*k);s.hips.v=mad(s.hips.v,dir,2.1*k);s.chest.v=mad(s.chest.v,dir,-2.3*k);s.head.v=mad(s.head.v,dir,-2);}
    else if(zone==='hals'||zone==='kopf'){f.push=mad(f.push,dir,1.2*k);s.head.v=add(s.head.v,add(mul(dir,3.6*k),[0,.6,0]));s.chest.v=mad(s.chest.v,dir,1.5*k);}
    else if(zone.startsWith('arm')){s['arm'+S].v=add(s['arm'+S].v,add(mul(dir,3.8*k),[0,-1,0]));s.chest.v=mad(s.chest.v,dir,.9);f.push=mad(f.push,dir,.5);}
    else {s['knee'+S].v=mad(s['knee'+S].v,dir,3.4*k);s.hips.v=add(s.hips.v,[dir[0]*.5,-2.1*k,dir[2]*.5]);s.chest.v=mad(s.chest.v,dir,-1.1);f.push=mad(f.push,dir,.5);}
    // Hand greift an die Wunde
    if(!zone.startsWith('armL')&&zone!=='kopf')f.clutch={zone,until:f.time+(zone==='hals'?99:zone==='bauch'?5:2.6)};
    interrupt('getroffen',{brust:.75,bauch:.95,hals:1.1,kopf:.2,arm:.5,bein:.62}[zone.replace(/[LR]$/,'')]*(.7+.3*depth)/(.7+.3*e.handling),{zone});
    if(f.body.down)f.collapse(dir,zone);
  };
  f.collapse=(dir,zone)=>{if(f.dying)return;const quick=zone==='kopf';f.dying={t:0,kneel:quick?0:.95,dir:dir??mul(fwd(),rnd()<.6?1:-1),zone};f.act=null;f.guard=false;f.ev.push({type:'sterben',quick});};
  // ---------- Schritt der Simulation ----------
  f.update=(dt,cmd,opp)=>{
    f.time+=dt;f.ev.length=0;const e=f.fx;
    const effort=f.act&&f.act.k!=='getroffen'?1:len(f.vel)>.4?.5:0;
    const before=f.body.down;f.body=tickBody(f.body,dt,effort);if(f.body.down&&!before)f.collapse(null,'blut');
    f.openT=Math.max(0,f.openT-dt);
    if(f.alive)f.stam=Math.min(100,f.stam+dt*(f.guard?6:f.act?2:19)*e.breath);
    if(f.dying)f.dying.t+=dt;
    // Blick zum Gegner
    const to=sub(opp.p,f.p),want=Math.atan2(to[0],to[2]);
    if(f.alive&&opp.alive)f.yaw+=turn(f.yaw,want)*damp(f.act?.k==='stich'||f.act?.k==='hieb'?5:9,dt);
    // Aktionen
    let v=[0,0,0];const a=f.act;
    f.guard=!!cmd.guard&&f.alive&&!a&&f.hasSword&&f.stam>4;f.guardT=f.guard?f.guardT+dt:0;
    if(a){a.t+=dt;
      if(a.k==='stich'||a.k==='hieb'){const m=T[a.k],w=m.w*a.sp,sEnd=w+m.s;
        const st=w-.1;if(a.t>st&&a.t<sEnd&&!a.stop){const d=len([to[0],0,to[2]]);const need=clamp(d-(a.k==='stich'?1.5:1.32),0,.85*e.speed+.1);if(a.lunge===0)a.lunge=need;v=mul(fwd(),a.lunge/(m.s+.1));}
        a.phase=a.t<w?'aus':a.t<sEnd?'stoss':a.t<sEnd+m.h?'halt':'zurueck';
        if(a.phase==='stoss'&&!a.sw){a.sw=true;f.ev.push({type:'schwung'});}
        if(a.phase==='zurueck'){f.openT=Math.max(f.openT,.05);if(a.pull&&!a.pulled){a.pulled=true;f.ev.push({type:'gezogen',hit:a.pull});}}
        if(a.t>sEnd+m.h+m.r*a.sp)f.act=null;
      }else if(a.k==='weg'){v=mul(a.d,3.6*e.speed*Math.sin(clamp(a.t/.32)*Math.PI));if(a.t>.38)f.act=null;}
      else if(a.t>a.dur)f.act=null;
    }else if(f.alive&&!f.won){let mx=cmd.mx||0,mz=cmd.mz||0;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}
      const sp=(plate?1.45:1.65)*e.speed*(f.guard?.55:1)*(e.kneel?.35:1);v=rotW([mx*sp*.85,0,mz*sp*(mz<0?.8:1)]);}
    const r=a&&(a.k==='stich'||a.k==='hieb'||a.k==='weg')?26:7;
    f.vel=lerp(f.vel,v,damp(r,dt));f.push=mul(f.push,Math.exp(-4.2*dt));
    if(!f.rag)f.p=mad(mad(f.p,f.vel,dt),f.push,dt);
    const rad=Math.hypot(f.p[0],f.p[2]);if(rad>7.5)f.p=mul(f.p,7.5/rad);
    f.animate(dt,cmd,opp);
  };
  // ---------- Animation ----------
  f.animate=(dt,cmd,opp)=>{
    const e=f.fx,c=f.cur,a=f.act,t=f.time;let g={...GUARD};
    const weak=e.weak,hurt=Math.min(1,f.body.shock);
    g.hilt=[g.hilt[0],g.hilt[1]-.12*weak-.05*e.lung,g.hilt[2]-.03*weak];g.dir=[.06,.3-.5*weak-.2*e.armR,.95];
    g.pitch+=.12*e.lung+.24*e.gut+.14*weak;g.head+=.12*e.lung+.2*e.gut+.35*weak;g.crouch+=.05*weak+.06*e.gut+.05*Math.max(e.legL,e.legR);
    if(e.oneHanded){g.hilt=[-.22,1.03-.1*weak,.36];g.twist=-.12;}
    if(f.guard){Object.assign(g,{hilt:[-.02,1.16,.36],dir:[.42,.86,.3],twist:-.12,rate:20,pitch:g.pitch+.03});}
    if(a?.k==='stich'){const m=T.stich,sh=toW([-.16,1.36,.12]);const aim=a.aimW??opp.aimPoint(a.aim);
      if(a.phase!=='zurueck'&&!a.stop){if(a.phase==='aus')a.aimW=null;else a.aimW??=aim;}
      const d=norm(sub(aim,sh)),low=a.aim==='bein';
      if(a.phase==='aus')Object.assign(g,{hilt:[-.27,low?1.12:1.18,.06],dir:rotL(norm(sub(aim,toW([-.27,1.18,.06])))),twist:-.72,hips:-.55,pitch:.06+g.pitch*.4,crouch:.13,rate:13});
      else if(a.phase==='stoss'||a.phase==='halt'){const h=rotL(sub(mad(sh,d,.56),f.p));Object.assign(g,{hilt:h,dir:rotL(norm(sub(aim,mad(sh,d,.56)))),twist:.22,hips:-.12,pitch:low?.48:.3,crouch:low?.22:.15,rate:34});}
      else Object.assign(g,{rate:7,crouch:.1});
    }else if(a?.k==='hieb'){const m=T.hieb,w=m.w*a.sp;
      if(a.phase==='aus')Object.assign(g,{hilt:[-.2,1.6,.05],dir:[-.25,.72,-.64],twist:-.62,hips:-.5,pitch:-.05,rate:12});
      else if(a.phase==='stoss'){const u=clamp((a.t-w)/m.s),q=smooth(u);a.arc=true;
        g.hilt=lerp(lerp([-.2,1.6,.05],[0,1.42,.5],Math.min(1,q*2)),[.16,.98,.42],Math.max(0,q*2-1));
        const ang=mix(2.35,-.38,q);g.dir=norm([mix(-.3,.4,q),Math.sin(ang),Math.cos(ang)]);Object.assign(g,{twist:mix(-.6,.5,q),hips:mix(-.5,-.05,q),pitch:mix(0,.36,q),rate:60});}
      else if(a.phase==='halt')Object.assign(g,{hilt:[.16,.98,.42],dir:norm([.4,-.37,.9]),twist:.5,hips:-.05,pitch:.36,rate:30});
      else g.rate=7;
    }else if(a?.k==='getroffen'){const z=a.zone,q=1-a.t/a.dur;g.rate=9;g.hilt=[-.22,.98,.26];g.dir=[.15,.05,.95];
      if(z==='bauch'){g.pitch+=.62*q;g.head+=.35*q;g.crouch+=.14*q;}else if(z==='brust'){g.pitch+=.2*Math.sin(Math.PI*(1-q));g.head+=.3;g.crouch+=.05;}
      else if(z==='hals'){g.pitch-=.1*q;g.head-=.2*q;}else if(z.startsWith('bein')){g.crouch+=.2*q;g.pitch+=.25*q;g.head+=.15;}else {g.pitch+=.14;g.twist+=z==='armL'?-.35*q:.35*q;}
    }else if(a?.k==='abgelenkt'){g.rate=10;g.hilt=[-.3,1.2,.2];g.dir=[-.5,.6,.6];g.pitch-=.06;}
    else if(a?.k==='benommen'){g.rate=8;g.pitch+=.1;g.head+=.25;g.hilt=[-.2,.95,.25];g.dir=[.2,.1,.95];}
    else if(a?.k==='weg'){g.crouch+=.1;g.pitch-=.02;}
    if(f.won){g.hilt=[-.3,.86,.2];g.dir=[-.1,-.72,.6];g.pitch=.03+g.pitch*.6;g.twist=-.1;g.hips=-.1;g.rate=2.5;g.crouch=.02+.4*g.crouch;}
    if(f.dying){const q=smooth(f.dying.t/.55);g.hilt=[-.3,.8-.25*q,.22];g.dir=[-.1,-.35,.9];g.pitch=.25+.3*q;g.head=.5*q+.2;g.crouch=.1+.36*q;g.twist=-.05;g.hips=-.05;g.rate=8;}
    if(e.kneel&&!f.dying){g.crouch=.4;g.pitch+=.08;}
    const k=damp(g.rate,dt);
    c.hilt=lerp(c.hilt,g.hilt,k);c.dir=norm(lerp(c.dir,norm(g.dir),k));for(const n of ['pitch','twist','crouch','hips','head'])c[n]=mix(c[n],g[n],k);
    // Atmung, Zittern, Schwanken
    const br=1.5+2.2*(1-f.stam/100)+2.4*e.lung+1.2*weak;f.breath+=dt*br*1.35;const bA=.012+.018*(1-f.stam/100)+.03*e.lung,breathe=Math.sin(f.breath);
    const sway=.012+.1*weak,shake=.004+.02*(weak+hurt*.7);
    const s=f.sp;spr(s.chest,75,11,dt);spr(s.head,95,11,dt);spr(s.hips,62,10,dt);spr(s.armL,48,8,dt);spr(s.armR,60,9,dt);spr(s.kneeL,70,9,dt);spr(s.kneeR,70,9,dt);
    if(f.rag){f.fall(dt);return;}
    // --- Füße ---
    const speed=len([f.vel[0]+f.push[0],0,f.vel[2]+f.push[2]]),mv=add(f.vel,f.push),kn=e.kneel||f.dying;f.kneelW=mix(f.kneelW??0,kn?1:0,damp(6,dt));
    const lunge=a&&(a.k==='stich'||a.k==='hieb')&&(a.phase==='stoss'||a.phase==='halt');
    for(const S of ['L','R']){const l=f.legs[S],O=f.legs[S==='L'?'R':'L'],inj=S==='L'?e.legL:e.legR;let h=home(S);
      if(lunge)h=S==='L'?[.13,0,.5]:[-.15,0,-.36];
      if(kn)h=S==='L'?[.14,0,e.legL>.4||f.dying?-.36:.2]:[-.14,0,-.4];
      if(f.won)h=[h[0]*.9,0,h[2]*.35];
      const target=toW(h,mad(f.p,mv,.16)),drift=len(sub([target[0],0,target[2]],[l.at[0],0,l.at[2]]));
      if(l.t>=1&&O.t>=(speed>1.7?.6:.98)&&drift>(speed>.25||lunge?.13:.2)*(S==='R'&&f.legs.L.t>=1&&drift<.16?1.2:1)){
        l.from=l.at.slice();l.t=0;l.dur=clamp(.34-.07*speed,.17,.32)*(1+.35*inj)*(1+.3*weak);l.h=(.06+.03*speed)*(1-.75*inj);}
      if(l.t<1){l.t=Math.min(1,l.t+dt/l.dur);const q=smooth(l.t),to=mad(target,mv,l.dur*(1-l.t)*.5);l.at=lerp(l.from,to,q);l.at[1]=Math.sin(Math.PI*l.t)*l.h;l.pitch=Math.sin(Math.PI*l.t)*.35*(l.t<.5?1:-.6);if(l.t>=1){l.at[1]=0;l.pitch=0;f.ev.push({type:'schritt',at:l.at,v:speed,drag:inj});}}
      l.yaw+=turn(l.yaw,f.yaw+(S==='L'?.06:-.62)*(f.won?.4:1))*damp(l.t<1?16:2,dt);}
    // --- Becken: Gewicht, Hinken ---
    const FL=f.legs.L,FR=f.legs.R,wl=.5+(FL.t<1?-.18:0)+(FR.t<1?.18:0)-.22*e.legL+.22*e.legR;
    let mid=lerp(FR.at,FL.at,wl);const limp=(FR.t<1?e.legL:0)+(FL.t<1?e.legR:0);
    let hp=lerp([f.p[0],0,f.p[2]],mid,.42);hp=add(hp,[s.hips.x[0],0,s.hips.x[2]]);
    hp=add(hp,[Math.sin(t*1.3)*sway*.6,0,Math.cos(t*1.07)*sway*.6]);
    let hy=B.Hips.bindP[1]-.045-c.crouch*(kn?1.28:1)-limp*.085-.012*Math.abs(Math.sin(f.gait))+Math.min(.02,s.hips.x[1])+breathe*bA*.15;
    if(lunge)hy-=.05;f.gait+=speed*dt*4;
    for(const l of [FL,FR]){const dx=Math.hypot(l.at[0]-hp[0],l.at[2]-hp[2])-.09;const m=Math.sqrt(Math.max(.05,.805*.805-dx*dx))+.1+dim.ankL+l.at[1]*.5;if(hy>m)hy=m;}
    hp[1]=hy;
    const roll=limp*.16*(FR.t<1?1:-1)+(e.legL-e.legR)*.05+Math.sin(t*1.7)*sway*.4;
    const yq=qaxis(UP,f.yaw),X=[1,0,0],Z=[0,0,1];
    const hipsD=qmul(qmul(yq,qaxis(UP,c.hips+Math.sin(t*.9)*.01)),qmul(qaxis(X,c.pitch*.28),qaxis(Z,-roll)));
    // Brust: Neigung + federnder Stoß
    const cx=s.chest.x,axis=cross(UP,cx),lean=clamp(len(cx)/.42,0,.9);
    let chestD=qmul(yq,qmul(qaxis(UP,c.twist),qmul(qaxis(X,c.pitch+breathe*bA*.8+Math.sin(t*7.3)*shake*.4),qaxis(Z,roll*.5+Math.sin(t*1.1)*sway*.5))));
    if(len(axis)>1e-5)chestD=qmul(qaxis(norm(axis),lean),chestD);
    const hx=s.head.x,ha=cross(UP,hx);let headD=qmul(yq,qmul(qaxis(UP,c.twist*.12),qmul(qaxis(X,c.head+c.pitch*.35),qaxis(Z,roll*.6+weak*.12*Math.sin(t*.8)))));
    if(len(ha)>1e-5)headD=qmul(qaxis(norm(ha),clamp(len(hx)/.2,0,.85)),headD);
    const P={hp,hipsD,chestD,headD};
    const torso=f.torso(P);
    // --- Schwert und Hände ---
    let hilt=add(add(toW(c.hilt),mul(cx,.75)),add(s.armR.x,[0,(hy-(B.Hips.bindP[1]-.1))*.75+breathe*bA*.5,0]));hilt[0]+=Math.sin(t*9.1)*shake;hilt[1]+=Math.sin(t*11.3)*shake;
    let dir=norm(add(rotW(c.dir),mul(s.armR.x,.9)));
    const cxv=norm(cross(dir,mad(left(),fwd(),0))); // Parierstange steht senkrecht
    const reach=dim.uaR+dim.faR-.03;
    let fd=norm(orth(sub(hilt,torso.shR),dir)),fr=norm(add(fd,mul(norm(orth([0,-1,0],dir)),.55)));
    const grip=.05,wristOf=(h,fdv,al)=>{const F=add(mul(fdv,Math.cos(al)),mul(dir,Math.sin(al)));return {w:mad(h,F,-.085),F,T:sub(mul(dir,Math.cos(al)),mul(fdv,Math.sin(al)))};};
    let hr=wristOf(mad(hilt,dir,-grip),fr,.45);const over=sub(hr.w,torso.shR),ol=len(over);
    if(ol>reach){const m=mul(norm(over),reach-ol);hilt=add(hilt,m);hr=wristOf(mad(hilt,dir,-grip),fr,.45);}
    const armR=ik(torso.shR,hr.w,dim.uaR,dim.faR,rotW([-.55,-1,-.35]));
    // linke Hand: am Griff, an der Wunde, schlaff oder frei
    let clW=0,clP=null;if(f.clutch){const act=a&&(a.k==='stich'||a.k==='hieb')||f.guard;clW=act||f.time>f.clutch.until?0:1;const w=f.clutchAt?.();clP=w??null;if(f.time>f.clutch.until&&f.clutchW<.02)f.clutch=null;if(e.armL>=.5)clW=0;}
    f.clutchW=mix(f.clutchW,clP?clW:0,damp(7,dt));
    const lfd=norm(add(norm(orth(sub(hilt,torso.shL),dir)),mul(norm(orth([0,-1,0],dir)),.3)));
    let hl=wristOf(mad(hilt,dir,-.215),lfd,.3),lw=hl.w,lF=hl.F,lT=hl.T;
    const free=e.oneHanded||f.won||f.dying&&f.clutchW<.1;f.freeW=mix(f.freeW??0,free?1:0,damp(6,dt));
    if(f.freeW>.01){const hang=add(torso.shL,rotW(e.armL>=.5?[.03,-.5,.1]:[.14,-.47,.12]));lw=lerp(lw,hang,f.freeW);lF=lerp(lF,norm(rotW([.0,-1,.15])),f.freeW);lT=lerp(lT,fwd(),f.freeW);}
    if(f.clutchW>.01&&clP){const n=norm(sub(clP,lerp(torso.shL,torso.mid,.6))),o=f.clutchN?.()??n;const F=norm(orth(rotW([-1,-.25,.1]),o)),wp=add(mad(clP,F,-.09),mul(o,.045));lw=mad(lerp(lw,wp,f.clutchW),fwd(),.55*f.clutchW*(1-f.clutchW));lF=lerp(lF,F,f.clutchW);lT=lerp(lT,norm(cross(mul(o,-1),F)),f.clutchW);}
    lw=add(lw,s.armL.x);const armL=ik(torso.shL,lw,dim.uaL,dim.faL,rotW([1,-.75,-.1]));
    P.armR={...armR,F:hr.F,T:hr.T};P.armL={...armL,F:norm(lF),T:norm(lT)};
    // --- Beine ---
    for(const S of ['L','R']){const l=f.legs[S],hip=S==='L'?torso.hipL:torso.hipR,k=S==='R'||e.legL>.4||f.dying?f.kneelW:0;
      const heel=Math.max(0,l.pitch)+(S==='R'?.18*clamp(len(sub([hip[0],0,hip[2]],[l.at[0],0,l.at[2]]))/.4):0)+k*1.05;
      const ank=add(l.at,[0,dim['ank'+S]+Math.max(0,Math.sin(heel))*.13,0]);const pole=[Math.sin(l.yaw),.12,Math.cos(l.yaw)];
      const i=ik(hip,ank,dim['th'+S],dim['sh'+S],add(pole,mul(s['knee'+S].x,-1.5)));
      P['leg'+S]={...i,Q:qmul(qaxis(UP,l.yaw),qaxis(X,heel+Math.min(0,l.pitch)))};}
    P.torso=torso;f.sword={p:hilt,dir,x:cxv};f.finish(P);
    if(!f.hasSword)f.sword=null;
    if(f.dying){if(f.dying.t>.25&&f.hasSword){f.hasSword=false;f.drop={p:hilt,dir,x:cxv,v:add(f.vel,mul(fwd(),.5)),w:(rnd()-.5)*2};f.ev.push({type:'verliert'});}
      if(f.dying.t>=f.dying.kneel)f.startFall();}
  };
  // Vorwärtskette vom Becken zu Schultern und Hüftgelenken
  const T2=n=>B[n].t;
  f.torso=P=>{const W={};const set=(n,D)=>{W[n]=qmul(D,B[n].bindQ);};
    set('Hips',P.hipsD);set('Spine02',qslerp(P.hipsD,P.chestD,.35));set('Spine01',qslerp(P.hipsD,P.chestD,.7));set('Spine',P.chestD);
    set('neck',qslerp(P.chestD,P.headD,.5));set('Head',P.headD);set('LeftShoulder',P.chestD);set('RightShoulder',P.chestD);
    const pos={Hips:P.hp},go=n=>{const b=B[n];pos[n]=add(pos[b.parent],qrot(W[b.parent],b.t));};
    for(const n of ['Spine02','Spine01','Spine','neck','Head','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftUpLeg','RightUpLeg'])go(n);
    P.W=W;P.pos=pos;return {shL:pos.LeftArm,shR:pos.RightArm,hipL:pos.LeftUpLeg,hipR:pos.RightUpLeg,mid:pos.Spine01,neck:pos.neck,head:pos.Head};};
  // Knochen-Drehungen für Arme und Beine; Gelenkliste
  const bd=(a,b)=>sub(B[b].bindP,B[a].bindP),FQ={};
  const Fz=[0,0,1];
  for(const [n,a,b,z] of [['LeftArm','LeftArm','LeftForeArm',1],['LeftForeArm','LeftForeArm','LeftHand',1],['RightArm','RightArm','RightForeArm',1],['RightForeArm','RightForeArm','RightHand',1],['LeftUpLeg','LeftUpLeg','LeftLeg',-1],['LeftLeg','LeftLeg','LeftFoot',-1],['RightUpLeg','RightUpLeg','RightLeg',-1],['RightLeg','RightLeg','RightFoot',-1]])FQ[n]=qmul(qinv(qframe(bd(a,b),mul(Fz,z))),B[n].bindQ);
  for(const S of ['Left','Right']){const d=norm(bd(S+'ForeArm',S+'Hand'));FQ[S+'Hand']=qmul(qinv(qframe(d,Fz)),B[S+'Hand'].bindQ);}
  f.finish=P=>{const {W,pos,torso}=P;
    for(const [S,N] of [['L','Left'],['R','Right']]){const a=P['arm'+S],sh=torso['sh'+S],l=P['leg'+S],hip=torso['hip'+S];
      const ua=sub(a.mid,sh),fa=sub(a.end,a.mid);W[N+'Arm']=qmul(qframe(ua,a.bend),FQ[N+'Arm']);
      W[N+'ForeArm']=qmul(qframe(fa,norm(add(norm(orth(a.bend,norm(fa))),mul(norm(orth(a.T,norm(fa))),1.1)))),FQ[N+'ForeArm']);W[N+'Hand']=qmul(qframe(a.F,a.T),FQ[N+'Hand']);
      pos[N+'Arm']=sh;pos[N+'ForeArm']=a.mid;pos[N+'Hand']=a.end;
      W[N+'UpLeg']=qmul(qframe(sub(l.mid,hip),l.bend),FQ[N+'UpLeg']);W[N+'Leg']=qmul(qframe(sub(l.end,l.mid),l.bend),FQ[N+'Leg']);W[N+'Foot']=qmul(l.Q,B[N+'Foot'].bindQ);
      pos[N+'UpLeg']=hip;pos[N+'Leg']=l.mid;pos[N+'Foot']=l.end;}
    const top=add(pos.Head,qrot(qmul(W.Head,qinv(B.Head.bindQ)),[0,.13,.01]));
    P.top=top;f.prevJ=f.j;f.j={hL:torso.hipL,hR:torso.hipR,sL:torso.shL,sR:torso.shR,head:top,eL:P.armL.mid,wL:P.armL.end,eR:P.armR.mid,wR:P.armR.end,kL:P.legL.mid,aL:P.legL.end,kR:P.legR.mid,aR:P.legR.end};f.pose=P;};
  // ---------- Fallen ----------
  f.startFall=()=>{if(f.hasSword&&f.sword){f.hasSword=false;f.drop={p:f.sword.p,dir:f.sword.dir,x:f.sword.x,v:mul(f.dying.dir,.3),w:(rnd()-.5)*2};f.ev.push({type:'verliert'});}const v={},d=f.dying.dir;if(f.prevJ)for(const k in f.j){const u=mul(sub(f.j[k],f.prevJ[k]),60),l=len(u);v[k]=l>1.6?mul(u,1.6/l):u;}
    const q=f.dying.zone==='kopf',s=q?.75:1.0,side=mul(left(),(rnd()-.5)*1.1),dd=q?d:add(mul(d,.4),mul(fwd(),.75));
    f.rag=createRagdoll(f.j,v,{head:add(mul(dd,s),side),sL:add(mul(dd,s*.8),side),sR:add(mul(dd,s*.8),side)});f.falls=0;};
  f.fall=dt=>{const r=f.rag;const m=Math.max(0,.05*(1-r.t/.7));r.step(m>0?f.j0??(f.j0={...f.j}):null,m*.25);const p=r.p,x=r.axes();
    if(!f.falls&&Math.min(p.sL[1],p.sR[1])<.24){f.falls=1;f.ev.push({type:'aufschlag',at:x.s});}
    if(f.falls&&!f.dead&&(r.speed()<.12||r.t>4))f.dead=true;
    const hl=norm(orth(sub(p.hL,p.hR),x.up)),cl=norm(orth(sub(p.sL,p.sR),x.up));
    const hipsD=qbasis(hl,x.up,cross(hl,x.up)),chestD=qbasis(cl,x.up,cross(cl,x.up));
    const hu=norm(sub(p.head,x.s)),hf=norm(orth(cross(cl,x.up),hu)),headD=qbasis(cross(hu,hf),hu,hf);
    const hipMid=mul(add(B.LeftUpLeg.bindP,B.RightUpLeg.bindP),.5),hp=add(x.h,qrot(hipsD,sub(B.Hips.bindP,hipMid)));
    const P={hp,hipsD,chestD,headD},t=f.torso(P),F=x.fwd;
    // Gliedmaßen an die Punkte anlegen (Knochenlängen bleiben fest)
    const limb=(a,b,c,l1,l2,front)=>ik(a,c,l1,l2,add(sub(b,mul(add(a,c),.5)),mul(F,front*.04)));
    for(const S of ['L','R']){const A=limb(t['sh'+S],p['e'+S],p['w'+S],dim['ua'+S],dim['fa'+S],-1),fd=norm(sub(A.end,A.mid));P['arm'+S]={...A,F:norm(add(fd,[0,-.25,0])),T:norm(orth(add(F,[0,.2,0]),fd))};
      const G=limb(t['hip'+S],p['k'+S],p['a'+S],dim['th'+S],dim['sh'+S],1),sh=norm(sub(G.mid,G.end));let toe=norm(orth(add(mul(G.bend,-1),[0,-.5,0]),sh));toe=norm(mad(toe,sh,-.75));if(G.end[1]<.16&&toe[1]<0)toe=norm([toe[0],0,toe[2]]);const u=norm(orth(sh,toe));P['leg'+S]={...G,Q:qbasis(cross(u,toe),u,toe)};}
    P.torso=t;const keep=f.j;f.finish(P);f.j=keep;f.p=[x.h[0],0,x.h[2]];f.sword=null;};
  // ---------- Treffpunkte ----------
  f.aimPoint=z=>{const q=f.pose.pos;if(z==='hals')return lerp(q.neck,q.Head,.45);if(z==='bein')return lerp(f.j.hL,f.j.kL,.62);const m=lerp(q.Spine02,q.Spine,f.aimH??.6);return m;};
  f.capsules=()=>{const q=f.pose.pos,j=f.j,h=norm(sub(j.sL,j.sR));return [
    ['kopf','Head',mad(q.Head,sub(f.pose.top,q.Head),.45),f.pose.top,.115],['hals','neck',q.neck,mad(q.Head,sub(f.pose.top,q.Head),.1),.075],
    ['brust','Spine',mad(q.Spine,h,.08),mad(q.Spine,h,-.08),.145],['brust','Spine01',mad(lerp(q.Spine01,q.Spine,.4),h,.06),mad(lerp(q.Spine01,q.Spine,.4),h,-.06),.145],
    ['bauch','Spine02',mad(q.Spine02,h,.06),mad(q.Spine02,h,-.06),.14],['bauch','Hips',mad(q.Hips,h,.07),mad(q.Hips,h,-.07),.145],
    ['armL','LeftArm',j.sL,j.eL,.055],['armL','LeftForeArm',j.eL,j.wL,.045],['armR','RightArm',j.sR,j.eR,.055],['armR','RightForeArm',j.eR,j.wR,.045],
    ['beinL','LeftUpLeg',j.hL,j.kL,.082],['beinL','LeftLeg',j.kL,j.aL,.058],['beinR','RightUpLeg',j.hR,j.kR,.082],['beinR','RightLeg',j.kR,j.aR,.058]];};
  // Weltpunkt <-> Ruhehaltung eines Knochens (damit Wunden am Körper haften)
  f.toBind=(n,w)=>{const D=qmul(f.pose.W[n],qinv(B[n].bindQ));return add(qrot(qinv(D),sub(w,f.pose.pos[n])),B[n].bindP);};
  f.fromBind=(n,b)=>{const D=qmul(f.pose.W[n],qinv(B[n].bindQ));return add(qrot(D,sub(b,B[n].bindP)),f.pose.pos[n]);};
  f.dirToBind=(n,d)=>qrot(qinv(qmul(f.pose.W[n],qinv(B[n].bindQ))),d);f.dirFromBind=(n,d)=>qrot(qmul(f.pose.W[n],qinv(B[n].bindQ)),d);
  f.animate(1/60,{},{aimPoint:()=>[0,1,0],p:mad(f.p,fwd(),2)});
  return f;
}
