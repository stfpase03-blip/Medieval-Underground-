// Zwei Kämpfer gegeneinander: Klinge gegen Körper, Parade, Rüstung, Sieg.
import {add,sub,mul,mad,dot,len,norm,lerp,clamp,orth} from './math.mjs';
import {createFighter,BLADE} from './fighter.mjs';
import {trennt,resolveHit,part} from '../injuries/wounds.mjs';
export function segPoint(p,a,b){const d=sub(b,a),t=clamp(dot(sub(p,a),d)/(dot(d,d)||1e-9));return len(sub(p,mad(a,d,t)));}
// Klinge vom Griff zur Spitze abtasten: erster berührter Körperteil
export function bladeContact(capsules,hilt,dir,from=.2,to=BLADE){
  for(let s=from;s<=to+1e-6;s+=.03){const p=mad(hilt,dir,s);let best=null,bd=1;for(const c of capsules){const d=segPoint(p,c[2],c[3])/c[4];if(d<1&&d<bd){bd=d;best=c;}}if(best)return {zone:best[0],bone:best[1],point:p,s,rest:BLADE-s};}
  return null;}
// Klinge gegen Körper für beliebig viele Kämpfer in m.F
const j0=z=>z.j;
export function createKern(m,rnd=Math.random){const F=m.F;
  // Auf freiem Feld: von der Seite oder von hinten hilft keine Deckung, und der Treffer sitzt tiefer
  const flanke=(A,D)=>{if(!D.frei)return false;const d=norm([A.p[0]-D.p[0],0,A.p[2]-D.p[2]+1e-6]);return dot(D.fwd(),d)<.3;};
  const parade=(A,D,a,at,dir,i,j)=>{a.hit=true;const heavy=a.m.heavy,cost=(heavy?22:12)*(a.k==='stich'?.85:1),perfekt=D.guardT<.2;
    if(perfekt){A.parried(true);D.stam=Math.min(100,D.stam+8);D.guardT=1;m.ev.push({type:'parade',at,by:j,perfekt:true});return;}
    const ok=D.stam>=cost;D.stam=Math.max(0,D.stam-cost);
    if(ok){A.parried(false);D.shove(dir,heavy?.8:.35);D.sp.armR.v=mad(D.sp.armR.v,dir,heavy?2.4:1.2);m.ev.push({type:'parade',at,by:j,heavy});}
    else {D.daze(dir,1.1);m.ev.push({type:'parade',at,by:j,broken:true});}};
  const treffer=(A,D,a,c,dir,swing,i,j)=>{a.hit=true;const kind=a.k==='stich'?'stich':'schnitt',open=D.openT>0||!!D.act?.angriff;
    const seite=flanke(A,D);let depth=(seite?1.25:1)*(kind==='stich'?clamp(.55+(c.rest-.05)*1.4,.5,1):clamp(a.m.depth*(.85+.35*rnd())*(a.frisch??1),.3,1));depth=Math.min(1,depth);
    const res=resolveHit({plate:D.plate,zone:c.zone,kind,depth,open,roll:rnd(),heavy:a.m.heavy}),into=D.frei?norm([D.p[0]-A.p[0],0,D.p[2]-A.p[2]+1e-6]):D.p[0]>A.p[0]?[1,0,0]:[-1,0,0],stoss=kind==='stich'?dir:norm(add(into,mul(swing,.5)));
    const w={who:j,by:i,zone:c.zone,part:part(c.zone),bone:c.bone,point:c.point,dir:stoss,swing,heavy:!!a.m.heavy,bind:D.toBind(c.bone,c.point),bindDir:D.dirToBind(c.bone,kind==='stich'?dir:into),bindSwing:D.dirToBind(c.bone,swing)};
    if(res.kind==='platte'){m.ev.push({type:'platte',...w,kind:'platte',depth,stich:kind==='stich',w:{...w,kind:'platte',depth}});D.stam=Math.max(0,D.stam-(a.m.heavy?16:9));D.stopT=.03;A.stopT=.05;
      if(kind==='stich'){a.t=9;A.sp.armR.v=add(A.sp.armR.v,add(mul(A.left(),1.8*(rnd()<.5?-1:1)),[0,1.1,0]));}
      if(a.m.heavy||w.part==='kopf'){D.body={...D.body,blood:Math.max(1,D.body.blood-res.bruise*3)};D.daze(stoss,a.m.heavy?1.3:.8);if(w.part==='kopf')D.dizzy=1.2;}else {D.shove(stoss,.75);const v=D.sp;if(c.zone.startsWith('unterarm')||c.zone.startsWith('oberarm'))v['arm'+c.zone.slice(-1)].v=mad(v['arm'+c.zone.slice(-1)].v,stoss,3);}
      return;}
    Object.assign(w,{kind,depth:res.depth,gap:res.gap,flanke:seite});A.stopT=kind==='stich'?0:a.m.heavy?.085:.05;D.stopT=.03;
    if(kind==='stich'){a.stop=true;a.pull=w;}
    m.ev.push({type:'wunde',...w,w});
    const teil=D.trennbar&&trennt(D.body,{zone:c.zone,kind,depth:res.depth,heavy:!!a.m.heavy,plate:D.plate});
    if(teil&&D.trennen(teil,c.zone,res.depth,stoss,swing))m.ev.push({type:'ab',...w,teil});else D.wound(c.zone,kind,res.depth,stoss,swing);};
  const hit=(i,ziele)=>{const A=F[i],a=A.act,neu=A.sword?{p:A.sword.p,dir:A.sword.dir}:null,alt=A.sw0??neu;A.sw0=neu;
    if(!a?.angriff||a.hit||a.rec||!neu||!(a.phase==='stoss'||a.k==='stich'&&a.phase==='halt'&&a.t<9))return;
    if(a.m.tritt){ // Tritt: bricht die Deckung und stößt weg, verletzt aber kaum
      const vor=A.fwd(),z=ziele.filter(j=>F[j]&&F[j].alive&&!F[j].rag).map(j=>({D:F[j],j,d:sub(F[j].p,A.p)})).filter(o=>len(o.d)<1.62&&dot(o.d,vor)>0).sort((p,q)=>len(p.d)-len(q.d))[0];if(!z)return;a.hit=true;const D=z.D,at=add(lerp(A.p,D.p,.72),[0,.95,0]),deckung=D.guard;
      D.daze(vor,deckung?1.5:.9);D.push=mad(D.push,vor,D.plate?1.7:2.5);D.openT=Math.max(D.openT,deckung?1.05:.55);D.guardT=0;D.body={...D.body,blood:Math.max(1,D.body.blood-2)};m.ev.push({type:'tritt',at,by:i,who:j0(z),deckung,dir:vor});return;}
    const Z=ziele.filter(j=>F[j]&&!F[j].rag&&!F[j].act?.durch&&!(F[j].frei&&F[j].act?.k==='weg'&&F[j].act.t<.29)&&!a.schon?.has(j)).map(j=>({j,D:F[j],caps:F[j].capsules()}));if(!Z.length)return;const n=a.clip?9:1,vt=sub(mad(neu.p,neu.dir,BLADE),mad(alt.p,alt.dir,BLADE)),swing=len(vt)>1e-4?norm(vt):A.fwd();
    for(let q=1;q<=n;q++)for(const {j,D,caps} of Z){const u=q/n,p=lerp(alt.p,neu.p,u),dir=norm(lerp(alt.dir,neu.dir,u)),tip=mad(p,dir,BLADE),c=bladeContact(caps,p,dir);
      if(D.guard&&D.guardT>.03&&!flanke(A,D)){const nah=c||a.k==='stich'&&len(sub(tip,D.pose.torso.mid))<.5||(D.frei?Math.hypot(tip[0]-D.p[0],tip[2]-D.p[2])<.5:Math.abs(tip[0]-D.p[0])<.42)&&tip[1]>.4&&tip[1]<2;if(nah){parade(A,D,a,D.sword?lerp(mad(p,dir,BLADE*.7),mad(D.sword.p,D.sword.dir,BLADE*.45),.6):tip,a.k==='stich'?dir:norm(add(A.fwd(),mul(swing,.3))),i,j);return;}}
      if(!c||a.k==='stich'&&c.rest<.05)continue;
      if(a.aim==='hals'&&/schulter|brust/.test(c.zone)&&Math.abs(c.point[1]-D.pose.pos.neck[1])<.13){c.zone='hals';c.bone='neck';}
      treffer(A,D,a,c,dir,norm(orth(swing,dir)),i,j);
      // Schwere Hiebe gehen durch mehrere Gegner
      if(ziele.length>1&&(a.m.heavy)&&(a.schon??=new Set()).add(j).size<3)a.hit=false;return;}};
  return hit;}
