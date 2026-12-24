// Ein Kämpfer: Zustand, Bewegung und Ganzkörper-Animation.
// Angriffe und Deckung stammen aus aufgenommenen Bewegungen (clips.mjs), alles andere wird berechnet und darübergelegt.
import {add,sub,mul,mad,dot,cross,len,norm,lerp,mix,clamp,smooth,damp,orth,qmul,qinv,qrot,qaxis,qslerp,qframe,qbasis,turn,ik} from './math.mjs';
import {createBody,addWound,tickBody,effects,side,part} from '../injuries/wounds.mjs';
import {createRagdoll} from './ragdoll.mjs';
import CLIPS from './clips.mjs';
export const BLADE=.92,UP=[0,1,0];
// clip = Bewegung, rec = Rückkehr in die Grundhaltung, hit = Zeitfenster des Treffers, h0 = Klingenhöhe vorn,
// weg = Schrittlänge bis zum Treffer, ket = ab wann der nächste Schlag folgen darf
export const MOVES={
  schlag1:{clip:'A',rec:'AR',hit:[.19,.31],h0:1.12,weg:.72,cost:10,depth:.55,next:'schlag2',ket:.34},
  schlag2:{clip:'B',rec:'BR',hit:[.2,.31],h0:1.02,weg:.02,cost:11,depth:.62,next:'schlag3',ket:.36},
  schlag3:{clip:'C',hit:[.6,.72],h0:null,weg:1.5,cost:18,depth:.9,heavy:true,skip:.1},
  sturm:{clip:'D',rec:'BR',hit:[.2,.31],h0:1.0,weg:2.6,cost:20,depth:.75,heavy:true,end:.5},
  stich:{cost:16,depth:.8,next:'schlag2'},
  tritt:{clip:'T',hit:[.24,.40],h0:null,weg:.02,cost:12,depth:0,tritt:true,skip:.04,end:.78}};
// Verschiedene Bewegungen für denselben Befehl. Nie zweimal hintereinander dieselbe.
// Abwandlungen erben vom Grundschlag, was hier nicht steht.
export const ARTEN={
  schlag1:[{},{clip:'K',rec:null,nah:.42,hit:[.20,.29],h0:1.15,weg:.02,ket:.33,end:.50},{clip:'H1',rec:null,nah:.1,hit:[.28,.40],h0:.93,weg:.35,cost:12,depth:.62,ket:.44,skip:.05}],
  'schlag1:bein':[{},{clip:'H3',rec:null,nah:.1,hit:[.21,.29],h0:.95,weg:.3,cost:13,depth:.64,ket:.34}],
  schlag2:[{},{clip:'H2',rec:null,nah:.25,hit:[.27,.35],h0:1.25,weg:.3,cost:12,ket:.38},{clip:'K',rec:null,nah:.42,hit:[.20,.29],h0:1.15,weg:.02,ket:.33,end:.50}],
  'schlag2:hals':[{clip:'S',rec:null,hit:[.19,.27],h0:.95,weg:.5,cost:13,depth:.7,ket:.36,end:.58},{h0:.8},{clip:'H2',rec:null,nah:.25,hit:[.27,.35],h0:.95,weg:.3,cost:12,ket:.38}],
  schlag3:[{},{clip:'H4',hit:[.28,.38],h0:null,weg:.6,cost:19,depth:.95,skip:0,end:.74},{clip:'W',nah:.5,hit:[.44,.60],h0:1.1,weg:.02,cost:18,depth:.8,skip:.03,rund:true}],
  sturm:[{},{clip:'H1',rec:null,nah:.1,hit:[.28,.40],h0:.93,weg:.35,cost:17,depth:.78,end:null}]};
for(const k in ARTEN)ARTEN[k]=ARTEN[k].map((v,i)=>({...MOVES[k.split(':')[0]],...v,art:k+i}));
const ST={w:.27,s:.12,h:.11,r:.4};
const CH=[['rz',1],['hp',3],['hq',4],['cq',4],['nq',4],['hilt',3],['dir',3],['hl',3],['fl',3],['fr',3],['sl',1],['sr',1],['bl',4],['br',4]];
export function clipAt(k,t){const c=CLIPS[k],x=clamp(t*c.fps,0,c.n-1),i=Math.min(c.n-2,x|0),u=x-i,a=c.f[i],b=c.f[i+1],o={};let j=0;
  for(const [n,l] of CH){o[n]=l===1?mix(a[j],b[j],u):l===4?qslerp(a.slice(j,j+4),b.slice(j,j+4),u):lerp(a.slice(j,j+3),b.slice(j,j+3),u);j+=l;}
  o.dir=norm(o.dir);return o;}
