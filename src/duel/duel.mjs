// Zwei Kämpfer gegeneinander: Klinge gegen Körper, Parade, Rüstung, Sieg.
import {add,sub,mul,mad,dot,len,norm,lerp,clamp,orth} from './math.mjs';
import {createFighter,BLADE} from './fighter.mjs';
import {resolveHit,part} from '../injuries/wounds.mjs';
export function segPoint(p,a,b){const d=sub(b,a),t=clamp(dot(sub(p,a),d)/(dot(d,d)||1e-9));return len(sub(p,mad(a,d,t)));}
// Klinge vom Griff zur Spitze abtasten: erster berührter Körperteil
export function bladeContact(capsules,hilt,dir,from=.2,to=BLADE){
  for(let s=from;s<=to+1e-6;s+=.03){const p=mad(hilt,dir,s);let best=null,bd=1;for(const c of capsules){const d=segPoint(p,c[2],c[3])/c[4];if(d<1&&d<bd){bd=d;best=c;}}if(best)return {zone:best[0],bone:best[1],point:p,s,rest:BLADE-s};}
  return null;}
export function createMatch(rigs,armour,rnd=Math.random){
  const F=[createFighter(rigs[0],{plate:armour[0],p:[-1.5,0],yaw:Math.PI/2,seed:3+rnd()*1e4|0}),createFighter(rigs[1],{plate:armour[1],p:[1.5,0],yaw:-Math.PI/2,seed:9+rnd()*1e4|0})];
  const m={F,winner:null,ev:[],t:0};
  const parade=(A,D,a,at,dir,i)=>{a.hit=true;const heavy=a.m.heavy,cost=(heavy?22:12)*(a.k==='stich'?.85:1),perfekt=D.guardT<.2;
    if(perfekt){A.parried(true);D.stam=Math.min(100,D.stam+8);D.guardT=1;m.ev.push({type:'parade',at,by:1-i,perfekt:true});return;}
    const ok=D.stam>=cost;D.stam=Math.max(0,D.stam-cost);
    if(ok){A.parried(false);D.shove(dir,heavy?.8:.35);D.sp.armR.v=mad(D.sp.armR.v,dir,heavy?2.4:1.2);m.ev.push({type:'parade',at,by:1-i,heavy});}
    else {D.daze(dir,1.1);m.ev.push({type:'parade',at,by:1-i,broken:true});}};
  const treffer=(A,D,a,c,dir,swing,i)=>{a.hit=true;const kind=a.k==='stich'?'stich':'schnitt',open=D.openT>0||!!D.act?.angriff;
    let depth=kind==='stich'?clamp(.55+(c.rest-.05)*1.4,.5,1):clamp(a.m.depth*(.85+.35*rnd()),.35,1);
    const res=resolveHit({plate:D.plate,zone:c.zone,kind,depth,open,roll:rnd(),heavy:a.m.heavy}),into=D.p[0]>A.p[0]?[1,0,0]:[-1,0,0],stoss=kind==='stich'?dir:norm(add(into,mul(swing,.5)));
    const w={who:1-i,by:i,zone:c.zone,part:part(c.zone),bone:c.bone,point:c.point,dir:stoss,swing,heavy:!!a.m.heavy,bind:D.toBind(c.bone,c.point),bindDir:D.dirToBind(c.bone,kind==='stich'?dir:into),bindSwing:D.dirToBind(c.bone,swing)};
    if(res.kind==='platte'){m.ev.push({type:'platte',...w,kind:'platte',depth,stich:kind==='stich',w:{...w,kind:'platte',depth}});D.stam=Math.max(0,D.stam-(a.m.heavy?16:9));D.stopT=.03;A.stopT=.05;
      if(kind==='stich'){a.t=9;A.sp.armR.v=add(A.sp.armR.v,add(mul(A.left(),1.8*(rnd()<.5?-1:1)),[0,1.1,0]));}
      if(a.m.heavy||w.part==='kopf'){D.body={...D.body,blood:Math.max(1,D.body.blood-res.bruise*3)};D.daze(stoss,a.m.heavy?1.3:.8);if(w.part==='kopf')D.dizzy=1.2;}else {D.shove(stoss,.75);const v=D.sp;if(c.zone.startsWith('unterarm')||c.zone.startsWith('oberarm'))v['arm'+c.zone.slice(-1)].v=mad(v['arm'+c.zone.slice(-1)].v,stoss,3);}
      return;}
    Object.assign(w,{kind,depth:res.depth,gap:res.gap});A.stopT=kind==='stich'?0:a.m.heavy?.085:.05;D.stopT=.03;
    if(kind==='stich'){a.stop=true;a.pull=w;}
    m.ev.push({type:'wunde',...w,w});D.wound(c.zone,kind,res.depth,stoss,swing);};
  const hit=i=>{const A=F[i],D=F[1-i],a=A.act,neu=A.sword?{p:A.sword.p,dir:A.sword.dir}:null,alt=A.sw0??neu;A.sw0=neu;
    if(!a?.angriff||a.hit||a.rec||!neu||D.rag||!(a.phase==='stoss'||a.k==='stich'&&a.phase==='halt'&&a.t<9))return;
    const caps=D.capsules(),n=a.clip?9:1,vt=sub(mad(neu.p,neu.dir,BLADE),mad(alt.p,alt.dir,BLADE)),swing=len(vt)>1e-4?norm(vt):A.fwd();
    for(let q=1;q<=n;q++){const u=q/n,p=lerp(alt.p,neu.p,u),dir=norm(lerp(alt.dir,neu.dir,u)),tip=mad(p,dir,BLADE),c=bladeContact(caps,p,dir);
      if(D.guard&&D.guardT>.03){const nah=c||a.k==='stich'&&len(sub(tip,D.pose.torso.mid))<.5||Math.abs(tip[0]-D.p[0])<.42&&tip[1]>.4&&tip[1]<2;if(nah){parade(A,D,a,D.sword?lerp(mad(p,dir,BLADE*.7),mad(D.sword.p,D.sword.dir,BLADE*.45),.6):tip,a.k==='stich'?dir:norm(add(A.fwd(),mul(swing,.3))),i);return;}}
      if(!c||a.k==='stich'&&c.rest<.05)continue;
      if(a.aim==='hals'&&/schulter|brust/.test(c.zone)&&Math.abs(c.point[1]-D.pose.pos.neck[1])<.13){c.zone='hals';c.bone='neck';}
      treffer(A,D,a,c,dir,norm(orth(swing,dir)),i);return;}};
  m.step=(dt,cmds)=>{m.t+=dt;m.ev=[];
    F[0].update(dt,cmds[0],F[1]);F[1].update(dt,cmds[1],F[0]);
    if(!F[0].rag&&!F[1].rag){const d=sub(F[1].p,F[0].p),l=len(d)||1e-6;if(l<.92){const n=mul(d,(.92-l)/l*.5);F[0].p=sub(F[0].p,n);F[1].p=add(F[1].p,n);}}
    hit(0);hit(1);
    F.forEach((f,i)=>{for(const e of f.ev)m.ev.push({...e,who:e.who??i});});
    if(m.winner===null){const l=F.map(f=>f.alive);if(!l[0]||!l[1]){m.winner=l[0]?0:l[1]?1:-1;m.endT=m.t;}}
    if(m.winner>=0&&m.winner!==null&&m.t-m.endT>1.2&&F[m.winner].alive)F[m.winner].won=true;
    return m.ev;};
  return m;
}
