// Zwei Kämpfer gegeneinander: Klinge gegen Körper, Parade, Rüstung, Sieg.
import {add,sub,mul,mad,dot,len,norm,lerp,clamp} from './math.mjs';
import {createFighter,BLADE} from './fighter.mjs';
import {resolveStab} from '../injuries/stab-wounds.mjs';
export function segPoint(p,a,b){const d=sub(b,a),t=clamp(dot(sub(p,a),d)/(dot(d,d)||1e-9));return len(sub(p,mad(a,d,t)));}
// Klinge vom Griff zur Spitze abtasten: erster berührter Körperteil
export function bladeContact(capsules,hilt,dir,from=.3,to=BLADE){
  for(let s=from;s<=to+1e-6;s+=.025){const p=mad(hilt,dir,s);let best=null,bd=1;for(const c of capsules){const d=segPoint(p,c[2],c[3])/c[4];if(d<1&&d<bd){bd=d;best=c;}}if(best)return {zone:best[0],bone:best[1],point:p,s,rest:BLADE-s};}
  return null;}
export function createMatch(rigs,armour,rnd=Math.random,START=1.07){ // START: Blickachse, damit die Kamera die alte Mauer sieht
  const sx=Math.sin(START)*1.35,sz=Math.cos(START)*1.35;
  const F=[createFighter(rigs[0],{plate:armour[0],p:[-sx,-sz],yaw:START,seed:3+rnd()*1e4|0}),createFighter(rigs[1],{plate:armour[1],p:[sx,sz],yaw:START-Math.PI,seed:9+rnd()*1e4|0})];
  const m={F,winner:null,ev:[],t:0};
  const hit=i=>{const A=F[i],D=F[1-i],a=A.act;if(!a||a.hit||a.phase!=='stoss'&&!(a.k==='stich'&&a.phase==='halt'&&a.t<9))return;if(!A.sword||D.rag)return;
    const {p,dir}=A.sword,c=bladeContact(D.capsules(),p,dir,.3);
    // Parade: Klinge kommt nah genug und der Verteidiger deckt sich
    if(D.guard&&D.guardT>.05){const near=c||len(sub(mad(p,dir,BLADE),D.pose.torso.mid))<.55||segPoint(D.pose.torso.mid,p,mad(p,dir,BLADE))<.42;
      if(near){a.hit=true;const strong=D.stam>=(a.k==='hieb'?18:12);D.stam=Math.max(0,D.stam-(a.k==='hieb'?18:12));const at=mad(p,dir,BLADE*.62);
        if(strong){A.parried();D.shove(dir,.35);D.sp.armR.v=mad(D.sp.armR.v,dir,1);m.ev.push({type:'parade',at,by:1-i});return;}
        D.daze(dir,.9);m.ev.push({type:'parade',at,by:1-i,broken:true});return;}}
    if(!c)return;
    if(a.k==='hieb'){a.hit=true;const head=c.zone==='kopf'||c.zone==='hals';D.daze(norm(add(dir,mul(A.left(),.8))),head?1.3:.95);m.ev.push({type:D.plate?'platte':'prell',at:c.point,dir,by:i});return;}
    if(c.rest<.05)return; // nur angeritzt: Stoß läuft weiter
    a.hit=true;const open=D.openT>0||!!D.act&&D.act.k!=='weg';
    const res=resolveStab({plate:D.plate,open,roll:rnd()});
    if(res==='platte'){m.ev.push({type:'platte',at:c.point,dir,by:i});A.act.t=9;A.sp.armR.v=add(A.sp.armR.v,add(mul(A.left(),1.8*(rnd()<.5?-1:1)),[0,1.1,0]));D.shove(dir,.8);D.stam=Math.max(0,D.stam-8);return;}
    a.stop=true;const depth=clamp(.55+(c.rest-.05)*1.6,.5,1);
    const w={who:1-i,zone:c.zone,bone:c.bone,point:c.point,dir:dir.slice(),depth,by:i};
    w.bind=D.toBind(c.bone,c.point);w.bindDir=D.dirToBind(c.bone,dir);
    if(D.plate)w.gap=true;m.ev.push({type:'wunde',...w,w});a.pull=w;D.stab(c.zone,depth,c.point,dir);};
  m.step=(dt,cmds)=>{m.t+=dt;m.ev=[];
    F[0].update(dt,cmds[0],F[1]);F[1].update(dt,cmds[1],F[0]);
    // Abstand halten
    if(!F[0].rag&&!F[1].rag){const d=sub(F[1].p,F[0].p),l=len(d)||1e-6;if(l<.95){const n=mul(d,(.95-l)/l*.5);F[0].p=sub(F[0].p,n);F[1].p=add(F[1].p,n);}}
    hit(0);hit(1);
    F.forEach((f,i)=>{for(const e of f.ev)m.ev.push({...e,who:e.who??i});});
    if(m.winner===null)for(const i of [0,1])if(!F[i].alive&&F[1-i].alive){m.winner=1-i;m.endT=m.t;}
    if(m.winner===null&&!F[0].alive&&!F[1].alive){m.winner=-1;m.endT=m.t;}
    if(m.winner>=0&&m.winner!==null&&m.t-m.endT>1.2)F[m.winner].won=true;
    return m.ev;};
  return m;
}