export const clipLen=k=>(CLIPS[k].n-1)/CLIPS[k].fps;
const GUARD={hilt:[-.23,1.04,.34],dir:[.04,.42,.9],pitch:.1,twist:-.16,crouch:.085,hips:-.34,head:.02,rate:11};
const X=[1,0,0],Z=[0,0,1];
const spring=()=>({x:[0,0,0],v:[0,0,0]});
const spr=(s,k,c,dt)=>{for(let i=0;i<3;i++){s.v[i]+=(-k*s.x[i]-c*s.v[i])*dt;s.x[i]+=s.v[i]*dt;}};
export function createFighter(rig,{plate=false,p=[0,0],yaw=0,seed=1,hart=1,grenze=5.4}={}){
  const B=rig.bones,L=(a,b)=>len(sub(B[a].bindP,B[b].bindP));
  const dim={uaL:L('LeftArm','LeftForeArm'),faL:L('LeftForeArm','LeftHand'),uaR:L('RightArm','RightForeArm'),faR:L('RightForeArm','RightHand'),
    thL:L('LeftUpLeg','LeftLeg'),shL:L('LeftLeg','LeftFoot'),thR:L('RightUpLeg','RightLeg'),shR:L('RightLeg','RightFoot'),ankL:B.LeftFoot.bindP[1],ankR:B.RightFoot.bindP[1]};
  let sd=seed*7919;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647;};
  const f={plate,rig,dim,rnd,hart,grenze,lane:0,trennbar:false,ab:{},kriecht:false,p:[p[0],0,p[1]],yaw,vel:[0,0,0],push:[0,0,0],stam:100,body:createBody(),act:null,buf:null,guard:false,guardT:0,openT:0,stopT:0,
    dizzy:0,knieT:0,knieS:null,twistX:0,twistV:0,clutch:null,clutchW:0,freeW:0,kneelW:0,cw:0,bw:0,gT:0,time:rnd()*9,ev:[],hasSword:true,dead:false,rag:null,won:false,gaveUp:false,dying:null,pose:null,
    cur:{hilt:GUARD.hilt.slice(),dir:norm(GUARD.dir),pitch:.1,twist:-.16,crouch:.08,hips:-.34,head:0},
    sp:{chest:spring(),head:spring(),hips:spring(),armL:spring(),armR:spring(),kneeL:spring(),kneeR:spring()},gait:0,breath:0,legs:{},
    get fx(){return effects(f.body);},get alive(){return !f.body.down&&!f.dying;}};
  const fwd=()=>[Math.sin(f.yaw),0,Math.cos(f.yaw)],left=()=>[Math.cos(f.yaw),0,-Math.sin(f.yaw)];
  const rotW=v=>add(add(mul(left(),v[0]),[0,v[1],0]),mul(fwd(),v[2])),toW=(v,o=f.p)=>add(o,rotW(v)),rotL=v=>[dot(v,left()),v[1],dot(v,fwd())];
  const home=s=>s==='L'?[.17,0,.22]:[-.17,0,-.24];
  for(const s of ['L','R'])f.legs[s]={at:toW(home(s)),from:null,t:1,dur:.3,yaw:f.yaw,pitch:0};
  Object.assign(f,{toW,fwd,left});
  // ---------- Befehle ----------
  f.start=(kind,aim='rumpf',chain=false)=>{const e=f.fx;let m=MOVES[kind];if(!m)return false;{const P=ARTEN[kind+':'+aim]??ARTEN[kind];if(P){const Z=P.filter(v=>v.clip!==f.letzt&&(kind!=='sturm'||v.clip==='D'||(f.dz??9)<2.3));m=Z[Math.min(Z.length-1,rnd()*Z.length|0)]??P[0];}}
    if(!m||!f.alive||f.act&&!chain||!f.hasSword||e.kneel&&kind!=='stich'||f.knieT>.1||f.stam<m.cost*.5)return false;
    f.stam=Math.max(0,f.stam-m.cost*(plate?1.08:1));
    f.act={k:kind,m,angriff:true,clip:!!m.clip,t:0,u:m.skip&&!chain?m.skip:0,aim,hit:false,frisch:.62+.38*clamp(f.stam/45),sp:1/(e.handling*(plate?.94:1)*(.62+.38*clamp(f.stam/45))),lunge:0,phase:'aus',ry:rnd()};f.clutch=null;f.buf=null;f.letzt=m.clip;return true;};
  f.queue=(kind,aim)=>{if(f.act?.angriff)f.buf={kind,aim,t:.55};};
  f.dodge=(mx,mz)=>{const a=f.act;
    // Am Kartenrand eingekesselt: nach vorn ausweichen heißt am Gegner vorbeischlüpfen. Kostet keine Kraft und geht auch kurz nach einem Treffer.
    if(f.rand&&mz>0&&f.alive&&f.knieT<=.1&&!f.fx.kneel&&(!a||['getroffen','benommen','abgelenkt'].includes(a.k)&&a.t>.2||a.angriff&&a.phase==='zurueck')){const s=rnd()<.5?-1:1;f.act={k:'weg',t:0,d:[f.p[0]>0?-1:1,0,0],durch:true,v:(f.rand+1.15)/.293,quer:mul(left(),s*3.1)};f.buf=null;f.push=[0,0,0];f.ev.push({type:'sprung',durch:true});return true;}
    if(!f.alive||a&&!(a.angriff&&a.phase==='zurueck')||f.stam<10||f.fx.kneel||f.knieT>.1)return false;f.stam-=10;
    const l=Math.hypot(mx,mz);f.act={k:'weg',t:0,d:rotW(l>.2?[mx/l,0,mz/l]:[0,0,-1])};f.ev.push({type:'sprung'});return true;};
  const interrupt=(k,dur,x={})=>{f.act={k,t:0,dur,...x};f.guard=false;f.guardT=0;f.buf=null;};
  f.parried=(perfekt)=>{interrupt('abgelenkt',perfekt?.85:.42);f.openT=perfekt?1:.5;f.sp.armR.v=add(f.sp.armR.v,add(mul(left(),(perfekt?3.4:2)*(rnd()<.5?-1:1)),[0,perfekt?2:.8,0]));f.sp.chest.v=mad(f.sp.chest.v,fwd(),perfekt?-2.2:-1);if(perfekt)f.push=mad(f.push,fwd(),-1.2);};
  f.shove=(dir,w)=>{f.push=mad(f.push,dir,w*1.1);f.sp.chest.v=mad(f.sp.chest.v,dir,w*1.6);f.sp.head.v=mad(f.sp.head.v,dir,w*1.2);};
  f.daze=(dir,w)=>{f.shove(dir,w);f.stam=Math.max(0,f.stam-14);interrupt('benommen',.34+w*.16);f.openT=.6;};
  // ---------- Verletzung: je Körperstelle eigene Reaktion ----------
  f.wound=(zone,kind,depth,dir,swing)=>{
    f.body=addWound(f.body,zone,kind,depth,f.hart);
    const e=f.fx,s=f.sp,k=.7+depth*.6,S=side(zone),q=part(zone),d2=kind==='schnitt'?norm(add(mul(dir,.45),mul(swing??dir,.9))):dir,w=S==='L'?-1:1;
    const P=(n,v,g)=>{s[n].v=add(s[n].v,mul(v,g));};f.openT=.8;
    if(q==='kopf'){P('head',d2,5.2*k);P('chest',d2,1.6*k);f.push=mad(f.push,d2,1.1*k);f.dizzy=1.6*depth+.5;}
    else if(q==='hals'){P('head',d2,4*k);P('chest',d2,1.5*k);f.push=mad(f.push,dir,1.2*k);}
    else if(q==='brust'){P('chest',d2,3.3*k);P('head',d2,-1.6);P('hips',dir,.9);f.push=mad(f.push,dir,1.5*k);}
    else if(q==='bauch'){P('hips',d2,2.4*k);P('chest',dir,-2.6*k);P('head',dir,-2.1);f.push=mad(f.push,dir,1.1*k);}
    else if(q==='schulter'){P('chest',d2,2.6*k);P('arm'+S,add(d2,[0,-.7,0]),2.8*k);f.twistV+=w*3.4*k;f.push=mad(f.push,dir,.9);}
    else if(q==='oberarm'||q==='unterarm'){P('arm'+S,add(d2,[0,-.35,0]),4.6*k);P('chest',d2,1.1);f.twistV+=w*1.9*k;f.push=mad(f.push,dir,.5);}
    else if(q==='schenkel'){P('knee'+S,d2,3.6*k);P('hips',[d2[0]*.6,-2.3*k,d2[2]*.6],1);P('chest',dir,-1.3);f.push=mad(f.push,dir,.5);}
    else {P('knee'+S,d2,4.8*k);P('hips',[0,-1.5*k,0],1);P('chest',dir,-1);f.knieT=.5+.6*depth;f.knieS=S;}
    f.clutch=q!=='kopf'&&q!=='wade'&&zone!=='oberarmL'&&zone!=='unterarmL'?{zone,until:f.time+(q==='hals'?99:q==='bauch'?5:2.4)}:null;
    interrupt('getroffen',{kopf:.8,hals:1.05,brust:.62,bauch:.85,schulter:.5,oberarm:.42,unterarm:.46,schenkel:.55,wade:.8}[q]*(.65+.4*depth),{zone,part:q,S,kind});
    if(f.body.down)f.collapse(dir,zone);else if(f.body.disarmed&&!f.gaveUp)f.surrender();};
  // Nach jeder Welle: volles Leben, volle Ausdauer, alle Wunden und Folgen weg
  f.heilen=()=>{if(!f.alive)return;f.body=createBody();f.stam=100;f.dizzy=f.knieT=f.openT=0;f.knieS=f.clutch=null;f.gurT=undefined;};
  // Glied ab: ohne Bein stürzt er und kriecht, ohne Schwertarm bricht er zusammen. Beides verblutet.
  f.trennen=(teil,zone,depth,dir,swing)=>{if(f.ab[teil])return false;f.body=addWound(f.body,zone,'schnitt',depth,.35);f.body={...f.body,down:false,disarmed:false,blood:clamp(f.body.blood,34,72)};f.ab[teil]={zone,t:0};const S=teil.slice(-1),d2=norm(add(mul(dir,.5),swing??dir));
    f.sp.chest.v=add(f.sp.chest.v,mul(d2,3.4));f.sp.head.v=add(f.sp.head.v,mul(d2,3));f.push=mad(f.push,dir,1.1);f.openT=2;
    if(teil.startsWith('bein')){f.act=null;f.guard=false;f.buf=null;if(!f.kriecht){f.dropSword();f.kriecht=true;f.kr={t:0,von:f.pose,yaw:f.yaw,ph:rnd()*6,auf:false};}}
    else {f.clutch=S==='R'?{zone,until:1e9}:null;interrupt('getroffen',.9,{zone,part:part(zone),S,kind:'schnitt'});if(S==='R'&&!f.gaveUp)f.surrender();}
    return true;};
  // Die Hand kann das Schwert nicht mehr halten
  f.surrender=()=>{f.gaveUp=true;f.act=null;f.guard=false;f.dying={t:0,kneel:Infinity,dir:fwd(),zone:'hand',ergibt:true};f.ev.push({type:'ergibt'});};
  f.collapse=(dir,zone)=>{if(f.dying&&!f.dying.ergibt)return;const quick=zone==='kopf'||f.kriecht;f.dying={t:f.dying?1:0,kneel:quick?0:.95,dir:dir??mul(fwd(),rnd()<.6?1:-1),zone};f.act=null;f.guard=false;f.ev.push({type:'sterben',quick});};
  // ---------- Schritt der Simulation ----------
  f.update=(dt,cmd,opp)=>{f.dtz=dt;
    f.time+=dt;f.ev.length=0;const e=f.fx,frei=!(f.stopT>0);
    const before=f.body.down;f.body=tickBody(f.body,dt,f.act?.angriff?1:len(f.vel)>.4?.5:0);if(f.body.down&&!before)f.collapse(null,'blut');
    // Verbluten nach dem Abtrennen
    const nAb=Object.keys(f.ab).length;if(nAb&&!f.body.down){for(const k in f.ab)f.ab[k].t+=dt;const b=Math.max(0,f.body.blood-dt*(f.kriecht?6.5:f.ab.armR?11:5)*(1+.6*(nAb-1)));f.body={...f.body,blood:b,down:b===0,cause:b===0?'blut':f.body.cause};if(b===0)f.collapse(null,'blut');}
    for(const n of ['openT','stopT','dizzy','knieT'])f[n]=Math.max(0,f[n]-dt);
    if(f.buf&&(f.buf.t-=dt)<0)f.buf=null;
    if(f.alive)f.stam=Math.min(100,f.stam+dt*(f.guard?7:f.act?5:24)*(f.rand?1.5:1)*e.breath);
    if(f.dying)f.dying.t+=dt;
    const to=sub(opp.p,f.p),d=f.dz=Math.hypot(to[0],to[2]);
    if(f.kriecht){if(f.alive&&f.kr.t>1)f.yaw+=clamp(turn(f.yaw,Math.atan2(-to[0],-to[2]+.35*Math.sin(f.kr.ph))),-1.1*dt,1.1*dt);}else if(f.alive&&opp.alive)f.yaw+=turn(f.yaw,cmd.blick??Math.atan2(to[0],to[2]))*damp(f.act?.angriff?(f.frei?f.act.phase==='aus'?3.4:.9:4):f.act?.durch?9:9,dt);
    let v=[0,0,0],hart=false;const a=f.act;f.rennt=!!cmd.rennt&&f.alive&&!a&&f.knieT<=0&&!f.fx.kneel;f.rw=mix(f.rw??0,f.rennt?1:0,damp(9,dt));
    f.guard=!!cmd.guard&&f.alive&&!a&&f.hasSword&&f.stam>3&&f.knieT<=0;f.guardT=f.guard?f.guardT+dt:0;
    if(a){a.t+=dt;
      if(a.clip){const m=a.m;
        a.trav??=clamp((d-1.28)/Math.max(.35,m.weg),m.weg<.1?0:.12,m.weg>2?.75:1.25)*(.55+.45*e.speed);a.extra??=m.weg<.1||m.nah?clamp(d+(m.nah??0)-1.32-(m.weg<.1?0:m.weg*1.1),0,.95)*e.speed:0;
        const K=a.rec??m.clip,E=a.rec?clipLen(K):m.end??clipLen(K),u0=a.u,vor=a.u<m.hit[0];
        if(frei)a.u=Math.min(E,a.u+dt*(a.rec?1.08:(vor?.8:1.06)/(vor||a.phase==='stoss'?a.sp:1)));
        f.p=mad(f.p,fwd(),(clipAt(K,a.u).rz-clipAt(K,u0).rz)*(a.rec?.8:a.trav)+(a.rec||u0>=m.hit[1]?0:a.extra*(a.u-u0)/m.hit[1]));
        if(!a.rec){const ph=a.phase;a.phase=a.u<m.hit[0]?'aus':a.u<=m.hit[1]?'stoss':'zurueck';if(a.phase==='stoss'&&ph==='aus')f.ev.push({type:'schwung',heavy:!!m.heavy,tritt:!!m.tritt});
          if(a.phase==='zurueck'){f.openT=Math.max(f.openT,.06);if(f.buf&&m.next&&a.u>=m.ket)f.start(f.buf.kind==='weiter'?m.next:f.buf.kind,f.buf.aim,true);}
          if(f.act===a&&a.u>=E-1e-6){if(m.rec&&E>=clipLen(K)-1e-3||m.rec&&m.clip==='D'){a.rec=m.rec;a.u=0;}else f.act=null;}
        }else if(a.u>=E*.86)f.act=null;
      }else if(a.k==='stich'){const w=ST.w*a.sp,sE=w+ST.s;
        if(a.t>w-.08&&a.t<sE&&!a.stop){if(a.lunge===0)a.lunge=clamp(d-1.42,0,.95*e.speed+.1);v=mul(fwd(),a.lunge/(ST.s+.08));}hart=true;
        const ph=a.phase;a.phase=a.t<w?'aus':a.t<sE?'stoss':a.t<sE+ST.h?'halt':'zurueck';if(a.phase==='stoss'&&ph==='aus')f.ev.push({type:'schwung',stich:true});
        if(a.phase==='zurueck'){f.openT=Math.max(f.openT,.05);if(a.pull&&!a.pulled){a.pulled=true;f.ev.push({type:'gezogen',hit:a.pull});}if(f.buf&&a.t>sE+ST.h+.12)f.start('schlag2',f.buf.aim,true);}
        if(f.act===a&&a.t>sE+ST.h+ST.r*a.sp)f.act=null;
      }else if(a.k==='weg'&&a.durch){hart=true;const q=clamp(a.t/.46)*Math.PI;v=add(mul(a.d,a.v*Math.sin(q)),mul(a.quer,Math.cos(q)));if(a.t>.5)f.act=null;}
      else if(a.k==='weg'){hart=true;v=mul(a.d,(f.frei?6.2:4.6)*e.speed*Math.sin(clamp(a.t/.3)*Math.PI));if(a.t>.34)f.act=null;}
      else if(a.t>a.dur)f.act=null;
    }else if(f.alive&&!f.won&&f.knieT<=0&&cmd.welt){const vor=dot(cmd.welt,fwd());v=mul(cmd.welt,(plate?1.95:2.2)*e.speed*(cmd.rennt?1.75:f.guard?.5:1)*(e.kneel?.3:1)*(vor<-.3?.85:1));}
    else if(f.alive&&!f.won&&f.knieT<=0)v=rotW([(cmd.mx||0)*1.7*e.speed*(e.kneel?.3:1),0,clamp(cmd.mz||0,-1,1)*(plate?1.95:2.2)*e.speed*(f.guard?.5:1)*(e.kneel?.3:1)*((cmd.mz||0)<0?.85:1)]);
    if(f.kriecht)v=f.alive&&f.kr.t>.9?mul(fwd(),.50*clamp(f.body.blood/40,.25,1)*Math.max(0,Math.sin(f.kr.ph*2))):[0,0,0];
    f.vel=lerp(f.vel,v,damp(hart?28:9,dt));f.push=mul(f.push,Math.exp(-4.2*dt));
    if(!f.rag)f.p=mad(mad(f.p,f.vel,dt),f.push,dt);
    if(f.frei)f.p=[clamp(f.p[0],f.frei[0],f.frei[1]),0,clamp(f.p[2],f.frei[2],f.frei[3])];
    else f.p=[clamp(f.p[0],-f.grenze,f.grenze),0,f.rag?f.p[2]:f.lane+(f.p[2]-f.lane)*Math.exp(-3*dt)];
    f.animate(dt,cmd,opp);};
  // ---------- Animation ----------
  const zielHaltung=(e,weak,opp)=>{const a=f.act,t=f.time,g={...GUARD};
    g.hilt=[-.23,1.04-.12*weak-.05*e.lung-.09*e.armR,.34-.03*weak];g.dir=[.04,.42-.5*weak-.45*e.armR+.05*Math.sin(t*1.9),.9];
    g.pitch+=.12*e.lung+.24*e.gut+.14*weak;g.head+=.12*e.lung+.2*e.gut+.35*weak;g.crouch+=.05*weak+.06*e.gut+.05*Math.max(e.legL,e.legR);
    if(a?.k==='stich'){const sh=toW([-.16,1.36,.12]),ziel=opp.aimPoint(a.aim);if(a.phase==='aus')a.aimW=null;else a.aimW??=ziel;
      const aim=a.aimW??ziel,d=norm(sub(aim,sh)),low=a.aim==='bein';
      if(a.phase==='aus')Object.assign(g,{hilt:[-.3,low?1.12:1.2,-.02],dir:rotL(norm(sub(aim,toW([-.3,1.2,-.02])))),twist:-.85,hips:-.6,pitch:-.02+g.pitch*.3,crouch:.15,rate:14});
      else if(a.phase!=='zurueck'){const h=mad(sh,d,.58);Object.assign(g,{hilt:rotL(sub(h,f.p)),dir:rotL(norm(sub(aim,h))),twist:.42,hips:.02,pitch:low?.5:.33,crouch:low?.24:.17,rate:36});}
      else Object.assign(g,{rate:8,crouch:.1});}
    else if(a?.k==='getroffen'){const z=a.part,q=1-a.t/a.dur,w=a.S==='L'?1:-1;g.rate=10;g.hilt=[-.27,.92,.28];g.dir=[.12,-.02,.95];
      if(z==='bauch'){g.pitch+=.7*q;g.head+=.4*q;g.crouch+=.16*q;}
      else if(z==='brust'){g.pitch+=.24*Math.sin(Math.PI*(1-q))-.12*q;g.head+=.3;g.crouch+=.06;}
      else if(z==='hals'){g.pitch-=.12*q;g.head-=.25*q;}
      else if(z==='kopf'){g.pitch+=.1;g.head+=.32;g.twist+=.35*Math.sin(a.t*9)*q;g.crouch+=.08*q;}
      else if(z==='schenkel'){g.crouch+=.21*q;g.pitch+=.3*q;g.head+=.2;}
      else if(z==='wade'){g.crouch+=.3*q;g.pitch+=.34*q;g.head+=.15;}
      else if(z==='schulter'){g.pitch+=.16;g.twist+=w*-.45*q;g.head+=.18;}
      else {g.pitch+=.2*q+.06;g.twist+=w*-.4*q;g.head+=.22*q;if(a.S==='R')g.hilt=[-.32,.82,.2];}}
    else if(a?.k==='abgelenkt'){g.rate=11;g.hilt=[-.42,1.3,.1];g.dir=[-.6,.65,.1];g.pitch-=.1;g.twist-=.35;}
    else if(a?.k==='benommen'){g.rate=8;g.pitch+=.12;g.head+=.28;g.hilt=[-.25,.92,.25];g.dir=[.2,.05,.95];}
    else if(a?.k==='weg'){g.crouch+=.12;g.pitch+=.12*dot(a.d,fwd());}
    if(f.dizzy>0){g.twist+=.12*Math.sin(t*3.1)*f.dizzy;g.head+=.12;}
    if(f.knieT>0)g.crouch+=.3;
    if(f.won)Object.assign(g,{hilt:[-.3,.86,.2],dir:[-.1,-.72,.6],pitch:.03+g.pitch*.6,twist:-.1,hips:-.1,rate:2.5,crouch:.02+.4*g.crouch});
    if(f.dying?.ergibt){const q=smooth(f.dying.t/.6);Object.assign(g,{hilt:[-.3,.8,.22],pitch:.12+.12*q,head:.35*q,crouch:.1+.36*q,twist:0,hips:0,rate:7});}
    else if(f.dying){const q=smooth(f.dying.t/.55);Object.assign(g,{hilt:[-.3,.8-.25*q,.22],dir:[-.1,-.35,.9],pitch:.25+.3*q,head:.5*q+.2,crouch:.1+.36*q,twist:-.05,hips:-.05,rate:8});}
    if(e.kneel&&!f.dying){g.crouch=.4;g.pitch+=.08;}
    if(f.rw>.02&&!f.dying){const q=f.rw;g.pitch=mix(g.pitch,.36,q);g.head=mix(g.head,-.06,q);g.twist=mix(g.twist,.16*Math.sin(f.gait*1.05),q);g.hips=mix(g.hips,-.10*Math.sin(f.gait*1.05),q);g.crouch=mix(g.crouch,.10,q);g.hilt=lerp(g.hilt,[-.36,.90,-.02-.14*Math.sin(f.gait*1.05)],q);g.dir=lerp(g.dir,[-.14,-.12,.98],q);}
    if(f.droht&&!a)Object.assign(g,{hilt:[-.38,1.36,-.02],dir:[-.25,.85,-.35],twist:-.55,hips:-.45,pitch:.02,rate:13});
    if(f.frei&&a?.k==='weg'){g.crouch+=.17*Math.sin(clamp(a.t/.34)*Math.PI);g.hilt=[-.30,1.0,.24];}
    if(f.szene){const c0=g.crouch;Object.assign(g,f.szene);if(f.szene.kniet)g.crouch=Math.max(g.crouch,c0);}
    return g;};
  const schritte=(dt,e,mv,speed,kn,weak)=>{const a=f.act,lunge=a?.k==='stich'&&(a.phase==='stoss'||a.phase==='halt'),kl=f.dying||e.kneel;
    for(const S of ['L','R']){const l=f.legs[S],O=f.legs[S==='L'?'R':'L'],inj=S==='L'?e.legL:e.legR;let h=home(S);
      if(l.t>=1&&l.at[1]>0){l.at[1]=Math.max(0,l.at[1]-dt*2.5);l.pitch*=.8;}
      if(lunge)h=S==='L'?[.15,0,.52]:[-.16,0,-.38];
      if(kn){const hinten=kl||f.knieS===S;h=[S==='L'?.14:-.14,0,hinten?(S==='L'?-.36:-.4):.24];}
      if((f.won||f.szene)&&!kn)h=[h[0]*(f.szene?.75:.9),0,h[2]*.35];
      if(f.rw>.3&&!kn)h=[h[0]*mix(1,.5,f.rw),0,h[2]*mix(1,.12,f.rw)];
      const target=toW(h,mad(f.p,mv,.16)),drift=len(sub([target[0],0,target[2]],[l.at[0],0,l.at[2]]));
      if(l.t>=1&&O.t>=(speed>1.7?.6:.98)&&drift>(speed>.25||lunge?.13:.2)){l.from=l.at.slice();l.t=0;l.dur=(f.rw>.5?.235:clamp(.33-.07*speed,.15,.32))*(1+.35*inj)*(1+.3*weak);l.h=(f.rw>.5?.20:.06+.035*speed)*(1-.75*inj);}
      if(l.t<1){l.t=Math.min(1,l.t+dt/l.dur);const q=smooth(l.t),z=mad(target,mv,l.dur*(1-l.t)*.5);l.at=lerp(l.from,z,q);l.at[1]=Math.sin(Math.PI*l.t)*l.h;l.pitch=Math.sin(Math.PI*l.t)*(.35+.55*(f.rw??0))*(l.t<.5?1:-.6);
        if(l.t>=1){l.at[1]=0;l.pitch=0;f.ev.push({type:'schritt',at:l.at.slice(),v:speed,drag:inj});}}
      l.yaw+=turn(l.yaw,f.yaw+(S==='L'?.06:-.62)*(f.won||f.szene?.4:1))*damp(l.t<1?16:2,dt);}};
  const clipFuesse=(dt,e)=>{const a=f.act,K=a.rec??a.m.clip,o=clipAt(K,a.u);
    if(a.fk!==K){a.fk=K;a.ft=0;a.f0={L:f.legs.L.at.slice(),R:f.legs.R.at.slice()};a.fz={};}
    a.ft+=dt;const bl=smooth(a.ft/.13);
    for(const [S,q] of [['L',o.fl],['R',o.fr]]){const l=f.legs[S],alt=l.at.slice(),hoch=Math.max(0,q[1]-.1)*(1-.5*(S==='L'?e.legL:e.legR));
      let z=lerp(a.f0[S],toW([q[0],hoch,q[2]-o.rz+.08]),bl);
      if(hoch<.05&&a.fz[S]){z[0]=mix(z[0],a.fz[S][0],.6);z[2]=mix(z[2],a.fz[S][2],.6);} // Standfuß bremst das Rutschen
      a.fz[S]=z.slice();l.at=z;l.t=1;l.pitch=clamp((q[1]-.1)*2.2,0,.8);l.yaw+=turn(l.yaw,f.yaw+(S==='L'?.12:-.5))*damp(12,dt);
      if(alt[1]>.05&&z[1]<=.05)f.ev.push({type:'schritt',at:z.slice(),v:2.2,drag:0});}};
  f.animate=(dt,cmd,opp)=>{
    const e=f.fx,c=f.cur,a=f.act,t=f.time,weak=e.weak,s=f.sp,hurt=Math.min(1,f.body.shock);
    const g=zielHaltung(e,weak,opp),k=damp(g.rate,dt);
    c.hilt=lerp(c.hilt,g.hilt,k);c.dir=norm(lerp(c.dir,norm(g.dir),k));for(const n of ['pitch','twist','crouch','hips','head'])c[n]=mix(c[n],g[n],k);
    f.breath+=dt*(1.5+2.2*(1-f.stam/100)+2.4*e.lung+1.2*weak)*1.35;const bA=.012+.018*(1-f.stam/100)+.03*e.lung,breathe=Math.sin(f.breath);
    const sway=.012+.1*weak+.05*Math.min(1,f.dizzy),shake=.004+.02*(weak+hurt*.7);
    spr(s.chest,75,11,dt);spr(s.head,95,11,dt);spr(s.hips,62,10,dt);spr(s.armL,48,8,dt);spr(s.armR,60,9,dt);spr(s.kneeL,70,9,dt);spr(s.kneeR,70,9,dt);
    f.twistV-=(f.twistX*60+f.twistV*9)*dt;f.twistX+=f.twistV*dt;
    if(f.rag){f.fall(dt);return;}
    if(f.kriecht){f.kriechen(dt);return;}
    const mv=add(f.vel,f.push),speed=len([mv[0],0,mv[2]]),kn=!!(e.kneel||f.dying||f.knieT>.15),lunge=a?.k==='stich'&&(a.phase==='stoss'||a.phase==='halt'),cl=!!a?.clip&&!f.dying;
    f.kneelW=mix(f.kneelW,kn?1:0,damp(8,dt));
    if(cl)clipFuesse(dt,e);else schritte(dt,e,mv,speed,kn,weak);
    // --- Becken: Gewicht, Hinken ---
    const FL=f.legs.L,FR=f.legs.R,wl=.5+(FL.t<1?-.18:0)+(FR.t<1?.18:0)-.22*e.legL+.22*e.legR,limp=(FR.t<1?e.legL:0)+(FL.t<1?e.legR:0);
    let hp=add(lerp([f.p[0],0,f.p[2]],lerp(FR.at,FL.at,wl),.42),[s.hips.x[0]+Math.sin(t*1.3)*sway*.6,0,s.hips.x[2]+Math.cos(t*1.07)*sway*.6]);
    f.gait+=speed*dt*4;let hy=B.Hips.bindP[1]-.045-c.crouch*(kn?1.28:1)-limp*.085-.012*Math.abs(Math.sin(f.gait))+Math.min(.02,s.hips.x[1])+breathe*bA*.15-(lunge?.05:0);
    const roll=limp*.16*(FR.t<1?1:-1)+(e.legL-e.legR)*.05+Math.sin(t*1.7)*sway*.4,yq=qaxis(UP,f.yaw);
    let hipsD=qmul(qmul(yq,qaxis(UP,c.hips+Math.sin(t*.9)*.01)),qmul(qaxis(X,c.pitch*.28),qaxis(Z,-roll)));
    const cx=s.chest.x,axis=cross(UP,cx),lean=clamp(len(cx)/.42,0,.9);
    let chestD=qmul(yq,qmul(qaxis(UP,c.twist+f.twistX),qmul(qaxis(X,c.pitch+breathe*bA*.8+Math.sin(t*7.3)*shake*.4),qaxis(Z,roll*.5+Math.sin(t*1.1)*sway*.5))));
    let headD=qmul(yq,qmul(qaxis(UP,c.twist*.12),qmul(qaxis(X,c.head+c.pitch*.35),qaxis(Z,roll*.6+weak*.12*Math.sin(t*.8)))));
    // --- Aufgenommene Bewegung einblenden ---
    const gd=f.guard&&!cl;f.gT=f.guard?f.gT+dt*1.5:0;
    f.cw=mix(f.cw,cl&&!(a.rec&&a.u>clipLen(a.rec)*.7)?1:0,damp(cl?(a.u<.12?22:12):13,dt));f.bw=mix(f.bw,gd?1:0,damp(gd?26:14,dt));
    if(cl)f.lastClip={K:a.rec??a.m.clip,a};
    let Q=null,W=0;
    if(f.cw>.004&&f.lastClip){const {K,a:A}=f.lastClip,m=A.m;Q=clipAt(K,A.u);W=f.cw;
      if(!A.rec&&m.h0!=null){A.aimY??=opp.aimPoint(A.aim)[1]+(A.aim==='rumpf'?(A.ry-.5)*.36:0); // Klinge auf Zielhöhe führen
        const b=smooth((A.u-m.hit[0]+.13)/.13)*(1-smooth((A.u-m.hit[1])/.16)),dy=clamp(A.aimY-m.h0,-.62,.5)*b;Q.hilt[1]+=dy*.85;Q.dir=norm([Q.dir[0],Q.dir[1]+dy*.25,Q.dir[2]]);if(dy<0)Q.hp[1]+=dy*.22;}
    }else if(f.bw>.004){Q=clipAt('G',Math.min(.42,f.gT));W=f.bw;}
    const bew=len(axis)>1e-5?qaxis(norm(axis),lean):null;
    if(Q){const h2=add(toW([Q.hp[0],0,Q.hp[2]+.08]),[s.hips.x[0],0,s.hips.x[2]]);hp=lerp(hp,h2,W);hy=mix(hy,Q.hp[1]-.03*weak-limp*.05+Math.min(.02,s.hips.x[1]),W);
      const bend=qaxis(X,.16*e.gut+.12*e.lung+.12*weak);hipsD=qslerp(hipsD,qmul(yq,Q.hq),W);
      chestD=qslerp(chestD,qmul(qaxis(UP,f.twistX*.6),qmul(yq,qmul(Q.cq,bend))),W);headD=qslerp(headD,qmul(yq,qslerp(Q.nq,[0,0,0,1],.45)),W);}
    if(bew)chestD=qmul(bew,chestD);
    const hx=s.head.x,ha=cross(UP,hx);if(len(ha)>1e-5)headD=qmul(qaxis(norm(ha),clamp(len(hx)/.2,0,.85)),headD);
    for(const l of [FL,FR]){const dx=Math.max(0,Math.hypot(l.at[0]-hp[0],l.at[2]-hp[2])-.09);hy=Math.min(hy,Math.sqrt(Math.max(.05,.805*.805-dx*dx))+.1+dim.ankL+l.at[1]*.5);}
    hp[1]=Math.max(hy,.36+.19*f.kneelW);const P={hp,hipsD,chestD,headD},torso=f.torso(P);
    // --- Schwert ---
    let hilt=add(add(toW(c.hilt),mul(cx,.75)),add(s.armR.x,[0,(hy-(B.Hips.bindP[1]-.1))*.75+breathe*bA*.5,0])),dir=norm(add(rotW(c.dir),mul(s.armR.x,.9)));
    if(Q){hilt=lerp(hilt,add(toW(add(Q.hilt,[0,0,.08])),add(mul(cx,.4),mul(s.armR.x,.6))),W);const q=rotW(Q.dir),n=lerp(dir,q,W);dir=len(n)>.05?norm(n):q;}
    hilt[0]+=Math.sin(t*9.1)*shake;hilt[1]+=Math.sin(t*11.3)*shake;
    // Schneide zeigt in Schlagrichtung
    let cxv=norm(cross(dir,left()));const tip=mad(hilt,dir,BLADE);
    if(f.tip0){const vt=orth(sub(tip,f.tip0),dir),q=len(vt)/dt;let n=q>6&&f.cw>.3?norm(vt):norm(orth(f.cx0,dir));if(dot(n,f.cx0)<0)n=mul(n,-1);if(f.cw<.3){if(dot(n,cxv)<0)cxv=mul(cxv,-1);n=norm(lerp(n,cxv,damp(12,dt)));}cxv=n;}
    f.cx0=cxv;f.tip0=tip;
    const reach=dim.uaR+dim.faR-.03,wristOf=(h,fdv,al)=>{const F=add(mul(fdv,Math.cos(al)),mul(dir,Math.sin(al)));return {w:mad(h,F,-.085),F,T:sub(mul(dir,Math.cos(al)),mul(fdv,Math.sin(al)))};};
    const unten=orth([0,-1,0],dir),fr=norm(add(norm(orth(sub(hilt,torso.shR),dir)),mul(len(unten)>.05?norm(unten):fwd(),.55)));
    let hr=wristOf(mad(hilt,dir,-.07),fr,.45);const over=sub(hr.w,torso.shR),ol=len(over);
    if(ol>reach){hilt=add(hilt,mul(norm(over),reach-ol));hr=wristOf(mad(hilt,dir,-.07),fr,.45);}
    const armR=ik(torso.shR,hr.w,dim.uaR,dim.faR,rotW([-.6,-1,-.35]));
    // --- linke Hand: frei, an der Wunde oder schlaff ---
    let clW=0,clP=null;if(f.clutch){const zu=a?.angriff||f.guard;clP=f.clutchAt?.()??null;clW=zu||f.time>f.clutch.until||e.armL>=.5?0:1;if(f.time>f.clutch.until&&f.clutchW<.02)f.clutch=null;}
    f.clutchW=mix(f.clutchW,clP?clW:0,damp(8,dt));
    const hang=f.szene?f.szene.hand:f.rw>.4&&!f.dying?[.17,-.30,.10+.24*Math.sin(f.gait*1.05)]:e.armL>=.5?[.03,-.5,.1]:f.dying?.ergibt?[.3,-.1,.34]:f.won||f.dying?[.14,-.47,.12]:a?.k==='stich'?[.36,.02,-.38]:a?.k==='weg'?[.42,-.12,.1]:[.27,-.27+.02*Math.sin(t*1.9),.24];
    let lw=add(torso.shL,rotW(hang));f.lh=f.lh?lerp(f.lh,sub(lw,torso.shL),damp(10,dt)):sub(lw,torso.shL);lw=add(torso.shL,f.lh);
    if(Q&&e.armL<.5)lw=lerp(lw,toW(add(Q.hl,[0,0,.08])),W);
    let lF=norm(add(norm(sub(lw,torso.shL)),rotW([0,-.1,.35]))),lT=fwd();
    if(f.clutchW>.01&&clP){const o=f.clutchN?.()??fwd(),F=norm(orth(rotW([-1,-.25,.1]),o)),wp=add(mad(clP,F,-.09),mul(o,.045)),w=f.clutchW;lw=mad(lerp(lw,wp,w),fwd(),.55*w*(1-w));lF=norm(lerp(lF,F,w));lT=norm(lerp(lT,norm(cross(mul(o,-1),F)),w));}
    lw=add(lw,s.armL.x);
    P.armR={...armR,F:hr.F,T:hr.T};P.armL={...ik(torso.shL,lw,dim.uaL,dim.faL,rotW([1,-.75,-.1])),F:lF,T:lT};
    // --- Beine ---
    for(const S of ['L','R']){const l=f.legs[S],hip=torso['hip'+S],kk=f.dying||e.kneel||f.knieS===S?f.kneelW:0;
      const heel=Math.max(0,l.pitch)+(S==='R'?.18*clamp(len(sub([hip[0],0,hip[2]],[l.at[0],0,l.at[2]]))/.4):0)+kk*1.05,ank=add(l.at,[0,dim['ank'+S]+Math.max(0,Math.sin(heel))*.13,0]);
      const bein=ik(hip,ank,dim['th'+S],dim['sh'+S],add([Math.sin(l.yaw),.12,Math.cos(l.yaw)],mul(s['knee'+S].x,-1.5)));if(bein.mid[1]<.06)bein.mid=[bein.mid[0],.06,bein.mid[2]];
      P['leg'+S]={...bein,Q:qmul(qaxis(UP,l.yaw),qaxis(X,heel+Math.min(0,l.pitch)))};}
    P.torso=torso;f.sword={p:hilt,dir,x:cxv};f.finish(P);
    if(!f.hasSword)f.sword=null;
    if(f.dying){if(f.dying.t>(f.dying.ergibt?.03:.25))f.dropSword();if(f.dying.t>=f.dying.kneel)f.startFall();}};
  // Am Boden kriechen: Arme ziehen abwechselnd, das heile Bein schiebt, der Stumpf schleift
  f.kriechen=dt=>{const K=f.kr;K.t+=dt;const kraft=clamp(f.body.blood/45,.3,1);K.ph+=dt*(f.alive&&K.t>.9?2.5*kraft:.6);const ph=K.ph,yq=qaxis(UP,f.yaw),F=fwd(),L=left(),u=smooth(clamp(K.t/.62)),fall=u*u*(3-2*u),schmerz=Math.exp(-K.t*.7),z=Math.sin(ph),w=Math.sin(f.time*17)*.012*schmerz;
    const pr=(p,r=0,y=0)=>qmul(yq,qmul(qaxis(UP,y),qmul(qaxis(X,p),qaxis(Z,r)))),hp1=[f.p[0],.165+.012*Math.abs(z),f.p[2]];
    const P={hp:hp1,hipsD:pr(1.46,z*.10,z*.10),chestD:pr(1.20-.05*kraft+w,-z*.13,-z*.12),headD:pr(.62+.35*(1-kraft)+.25*schmerz+w*2,z*.08,-z*.15)};
    const V=K.von;if(u<1){P.hp=lerp(V.hp,P.hp,fall);P.hp[1]=mix(V.hp[1],P.hp[1],u**2.2);P.hipsD=qslerp(V.hipsD,P.hipsD,u);P.chestD=qslerp(V.chestD,P.chestD,Math.min(1,u*1.05));P.headD=qslerp(V.headD,P.headD,u);}
    const T=f.torso(P),bod=q=>[q[0],Math.max(.05,q[1]),q[2]];
    for(const [S,N,s] of [['L','Left',1],['R','Right',-1]]){const sh=T['sh'+S],c=Math.cos(ph+(s>0?0:Math.PI)),hoch=Math.max(0,Math.sin(ph+(s>0?0:Math.PI)))*.05;let zh=add(add([sh[0],.045+hoch,sh[2]],mul(F,.17+.19*c)),mul(L,s*(.07+.03*c)));if(u<1)zh=lerp(V['arm'+S].end,zh,smooth(clamp(K.t/.42)));
      const A=ik(sh,bod(zh),dim['ua'+S],dim['fa'+S],add(mul(L,s*.9),add([0,.35,0],mul(F,-.5))));if(A.mid[1]<.05)A.mid=[A.mid[0],.05,A.mid[2]];P['arm'+S]={...A,F:norm(add(F,[0,-.12,0])),T:mul(L,-s)};if(u<1){P['arm'+S].F=norm(lerp(V['arm'+S].F,P['arm'+S].F,u));P['arm'+S].T=norm(orth(lerp(V['arm'+S].T,P['arm'+S].T,u),P['arm'+S].F));}
      const hip=T['hip'+S],ab=!!f.ab['bein'+S],sc=ab?0:Math.max(0,Math.sin(ph*1+(s>0?1:4)));let zf=add(add([hip[0],.07,hip[2]],mul(F,-.79+.34*sc)),mul(L,s*(.05+.10*sc)));if(u<1)zf=lerp(V['leg'+S].end,zf,smooth(clamp(K.t/.5)));
      const G=ik(hip,bod(zf),dim['th'+S],dim['sh'+S],add(mul(L,s*(.25+.9*sc)),[0,-.4,0]));if(G.mid[1]<.07)G.mid=[G.mid[0],.07,G.mid[2]];const up=norm(add(mul(F,.8),[0,.25,0])),ze=norm(orth(add([0,-.55,0],add(mul(F,-.75),mul(L,s*.35))),up));let Q=qbasis(cross(up,ze),up,ze);if(u<1)Q=qslerp(V['leg'+S].Q,Q,u);P['leg'+S]={...G,Q};}
    P.torso=T;f.sword=null;f.finish(P);if(!K.auf&&K.t>.4){K.auf=true;f.ev.push({type:'aufschlag',at:T.mid,kriecht:true});}
    if(f.dying)f.startFall();};
  f.dropSword=()=>{if(!f.hasSword||!f.sword)return;f.hasSword=false;f.drop={p:f.sword.p,dir:f.sword.dir,x:f.sword.x,v:add(f.vel,mul(f.dying?.dir??fwd(),.4)),w:(rnd()-.5)*2};f.ev.push({type:'verliert'});};
  // Vorwärtskette vom Becken zu Schultern und Hüftgelenken
  f.torso=P=>{const W={},set=(n,D)=>{W[n]=qmul(D,B[n].bindQ);};
    set('Hips',P.hipsD);set('Spine02',qslerp(P.hipsD,P.chestD,.35));set('Spine01',qslerp(P.hipsD,P.chestD,.7));set('Spine',P.chestD);
    set('neck',qslerp(P.chestD,P.headD,.5));set('Head',P.headD);set('LeftShoulder',P.chestD);set('RightShoulder',P.chestD);
    const pos={Hips:P.hp};for(const n of ['Spine02','Spine01','Spine','neck','Head','LeftShoulder','RightShoulder','LeftArm','RightArm','LeftUpLeg','RightUpLeg'])pos[n]=add(pos[B[n].parent],qrot(W[B[n].parent],B[n].t));
    P.W=W;P.pos=pos;return {shL:pos.LeftArm,shR:pos.RightArm,hipL:pos.LeftUpLeg,hipR:pos.RightUpLeg,mid:pos.Spine01,neck:pos.neck,head:pos.Head};};
  const bd=(a,b)=>sub(B[b].bindP,B[a].bindP),FQ={};
  for(const N of ['Left','Right']){for(const [a,b,z] of [['Arm','ForeArm',1],['ForeArm','Hand',1],['UpLeg','Leg',-1],['Leg','Foot',-1]])FQ[N+a]=qmul(qinv(qframe(bd(N+a,N+b),mul(Z,z))),B[N+a].bindQ);
    FQ[N+'Hand']=qmul(qinv(qframe(norm(bd(N+'ForeArm',N+'Hand')),Z)),B[N+'Hand'].bindQ);}
  f.finish=P=>{const {W,pos,torso}=P;
    for(const [S,N] of [['L','Left'],['R','Right']]){const a=P['arm'+S],sh=torso['sh'+S],l=P['leg'+S],hip=torso['hip'+S],fa=norm(sub(a.end,a.mid));
      W[N+'Arm']=qmul(qframe(sub(a.mid,sh),a.bend),FQ[N+'Arm']);W[N+'ForeArm']=qmul(qframe(fa,norm(add(norm(orth(a.bend,fa)),mul(norm(orth(a.T,fa)),1.1)))),FQ[N+'ForeArm']);W[N+'Hand']=qmul(qframe(a.F,a.T),FQ[N+'Hand']);
      pos[N+'Arm']=sh;pos[N+'ForeArm']=a.mid;pos[N+'Hand']=a.end;
      W[N+'UpLeg']=qmul(qframe(sub(l.mid,hip),l.bend),FQ[N+'UpLeg']);W[N+'Leg']=qmul(qframe(sub(l.end,l.mid),l.bend),FQ[N+'Leg']);W[N+'Foot']=qmul(l.Q,B[N+'Foot'].bindQ);
      pos[N+'UpLeg']=hip;pos[N+'Leg']=l.mid;pos[N+'Foot']=l.end;}
    P.top=add(pos.Head,qrot(qmul(W.Head,qinv(B.Head.bindQ)),[0,.13,.01]));
    f.prevJ=f.j;f.j={hL:torso.hipL,hR:torso.hipR,sL:torso.shL,sR:torso.shR,head:P.top,eL:P.armL.mid,wL:P.armL.end,eR:P.armR.mid,wR:P.armR.end,kL:P.legL.mid,aL:P.legL.end,kR:P.legR.mid,aR:P.legR.end};f.pose=P;};
  // ---------- Fallen ----------
  f.startFall=()=>{if(f.rag)return;f.dropSword();const v={};for(const k in f.j){const u=f.prevJ?mul(sub(f.j[k],f.prevJ[k]),1/(f.dtz||1/60)):[0,0,0],l=len(u);v[k]=l>1.6?mul(u,1.6/l):u;}
    const d=f.dying.dir,q=f.dying.zone==='kopf',w=q?.75:1,kl=f.kriecht?.12:1,seite=mul(left(),(rnd()-.5)*1.1*kl),dd=mul(q?d:add(mul(d,.4),mul(fwd(),.75)),kl);
    f.rag=createRagdoll(f.j,v,{head:add(mul(dd,w),seite),sL:add(mul(dd,w*.8),seite),sR:add(mul(dd,w*.8),seite)});f.falls=0;f.j0={...f.j};};
  // Der Sturz rechnet in festen Schritten und wird dazwischen weich überblendet
  f.fall=dt=>{const r=f.rag;f.ragZ=(f.ragZ??0)+dt;f.ragA??={...r.p};while(f.ragZ>=1/60){f.ragZ-=1/60;f.ragA={...r.p};const m=Math.max(0,.0125*(1-r.t/.7));r.step(m>0?f.j0:null,m);}
    const p={},u=f.ragZ*60;for(const k in r.p)p[k]=lerp(f.ragA[k],r.p[k],u);const x=r.axes(p);
    if(!f.falls&&Math.min(p.sL[1],p.sR[1])<.24){f.falls=1;f.ev.push({type:'aufschlag',at:x.s});}
    if(f.falls&&!f.dead&&(r.speed()<.12||r.t>4))f.dead=true;
    const hl=norm(orth(sub(p.hL,p.hR),x.up)),cl=norm(orth(sub(p.sL,p.sR),x.up)),hipsD=qbasis(hl,x.up,cross(hl,x.up)),chestD=qbasis(cl,x.up,cross(cl,x.up));
    const hu=norm(sub(p.head,x.s)),hf=norm(orth(cross(cl,x.up),hu)),headD=qbasis(cross(hu,hf),hu,hf),hipMid=mul(add(B.LeftUpLeg.bindP,B.RightUpLeg.bindP),.5);
    const P={hp:add(x.h,qrot(hipsD,sub(B.Hips.bindP,hipMid))),hipsD,chestD,headD},t=f.torso(P),F=x.fwd,limb=(a,b,c,l1,l2,fr)=>ik(a,c,l1,l2,add(sub(b,mul(add(a,c),.5)),mul(F,fr*.04)));
    for(const S of ['L','R']){const A=limb(t['sh'+S],p['e'+S],p['w'+S],dim['ua'+S],dim['fa'+S],-1),fd=norm(sub(A.end,A.mid));P['arm'+S]={...A,F:norm(add(fd,[0,-.25,0])),T:norm(orth(add(F,[0,.2,0]),fd))};
      const G=limb(t['hip'+S],p['k'+S],p['a'+S],dim['th'+S],dim['sh'+S],1),sh=norm(sub(G.mid,G.end));let toe=norm(orth(add(mul(G.bend,-1),[0,-.5,0]),sh));toe=norm(mad(toe,sh,-.75));if(G.end[1]<.16&&toe[1]<0)toe=norm([toe[0],0,toe[2]]);const u=norm(orth(sh,toe));P['leg'+S]={...G,Q:qbasis(cross(u,toe),u,toe)};}
    P.torso=t;const keep=f.j;f.finish(P);f.j=keep;f.p=[x.h[0],0,x.h[2]];f.sword=null;};
  // ---------- Treffpunkte ----------
  f.aimPoint=z=>{const q=f.pose.pos;if(z==='hals')return lerp(q.neck,q.Head,.45);if(z==='kopf')return lerp(q.Head,f.pose.top,.4);if(z==='bein')return lerp(f.j.hL,f.j.kL,.7);return lerp(q.Spine02,q.Spine,f.aimH??.6);};
  f.capsules=()=>{const q=f.pose.pos,j=f.j,T=f.pose.top,h=norm(sub(j.sL,j.sR));return [
    ['kopf','Head',lerp(q.Head,T,.4),lerp(q.Head,T,1.05),.14],['hals','neck',q.neck,lerp(q.Head,T,.05),.075],
    ['schulterL','LeftArm',mad(j.sL,h,-.03),lerp(j.sL,j.eL,.18),.095],['schulterR','RightArm',mad(j.sR,h,.03),lerp(j.sR,j.eR,.18),.095],
    ['brust','Spine',mad(q.Spine,h,.08),mad(q.Spine,h,-.08),.145],['brust','Spine01',mad(lerp(q.Spine01,q.Spine,.4),h,.06),mad(lerp(q.Spine01,q.Spine,.4),h,-.06),.145],
    ['bauch','Spine02',mad(q.Spine02,h,.06),mad(q.Spine02,h,-.06),.14],['bauch','Hips',mad(q.Hips,h,.07),mad(q.Hips,h,-.07),.145],
    ['oberarmL','LeftArm',lerp(j.sL,j.eL,.3),j.eL,.06],['unterarmL','LeftForeArm',j.eL,j.wL,.05],['oberarmR','RightArm',lerp(j.sR,j.eR,.3),j.eR,.06],['unterarmR','RightForeArm',j.eR,j.wR,.05],
    ['schenkelL','LeftUpLeg',j.hL,j.kL,.085],['wadeL','LeftLeg',j.kL,j.aL,.062],['schenkelR','RightUpLeg',j.hR,j.kR,.085],['wadeR','RightLeg',j.kR,j.aR,.062]].filter(c=>!ohne(c[0]));};
  const ohne=z=>{const S=z.slice(-1),b=f.ab['bein'+S],a=f.ab['arm'+S];if(b)return z==='wade'+S;if(a)return z==='unterarm'+S;return false;};
  // Weltpunkt <-> Ruhehaltung eines Knochens (damit Wunden am Körper haften)
  const D=n=>qmul(f.pose.W[n],qinv(B[n].bindQ));
  f.toBind=(n,w)=>add(qrot(qinv(D(n)),sub(w,f.pose.pos[n])),B[n].bindP);f.fromBind=(n,b)=>add(qrot(D(n),sub(b,B[n].bindP)),f.pose.pos[n]);
  f.dirToBind=(n,d)=>qrot(qinv(D(n)),d);f.dirFromBind=(n,d)=>qrot(D(n),d);
  f.animate(1/60,{},{aimPoint:()=>[0,1,0],p:mad(f.p,fwd(),2)});
  return f;
}