// Kartenrand: wer dort steht, wird nicht weiter hineingedrückt, der Angreifer prallt zurück. f.rand = Abstand zum Gegner, wenn eingekesselt.
export const FELD={duell:12,held:10,horde:15.4};
export function amRand(f,g){const s=Math.sign(f.p[0]),d=g?.alive?(f.p[0]-g.p[0])*s:0;f.rand=f.alive&&!f.act?.durch&&Math.abs(f.p[0])>f.grenze-.9&&d>0&&d<2.7?d:0;if(f.rand&&f.push[0]*s>0){const w=f.push[0];f.push=[0,f.push[1],f.push[2]];g.push=[g.push[0]-w*1.15,g.push[1],g.push[2]];}}
const trennen=(A,B)=>{if(A.act?.durch||B.act?.durch)return;const d=sub(B.p,A.p),l=len(d)||1e-6;if(l<.92){const n=mul(d,(.92-l)/l*.5);A.p=sub(A.p,n);B.p=add(B.p,n);}};
export function createMatch(rigs,armour,rnd=Math.random,opt=[{},{}]){
  const F=[createFighter(rigs[0],{plate:armour[0],p:[-1.5,0],yaw:Math.PI/2,grenze:FELD.duell,seed:3+rnd()*1e4|0,...opt[0]}),createFighter(rigs[1],{plate:armour[1],p:[1.5,0],yaw:-Math.PI/2,grenze:FELD.duell,seed:9+rnd()*1e4|0,...opt[1]})];
  const m={F,winner:null,ev:[],t:0},hit=createKern(m,rnd);
  m.step=(dt,cmds)=>{m.t+=dt;m.ev=[];
    if(!m.frei){amRand(F[0],F[1]);amRand(F[1],F[0]);}F[0].update(dt,cmds[0],F[1]);F[1].update(dt,cmds[1],F[0]);
    if(!F[0].rag&&!F[1].rag)trennen(F[0],F[1]);
    hit(0,[1]);hit(1,[0]);
    F.forEach((f,i)=>{for(const e of f.ev)m.ev.push({...e,who:e.who??i});});
    if(m.winner===null){const l=F.map(f=>f.alive);if(!l[0]||!l[1]){m.winner=l[0]?0:l[1]?1:-1;m.endT=m.t;}}
    if(m.winner>=0&&m.winner!==null&&m.t-m.endT>1.2&&F[m.winner].alive)F[m.winner].won=true;
    return m.ev;};
  return m;
}

// Nur zum Anschauen: ein Kämpfer in Grundhaltung (Menü und Charakter-Editor)
export function createSchau(rig,plate,yaw=0){const f=createFighter(rig,{plate,p:[0,0],yaw,seed:5}),weg={p:[0,0,9],alive:false,aimPoint:()=>[0,1.2,9]},m={F:[f],winner:null,ev:[],t:0,schau:true};
  // Ruhehaltung für Menü und Editor: Schwert senkrecht, Arm locker
  const ruhe={hilt:[-.32,.9,.3],dir:[0,1,.16],pitch:.02,twist:-.04,hips:-.1,crouch:.03,head:0};f.szene={...ruhe,rate:8,hand:[.12,-.5,.08]};Object.assign(f.cur,{...ruhe,hilt:ruhe.hilt.slice(),dir:ruhe.dir.slice()});m.step=dt=>{m.t+=dt;f.update(dt,{mz:0},weg);return [];};return m;}
// Massaker: Räuber kommen in Wellen von links und rechts.
// neu(platz,level) liefert {rig,plate,hart,ki} für einen Platz, frei(platz) gibt ihn zurück.
export const wellenGroesse=lv=>3+2*lv,gleichzeitig=lv=>Math.min(3,1+Math.ceil(lv/2));
export function createHorde(rig,plate,{neu,frei,denker,rnd=Math.random,plaetze=6,hart=1,abtrennen=()=>true}){
  const F=[createFighter(rig,{plate,p:[0,0],yaw:Math.PI/2,seed:3+rnd()*1e4|0,hart:hart*.17,grenze:FELD.held})],P=F[0],m={F,winner:null,ev:[],t:0,horde:true,lv:1,offen:0,besiegt:0,pause:1.4,ziel:null,start:true},hit=createKern(m,rnd);let spawn=.4;
  const welle=()=>{P.hart=hart*Math.min(.75,.17+.035*(m.lv-1));m.offen=wellenGroesse(m.lv);spawn=.3;m.ev.push({type:'welle',lv:m.lv});};
  const lebt=()=>F.map((f,i)=>i&&f?.alive&&!f.kriecht?i:0).filter(Boolean),liegt=()=>F.map((f,i)=>i&&f?.alive&&f.kriecht?i:0).filter(Boolean);
  const auftritt=()=>{let i=1;while(i<=plaetze&&F[i])i++;if(i>plaetze)return;const L=lebt(),n=q=>L.filter(k=>Math.sign(F[k].p[0]-P.p[0])===q).length;let s=rnd()<.5?-1:1;if(n(s)>n(-s))s=-s;const o=neu(i,m.lv),x=clamp(P.p[0]+s*5.6,.2-FELD.horde,FELD.horde-.2);
    const f=createFighter(o.rig,{plate:o.plate,p:[x,(rnd()-.5)*.8],yaw:-s*Math.PI/2,seed:9+rnd()*1e4|0,hart:o.hart,grenze:FELD.horde});f.ki=denker(o.ki);f.trennbar=abtrennen();f.lane=0;F[i]=f;m.offen--;m.ev.push({type:'auftritt',who:i});};
  m.rest=()=>m.offen+lebt().length;
  m.step=(dt,cmds)=>{m.t+=dt;m.ev=[];const L=lebt(),cmd=cmds[0],vor=P.fwd()[0]>=0?1:-1,wunsch=Math.sign(cmd.mz||0)*vor;
    // Ziel: der Nächste, bevorzugt in Blickrichtung oder dort, wohin das Steuerkreuz zeigt
    let z=null,bd=1e9;for(const i of L){const d=F[i].p[0]-P.p[0],q=Math.abs(d)-(d*vor>0?.55:0)-(wunsch&&d*wunsch>0?.9:0);if(q<bd){bd=q;z=i;}}if(P.act?.angriff&&F[m.ziel]?.alive)z=m.ziel;m.ziel=z;
    const T=z?F[z]:{p:[P.p[0]+vor*3,0,0],alive:true,aimPoint:()=>[P.p[0]+vor*2,1.2,0]};amRand(P,z?F[z]:null);P.update(dt,cmd,T);
    L.sort((a,b)=>Math.abs(F[a].p[0]-P.p[0])-Math.abs(F[b].p[0]-P.p[0]));const mit=m.lv<3?1:2;
    L.forEach((i,k)=>{const f=F[i],d=Math.abs(f.p[0]-P.p[0]);let c;if(k<mit||f.act){f.lane=0;c=d>3?{mz:1}:f.ki.think(dt,f,P);}else {f.lane=(i%2?-1:1)*.55;c={mz:d<2.7?-.8:d>3.4?.8:0,guard:d<2.4};}f.update(dt,c,P);});
    for(let i=1;i<F.length;i++)if(F[i]&&!L.includes(i))F[i].update(dt,{mz:0},P);
    const S=[0,...L].filter(i=>!F[i].rag);for(let a=0;a<S.length;a++)for(let b=a+1;b<S.length;b++)trennen(F[S[a]],F[S[b]]);
    const Z=[...L,...liegt()];if(Z.length)hit(0,Z);for(const i of L)if(P.alive)hit(i,[0]);
    F.forEach((f,i)=>{if(f)for(const e of f.ev)m.ev.push({...e,who:e.who??i});});
    for(let i=1;i<F.length;i++){const f=F[i];if(!f||f.alive&&!f.kriecht)continue;if(!f.gezaehlt){f.gezaehlt=true;m.besiegt++;f.wegT=0;m.ev.push({type:'besiegt',who:i});}if(!f.body.down&&Object.keys(f.ab).length)continue;if((f.wegT+=dt)>4.5){m.ev.push({type:'weg',who:i,at:[f.p[0],.1,f.p[2]]});F[i]=null;frei(i);}}
    if(!P.alive){if(m.winner===null){m.winner=1;m.endT=m.t;}return m.ev;}
    if(m.pause>0){if((m.pause-=dt)<=0){if(!m.start){m.lv++;}m.start=false;welle();}return m.ev;}
    if(m.offen>0){if(L.length<gleichzeitig(m.lv)&&(spawn-=dt)<=0){auftritt();spawn=.5+rnd();}}
    else if(!lebt().length){m.pause=2.8;P.heilen();m.ev.push({type:'geschafft',lv:m.lv});}
    return m.ev;};
  return m;}
